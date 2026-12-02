#!/usr/bin/env python3
"""Fail-closed link checker for published markdown.

Two independent phases:

1. Deterministic — resolving local relative targets, heading anchors, forbidden
   schemes (``file:///``) and host-specific ``/home/`` paths. This phase needs no
   network and always gates the build.
2. External — HTTP reachability of ``http(s)`` URLs, after retries. Gated
   separately so a network flake is never reported as a broken local link.

Scope:

- Published (gating): README, claims/readiness/threat-model docs, ``docs/**``
  except the non-published ``docs/internal/`` notes, and ``site/content/docs/**``.
- Archival (report only, opt in with ``--archival``): ``docs/internal/**``. These
  are dated research and planning notes whose external sources rot by design and
  must never gate a release.

Usage:
  scripts/check-links.sh                     # published: deterministic + external
  scripts/check-links.sh --no-external       # published: deterministic only
  scripts/check-links.sh --archival          # also report archival scope
"""

from __future__ import annotations

import argparse
import concurrent.futures
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
EXCEPTIONS = ROOT / "docs" / "launch" / "LINK_EXCEPTIONS.txt"

ROOT_DOCS = [
    ROOT / "README.md",
    ROOT / "CLAIMS.md",
    ROOT / "LAUNCH_READINESS.md",
    ROOT / "THREAT_MODEL.md",
]

# Repository notes that are published (rendered on GitHub, referenced by releases).
# Non-published working notes: archival research and dated plans.
ARCHIVAL_DOC_DIRS = ("docs/internal",)

MD_LINK = re.compile(r"\[[^\]]*\]\(([^)\s]+)(?:\s+\"[^\"]*\")?\)")
HTML_ATTR = re.compile(r'(?:href|src)="([^"]+)"')
INLINE_CODE = re.compile(r"`[^`]*`")
HEADING = re.compile(r"^(#{1,6})\s+(.*?)\s*#*\s*$")
FENCE = re.compile(r"^\s*(```|~~~)")

SKIP_PREFIXES = ("mailto:", "tel:", "data:", "javascript:", "#", "file:///")
SKIP_HOSTS = ("http://localhost", "http://127.0.0.1", "https://localhost", "https://127.0.0.1")
USER_AGENT = "refweir.dev-link-check/1.1 (+https://github.com/RavaniRoshan/refweir)"


def load_exceptions() -> list[str]:
    if not EXCEPTIONS.exists():
        return []
    entries = []
    for line in EXCEPTIONS.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        entries.append(line.split()[0])
    return entries


def under(path: Path, directories: tuple[str, ...]) -> bool:
    relative = path.relative_to(ROOT).as_posix()
    return any(relative == directory or relative.startswith(f"{directory}/") for directory in directories)


def collect() -> list[Path]:
    """Published markdown: root docs, repo docs minus non-published notes, site docs."""
    targets = [path for path in ROOT_DOCS if path.exists()]
    for path in sorted((ROOT / "docs").rglob("*.md")):
        if not under(path, ARCHIVAL_DOC_DIRS):
            targets.append(path)
    for path in sorted((ROOT / "site" / "content" / "docs").rglob("*.mdx")):
        targets.append(path)
    return targets


def links_in_file(path: Path):
    in_fence = False
    for number, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        if FENCE.match(line):
            in_fence = not in_fence
            continue
        if in_fence:
            continue
        clean = INLINE_CODE.sub("", line)
        for match in MD_LINK.finditer(clean):
            yield number, match.group(1)
        for match in HTML_ATTR.finditer(clean):
            yield number, match.group(1)


def split_link(link: str) -> tuple[str, str]:
    """Return (path, anchor) with query strings removed."""
    target, _, anchor = link.partition("#")
    return target.split("?", 1)[0], anchor


def slugify(text: str) -> str:
    """Approximate GitHub's heading anchor algorithm."""
    text = re.sub(r"!?\[([^\]]*)\]\([^)]*\)", r"\1", text)
    text = text.replace("`", "").replace("*", "").replace("_", "")
    text = text.strip().lower()
    text = re.sub(r"[^\w\s-]", "", text)
    text = re.sub(r"\s+", "-", text)
    return text.strip("-")


def anchors_in_file(path: Path) -> set[str]:
    slugs: dict[str, int] = {}
    in_fence = False
    for line in path.read_text(encoding="utf-8").splitlines():
        if FENCE.match(line):
            in_fence = not in_fence
            continue
        if in_fence:
            continue
        match = HEADING.match(line)
        if not match:
            continue
        base = slugify(match.group(2))
        seen = slugs.get(base, 0)
        slugs[base] = seen + 1
        if seen:
            slugs[f"{base}-{seen}"] = 0
    return set(slugs)


def external_status(url: str) -> tuple[bool, str]:
    last = ""
    for attempt in range(3):
        for method in ("HEAD", "GET"):
            request = urllib.request.Request(url, method=method, headers={"User-Agent": USER_AGENT})
            try:
                with urllib.request.urlopen(request, timeout=15) as response:
                    if 200 <= response.status < 400:
                        return True, str(response.status)
                    last = f"HTTP {response.status}"
            except urllib.error.HTTPError as error:
                last = f"HTTP {error.code}"
                if error.code in (405, 501) and method == "HEAD":
                    continue
                if error.code < 500 and error.code != 429:
                    return False, last
            except Exception as error:  # noqa: BLE001 - network failures are reported verbatim
                last = f"{type(error).__name__}: {error}"
        time.sleep(0.5 * (attempt + 1))
    return False, last


def scan(targets: list[Path], exceptions: list[str]) -> tuple[list[str], list[tuple[Path, int, str]]]:
    """Deterministic checks. Returns (failures, external candidates)."""
    failures: list[str] = []
    external: list[tuple[Path, int, str]] = []
    anchor_cache: dict[Path, set[str]] = {}

    for path in targets:
        label = path.relative_to(ROOT).as_posix()
        for number, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
            if "file:///" in line:
                failures.append(f"{label}:{number}: file:/// scheme is forbidden")
            if "/home/" in line:
                failures.append(f"{label}:{number}: host-specific /home/ path")

        for number, link in links_in_file(path):
            if not link or link.startswith(SKIP_PREFIXES):
                continue
            if link.startswith(SKIP_HOSTS) or link.startswith("<"):
                continue
            clean, anchor = split_link(link)
            if clean.startswith(("http://", "https://")):
                if any(clean.startswith(prefix) for prefix in exceptions):
                    continue
                external.append((path, number, clean))
                continue
            if clean.startswith("/"):
                continue  # site-absolute route, validated by the docs build
            target = (path.parent / clean).resolve() if clean else path.resolve()
            if not target.exists():
                failures.append(f"{label}:{number}: missing local target {clean}")
                continue
            if not anchor:
                continue
            if target.suffix.lower() not in (".md", ".mdx"):
                continue
            if target not in anchor_cache:
                anchor_cache[target] = anchors_in_file(target)
            if anchor.lower() not in anchor_cache[target]:
                failures.append(
                    f"{label}:{number}: missing anchor #{anchor} in {clean or target.name}"
                )
    return failures, external


def check_external(candidates: list[tuple[Path, int, str]]) -> list[str]:
    urls = sorted({url for _, _, url in candidates})
    checked: dict[str, tuple[bool, str]] = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        futures = {pool.submit(external_status, url): url for url in urls}
        for future in concurrent.futures.as_completed(futures):
            url = futures[future]
            checked[url] = future.result()

    failures = []
    for path, number, url in candidates:
        ok, detail = checked[url]
        if not ok:
            failures.append(f"{path.relative_to(ROOT).as_posix()}:{number}: {url} -> {detail}")
    return failures


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--no-external", action="store_true", help="deterministic checks only (no network)")
    parser.add_argument("--archival", action="store_true", help="also report non-published notes (never gating)")
    args = parser.parse_args()

    exceptions = load_exceptions()
    published = collect()

    local_failures, external_candidates = scan(published, exceptions)
    external_failures: list[str] = []
    if not args.no_external:
        external_failures = check_external(external_candidates)

    archival_failures: list[str] = []
    if args.archival:
        archival_targets = sorted((ROOT / "docs/internal").rglob("*.md"))
        archival_local, archival_external = scan(archival_targets, exceptions)
        archival_failures = archival_local
        if not args.no_external:
            archival_failures += check_external(archival_external)

    if local_failures:
        print("deterministic check failed:", file=sys.stderr)
        for failure in local_failures:
            print(f"  {failure}", file=sys.stderr)
    else:
        print(f"deterministic check passed: {len(published)} file(s)")

    if not args.no_external:
        if external_failures:
            print("\nexternal reachability failed:", file=sys.stderr)
            for failure in external_failures:
                print(f"  {failure}", file=sys.stderr)
        else:
            unique = len({url for _, _, url in external_candidates})
            print(f"external reachability passed: {unique} URL(s)")

    if args.archival:
        if archival_failures:
            print(
                f"\narchival report (non-published, not gating): {len(archival_failures)} issue(s)",
                file=sys.stderr,
            )
            for failure in archival_failures:
                print(f"  {failure}", file=sys.stderr)
        else:
            print("archival report: 0 issue(s)")

    total = len(local_failures) + len(external_failures)
    if total:
        print(f"\nlink check failed: {total} issue(s)", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

'use client';

import Link from 'next/link';
import ChromaticDrift from '@/components/originkit/ui/hero-62/chromatic-drift';
import { IconArrowRight, IconCheck, IconX } from '@/components/icons';
import { PR41_FIXTURE } from '@/components/marketing/pr41-fixture';

const TILE_W = 195;
const PATTERN_ROWS = [
  'l.l.rm.l.rll',
  '.l..CCC.ll.l',
];
const PATTERN_FILL: Record<string, string> = {
  l: 'url(#rw-hl)',
  r: 'url(#rw-hr)',
  m: 'url(#rw-mesh)',
};

function buildPatternSvg(): string {
  const stroke = '#8a8a8a';
  let s =
    `<defs>` +
    `<pattern id="rw-hl" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M-2,2 l4,-4 M0,8 l8,-8 M6,10 l4,-4" stroke="${stroke}" stroke-width="1.3"/></pattern>` +
    `<pattern id="rw-hr" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M-2,6 l4,4 M0,0 l8,8 M6,-2 l4,4" stroke="${stroke}" stroke-width="1.3"/></pattern>` +
    `<pattern id="rw-mesh" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0,7 L7,0 M0,0 L7,7" stroke="${stroke}" stroke-width="0.7"/></pattern>` +
    `<clipPath id="rw-cblock"><rect x="${4 * TILE_W}" y="${TILE_W}" width="${3 * TILE_W}" height="${TILE_W}"/></clipPath>` +
    `</defs>`;

  PATTERN_ROWS.forEach((row, r) => {
    [...row].forEach((ch, c) => {
      if (ch === 'C' || ch === '.') return;
      s += `<rect x="${c * TILE_W}" y="${r * TILE_W}" width="${TILE_W}" height="${TILE_W}" fill="${PATTERN_FILL[ch] ?? 'none'}"/>`;
    });
  });

  s += `<g clip-path="url(#rw-cblock)" fill="none" stroke="${stroke}" stroke-width="1.3">`;
  for (let h = 290; h > 0; h -= 10) {
    s += `<rect x="${1072 - h}" y="${292 - h}" width="${2 * h}" height="${2 * h}"/>`;
  }
  s += `</g>`;
  return s;
}

const PATTERN_MARKUP = buildPatternSvg();
const PATTERN_MASK = `url("data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${12 * TILE_W} ${2 * TILE_W}">${PATTERN_MARKUP.replace(/#8a8a8a/g, '#ffffff')}</svg>`,
)}")`;

export function Hero() {
  return (
    <section className="rw-hero" aria-labelledby="hero-title">
      <div className="rw-hero__backdrop" aria-hidden="true">
        <div
          className="rw-hero__drift"
          style={{
            WebkitMaskImage: PATTERN_MASK,
            maskImage: PATTERN_MASK,
          }}
        >
          <ChromaticDrift speed={60} advanced={{ driftPct: 14, wobbleRate: 180 }} />
        </div>
        <svg
          className="rw-hero__grid"
          viewBox={`0 0 ${12 * TILE_W} ${2 * TILE_W}`}
          preserveAspectRatio="xMidYMax slice"
          dangerouslySetInnerHTML={{ __html: PATTERN_MARKUP }}
        />
      </div>

      <div className="rw-shell rw-hero__shell">
        <div className="rw-hero__copy">
          <h1 className="rw-hero__title" id="hero-title">
            <span>Give agents</span>
            <span>a branch.</span>
            <span>Keep the merge.</span>
          </h1>

          <p className="rw-hero__lead">
            Self-hosted Git for coding agents. Give each agent a branch with an expiry and review
            its changes before they reach main.
          </p>

          <div className="rw-hero__actions">
            <Link href="/docs/getting-started/" className="rw-pill rw-pill--lime">
              Try Refweir locally
              <IconArrowRight className="rw-pill__arrow" />
            </Link>
            <a href="#blocked-merge" className="rw-pill rw-pill--plate-outline">
              See a blocked merge
            </a>
          </div>
        </div>

        <aside className="rw-hero__card" aria-label="Pull request merge gate preview (demo data)">
          <div className="rw-hero__card-top">
            <span className="rw-hero__demo-badge">Demo data</span>
            <span className="rw-hero__repo">
              {PR41_FIXTURE.repo} · PR #{PR41_FIXTURE.prNumber}
            </span>
          </div>

          <p className="rw-hero__pr-title">{PR41_FIXTURE.prTitle}</p>

          <div className="rw-hero__refs">
            <span>
              <code>{PR41_FIXTURE.branch}</code> → <code>{PR41_FIXTURE.baseBranch}</code>
            </span>
            <span>
              commit <code>{PR41_FIXTURE.headSha}</code>
            </span>
            <span>
              lease <code>{PR41_FIXTURE.lease.id}</code>
            </span>
          </div>

          <div className="rw-hero__check-row">
            <span className="rw-state-badge" data-tone="pass">
              <IconCheck className="rw-state-badge__icon" />
              <span>PASS</span>
            </span>
            <span className="rw-hero__check-text">
              {PR41_FIXTURE.verdict.shortChecksSummary}
            </span>
          </div>

          <div className="rw-hero__verdict" role="status">
            <div className="rw-hero__verdict-head">
              <span className="rw-state-badge" data-tone="blocked">
                <IconX className="rw-state-badge__icon" />
                <span>{PR41_FIXTURE.verdict.statusLabel}</span>
              </span>
              <strong className="rw-hero__verdict-title">{PR41_FIXTURE.verdict.title}</strong>
            </div>
            <p className="rw-hero__verdict-reason">{PR41_FIXTURE.verdict.reason}</p>
          </div>
        </aside>
      </div>
    </section>
  );
}

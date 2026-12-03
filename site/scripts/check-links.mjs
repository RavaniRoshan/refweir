import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const siteOrigin = 'https://refweir.dev';
const fileUrlPattern = /\b(?:href|src)\s*=\s*(['"])(file:\/\/\/[^'"]*)\1/gi;

export function normalizeBasePath(rawBasePath) {
  return (rawBasePath === '/' || rawBasePath === '""' || rawBasePath === "''") ? '' : (rawBasePath ?? '/refweir');
}

export function createOutResolver(outDir, basePath) {
  return function resolvesToFile(pathname) {
    const clean = decodeURIComponent(pathname.split('#')[0].split('?')[0]);
    const stripped = (basePath && clean.startsWith(basePath))
      ? clean.slice(basePath.length) || '/'
      : clean;
    const target = stripped.startsWith('/') ? stripped.slice(1) : stripped;
    const candidates = [
      join(outDir, target),
      join(outDir, target, 'index.html'),
      join(outDir, `${target}.html`),
      join(outDir, target, 'index.txt'),
    ];

    return candidates.some((candidate) => existsSync(candidate));
  };
}

function isHeadPreconnectRoot(html, matchIndex, value) {
  if (value !== '/') return false;
  const tagStart = html.lastIndexOf('<link', matchIndex);
  if (tagStart === -1 || matchIndex - tagStart > 120) return false;
  const tagEnd = html.indexOf('>', matchIndex);
  const tag = html.slice(tagStart, tagEnd === -1 ? matchIndex + 64 : tagEnd + 1);
  return /\brel=["']preconnect["']/i.test(tag);
}

export function findHtmlLinkIssues(html, page, basePath, resolvesToFile) {
  const failures = [];
  let checked = 0;

  for (const match of html.matchAll(fileUrlPattern)) {
    failures.push(`${page}: host-specific link ${match[2]}`);
  }

  if (html.includes('/home/')) {
    failures.push(`${page}: contains a developer home-directory path`);
  }

  for (const match of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    const value = match[1];
    if (!value.startsWith('/') || value.startsWith('//')) continue;

    checked += 1;

    if (basePath && !isHeadPreconnectRoot(html, match.index ?? 0, value)) {
      const hasBase = value === basePath || value.startsWith(`${basePath}/`) || value.startsWith(`${basePath}#`) || value.startsWith(`${basePath}?`);
      if (!hasBase) {
        failures.push(`${page}: link ${value} is missing basePath "${basePath}"`);
        continue;
      }
    }

    if (!resolvesToFile(value)) {
      failures.push(`${page}: broken link ${value}`);
    }
  }

  return { failures, checked };
}

function* walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else yield path;
  }
}

function publicPath(outDir, file) {
  const rel = relative(outDir, file).split(/[\\/]/).join('/');
  return `/${rel.replace(/index\.html$/, '')}`;
}

export function validateOutDir(outDir, basePath) {
  const pages = [...walk(outDir)].filter((file) => extname(file) === '.html');
  const failures = [];
  const resolvesToFile = createOutResolver(outDir, basePath);

  let checked = 0;
  let canonicals = 0;

  for (const file of pages) {
    const html = readFileSync(file, 'utf8');
    const page = `/${relative(outDir, file).split(/[\\/]/).join('/')}`;

    const { failures: pageIssues, checked: pageChecked } = findHtmlLinkIssues(
      html,
      page,
      basePath,
      resolvesToFile,
    );
    checked += pageChecked;
    failures.push(...pageIssues);

    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/);
    const isRedirectStub = html.includes('http-equiv="refresh"');
    const isNextInternal = page.startsWith('/_') || /^\/404(\.html|\/|$)/.test(page);

    if (canonical && isRedirectStub) {
      canonicals += 1;
      const refresh = html.match(/http-equiv="refresh" content="0; url=([^"]+)"/);
      if (!refresh || refresh[1] !== canonical[1]) {
        failures.push(`${page}: redirect stub canonical and refresh target disagree`);
      } else if (!resolvesToFile(new URL(canonical[1]).pathname)) {
        failures.push(`${page}: redirect stub target ${canonical[1]} does not resolve`);
      }
    } else if (canonical && !isNextInternal) {
      canonicals += 1;
      const expected = `${siteOrigin}${publicPath(outDir, file)}`;
      if (canonical[1] !== expected) {
        failures.push(`${page}: canonical ${canonical[1]} should be ${expected}`);
      }
    }
  }

  const sitemapPath = join(outDir, 'sitemap.xml');
  if (existsSync(sitemapPath)) {
    const sitemap = readFileSync(sitemapPath, 'utf8');
    const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);

    if (locs.length === 0) {
      failures.push('/sitemap.xml: no <loc> entries');
    }

    const seen = new Set();
    for (const loc of locs) {
      if (seen.has(loc)) failures.push(`/sitemap.xml: duplicate entry ${loc}`);
      seen.add(loc);

      if (!loc.startsWith(`${siteOrigin}/`)) {
        failures.push(`/sitemap.xml: ${loc} is not on ${siteOrigin}`);
        continue;
      }

      const path = loc.slice(siteOrigin.length);
      const segments = path.split('/').filter(Boolean);
      if (segments.some((segment, index) => index > 0 && segment === segments[index - 1])) {
        failures.push(`/sitemap.xml: ${loc} has a doubled path segment`);
        continue;
      }

      if (!resolvesToFile(path)) {
        failures.push(`/sitemap.xml: ${loc} does not resolve to a built page`);
      }
    }

    checked += locs.length;
  }

  return { pages: pages.length, checked, canonicals, failures };
}

const isCli = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isCli) {
  const outDir = resolve(import.meta.dirname, '..', 'out');
  const rawBasePath = process.env.NEXT_PUBLIC_BASE_PATH !== undefined
    ? process.env.NEXT_PUBLIC_BASE_PATH
    : process.env.BASE_PATH;
  const basePath = normalizeBasePath(rawBasePath);

  if (!existsSync(outDir)) {
    console.error('check-links: out/ not found. Run `npm run build` first.');
    process.exit(1);
  }

  const result = validateOutDir(outDir, basePath);
  if (result.failures.length) {
    console.error(`check-links: ${result.failures.length} problem(s) found`);
    for (const failure of result.failures.slice(0, 50)) console.error(`  ${failure}`);
    process.exit(1);
  }

  console.log(
    `check-links: ${result.pages} pages, ${result.checked} internal links, ${result.canonicals} canonical(s), sitemap verified`,
  );
}

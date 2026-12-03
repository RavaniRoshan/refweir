import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { findHtmlLinkIssues, normalizeBasePath, validateOutDir } from './check-links.mjs';

const siteRoot = resolve(import.meta.dirname, '..');

test('findHtmlLinkIssues rejects unprefixed internal links when basePath is /refweir', () => {
  const html = `
    <html>
      <head>
        <link rel="preconnect" href="/" crossorigin="">
        <link rel="canonical" href="https://refweir.dev/">
      </head>
      <body>
        <a href="/refweir/docs/getting-started/">Good link</a>
        <a href="/docs/explanation/capability-leases/">Broken root link</a>
        <a href="/docs/architecture/">Broken root link 2</a>
      </body>
    </html>
  `;

  const { failures: issues } = findHtmlLinkIssues(html, '/index.html', '/refweir', () => true);
  assert.equal(issues.length, 2);
  assert.match(issues[0], /\/docs\/explanation\/capability-leases\/.*missing basePath "\/refweir"/);
  assert.match(issues[1], /\/docs\/architecture\/.*missing basePath "\/refweir"/);
});

test('findHtmlLinkIssues accepts root-relative links when basePath is empty', () => {
  const html = `
    <html>
      <body>
        <a href="/docs/explanation/capability-leases/">Capability leases</a>
        <a href="/docs/architecture/">Architecture</a>
      </body>
    </html>
  `;

  const { failures: issues } = findHtmlLinkIssues(html, '/index.html', '', () => true);
  assert.deepEqual(issues, []);
});

test('validateOutDir catches unprefixed project-path links in an exported directory', () => {
  const tempOut = mkdtempSync(join(tmpdir(), 'refweir-links-test-'));
  try {
    for (const rel of [
      ['docs', 'explanation', 'capability-leases'],
      ['docs', 'how-to', 'git-transport'],
      ['docs', 'explanation', 'merge-engine'],
      ['docs', 'architecture'],
    ]) {
      mkdirSync(join(tempOut, ...rel), { recursive: true });
      writeFileSync(
        join(tempOut, ...rel, 'index.html'),
        '<!doctype html><html><body><h1>Doc</h1></body></html>',
      );
    }
    writeFileSync(
      join(tempOut, 'index.html'),
      `<!doctype html><html><body>
        <a href="/docs/explanation/capability-leases/">Leases</a>
        <a href="/docs/how-to/git-transport/">Transport</a>
        <a href="/docs/explanation/merge-engine/">Merge engine</a>
        <a href="/docs/architecture/">Architecture</a>
      </body></html>`,
    );

    const result = validateOutDir(tempOut, '/refweir');
    assert.equal(result.failures.length, 4);
    assert.ok(result.failures.some((msg) => msg.includes('/docs/explanation/capability-leases/')));
    assert.ok(result.failures.some((msg) => msg.includes('/docs/how-to/git-transport/')));
    assert.ok(result.failures.some((msg) => msg.includes('/docs/explanation/merge-engine/')));
    assert.ok(result.failures.some((msg) => msg.includes('/docs/architecture/')));
  } finally {
    rmSync(tempOut, { recursive: true, force: true });
  }
});

test('Bento cards use Next.js Link for all four enforcement doc paths', () => {
  const bentoSource = readFileSync(join(siteRoot, 'components', 'marketing', 'bento.tsx'), 'utf8');
  assert.doesNotMatch(bentoSource, /<a\b[^>]*href=["']\/docs\//);
  for (const href of [
    '/docs/explanation/capability-leases/',
    '/docs/how-to/git-transport/',
    '/docs/explanation/merge-engine/',
    '/docs/architecture/',
  ]) {
    assert.match(bentoSource, new RegExp(`<Link\\b[^>]*href=["']${href.replaceAll('/', '\\/')}["']`));
  }
});

test('built out/index.html matches configured basePath without unprefixed doc links', () => {
  const outIndex = join(siteRoot, 'out', 'index.html');
  if (!existsSync(outIndex)) {
    return;
  }
  const activeBase = normalizeBasePath(
    'NEXT_PUBLIC_BASE_PATH' in process.env ? process.env.NEXT_PUBLIC_BASE_PATH : '/refweir',
  );
  const html = readFileSync(outIndex, 'utf8');
  const { failures: issues } = findHtmlLinkIssues(html, '/index.html', activeBase, () => true);
  assert.deepEqual(issues, []);
});

test('site and web share Signal Scanner palette (#4F5FD5/#8B6EF7/#2D2F46) and self-hosted fonts', () => {
  const layoutSrc = readFileSync(join(siteRoot, 'app', 'layout.tsx'), 'utf8');
  const globalCss = readFileSync(join(siteRoot, 'app', 'global.css'), 'utf8');
  const webTokensCss = readFileSync(resolve(siteRoot, '..', 'web', 'src', 'styles', 'tokens.css'), 'utf8');

  assert.match(layoutSrc, /@fontsource-variable\/instrument-sans/);
  assert.match(layoutSrc, /@fontsource\/ibm-plex-mono/);
  assert.doesNotMatch(globalCss, /fonts\.googleapis\.com/);

  for (const needle of ['#4f5fd5', '#8b6ef7', '#111827']) {
    assert.ok(globalCss.toLowerCase().includes(needle), `site/app/global.css missing ${needle}`);
    assert.ok(webTokensCss.toLowerCase().includes(needle), `web/src/styles/tokens.css missing ${needle}`);
  }
  assert.ok(globalCss.toLowerCase().includes('#2d2f46'), 'site/app/global.css missing #2d2f46 plate');
  assert.ok(globalCss.toLowerCase().includes('#d2c7bb'), 'site/app/global.css missing #d2c7bb border');
  assert.match(globalCss, /'Instrument Sans Variable'/);
  assert.match(globalCss, /'IBM Plex Mono'/);
  assert.match(webTokensCss, /"Instrument Sans Variable"/);
  assert.match(webTokensCss, /"IBM Plex Mono"/);
});

test('Hero uses SignalDitherField and preserves PR #41 copy, CTAs, and Demo data label', () => {
  const heroSrc = readFileSync(join(siteRoot, 'components', 'marketing', 'hero.tsx'), 'utf8');
  const ditherPath = join(siteRoot, 'components', 'marketing', 'signal-dither-field.tsx');
  assert.ok(existsSync(ditherPath), 'signal-dither-field.tsx must exist');

  const ditherSrc = readFileSync(ditherPath, 'utf8');
  assert.match(ditherSrc, /prefers-reduced-motion: reduce/);
  assert.match(heroSrc, /SignalDitherField/);
  assert.doesNotMatch(heroSrc, /chromatic-drift/);
  assert.match(heroSrc, /Give agents/);
  assert.match(heroSrc, /a branch\./);
  assert.match(heroSrc, /Keep the merge\./);
  assert.match(heroSrc, /href="\/docs\/getting-started\/"/);
  assert.match(heroSrc, /href="#blocked-merge"/);
  assert.match(heroSrc, /Demo data/);
});

import Link from 'next/link';
import { Logomark } from '@/components/icons';
import {
  ClaudeMark,
  ClineMark,
  CodexMark,
  CursorMark,
  McpMark,
} from '@/components/marketing/brand-marks';
import { FooterClock } from '@/components/marketing/footer-clock';

const GitHubUrl = 'https://github.com/RavaniRoshan/refweir';

const columns = [
  {
    title: 'Product',
    links: [
      { label: 'Guided review', href: '/#walkthrough' },
      { label: 'Blocked merge', href: '/#blocked-merge' },
      { label: 'Local install', href: '/#install' },
      { label: 'Enforcement', href: '/#enforcement' },
      { label: 'Questions', href: '/#questions' },
      { label: 'Changelog', href: '/changelog/' },
    ],
  },
  {
    title: 'Docs',
    links: [
      { label: 'Getting started', href: '/docs/getting-started/' },
      { label: 'Capability leases', href: '/docs/explanation/capability-leases/' },
      { label: 'Rulesets', href: '/docs/how-to/rulesets/' },
      { label: 'MCP setup', href: '/docs/how-to/mcp-setup/' },
      { label: 'CLI reference', href: '/docs/reference/cli/' },
    ],
  },
  {
    title: 'Project',
    links: [
      { label: 'Architecture', href: '/docs/architecture/' },
      { label: 'Release status', href: '/docs/development/status/' },
      { label: 'Overview', href: '/docs/overview/' },
      { label: 'Team', href: '/#team' },
      { label: 'Releases', href: `${GitHubUrl}/releases` },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Legal', href: '/docs/legal/' },
      { label: 'Security', href: `${GitHubUrl}/blob/main/SECURITY.md` },
      { label: 'Threat model', href: `${GitHubUrl}/blob/main/THREAT_MODEL.md` },
      { label: 'License', href: `${GitHubUrl}/blob/main/LICENSE` },
    ],
  },
];

/** The clients that have a tutorial — a real destination, not a logo wall. */
const clients = [
  { label: 'Claude Code', href: '/docs/tutorials/claude-code/', Mark: ClaudeMark },
  { label: 'Cursor', href: '/docs/tutorials/cursor/', Mark: CursorMark },
  { label: 'Codex CLI', href: '/docs/tutorials/codex/', Mark: CodexMark },
  { label: 'Cline', href: '/docs/tutorials/cline/', Mark: ClineMark },
  { label: 'MCP', href: '/docs/how-to/mcp-setup/', Mark: McpMark },
];

columns.push({
  title: 'Elsewhere',
  links: [
    { label: 'Source', href: GitHubUrl },
    { label: 'Releases', href: `${GitHubUrl}/releases` },
    { label: 'Issues', href: `${GitHubUrl}/issues` },
    { label: 'Security policy', href: `${GitHubUrl}/blob/main/SECURITY.md` },
  ],
});

export function SiteFooter() {
  return (
    <footer className="rw-footer">
      <div className="rw-shell">
        <div className="rw-footer__top">
          <div className="rw-footer__spotlight">
            <p className="rw-footer__eyebrow">
              <span className="rw-footer__dot" aria-hidden="true" />
              Self-hosted Git forge
            </p>

            <Link href="/" prefetch={false} className="rw-footer__wordmark" aria-label="refweir.dev — home">
              <span aria-hidden="true">refweir</span>
            </Link>

            <p className="rw-footer__tagline">
              Coding agents hold scoped, expiring leases. Humans keep the merge. One Go binary
              serves the API, the Git transport and the review UI.
            </p>

            <div className="rw-footer__ask">
              <p className="rw-footer__label">(Ask an AI about refweir)</p>
              <ul className="rw-footer__tiles">
                {clients.map(({ label, href, Mark }) => (
                  <li key={label}>
                    <Link href={href} prefetch={false} aria-label={`${label} setup`}>
                      <Mark />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <nav className="rw-footer__detail" aria-label="Footer">
            {columns.map((column) => (
              <div className="rw-footer__group" key={column.title}>
                <p className="rw-footer__label">({column.title})</p>
                <ul className="rw-footer__links">
                  {column.links.map((link) => (
                    <li key={link.href}>
                      {link.href.startsWith('http') ? (
                        <a href={link.href} target="_blank" rel="noreferrer">
                          {link.label}
                          <span className="rw-footer__arrow" aria-hidden="true">
                            ↗
                          </span>
                        </a>
                      ) : (
                        <Link href={link.href} prefetch={false}>{link.label}</Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="rw-footer__bar">
          <FooterClock />

          <div className="rw-footer__bar-mid">
            <a href="#top" className="rw-footer__top-link">
              Back to top
              <span aria-hidden="true">↑</span>
            </a>
            <span className="rw-footer__status">v0.6.0-beta · Apache-2.0</span>
          </div>

          <div className="rw-footer__legal">
            <Link href="/" prefetch={false} className="rw-footer__mini" aria-label="refweir.dev — home">
              <Logomark size={14} />
              <span>refweir.dev</span>
            </Link>
            <span>© {new Date().getFullYear()} Roshan Ravani</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

import Link from 'next/link';
import { Logomark } from '@/components/icons';

const GitHubUrl = 'https://github.com/RavaniRoshan/refweir';

const columns = [
  {
    title: 'Product',
    links: [
      { label: 'Review workflow', href: '/#walkthrough' },
      { label: 'How it works', href: '/#features' },
      { label: 'Install', href: '/#install' },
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
      { label: 'Source', href: GitHubUrl },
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

export function SiteFooter() {
  return (
    <footer className="rw-footer">
      <div className="rw-shell">
        <div className="rw-footer__grid">
          <div className="rw-footer__brand">
            <Link href="/" className="rw-brand" aria-label="refweir.dev — home">
              <Logomark size={20} className="rw-brand__mark" />
              <span>refweir</span>
              <span className="rw-brand__tag">dev</span>
            </Link>
            <p className="rw-footer__tagline">
              A self-hosted Git forge where coding agents hold scoped leases and humans keep the
              merge.
            </p>
          </div>

          {columns.map((column) => (
            <div key={column.title}>
              <p className="rw-footer__col-title">{column.title}</p>
              <ul className="rw-footer__links">
                {column.links.map((link) => (
                  <li key={link.href}>
                    {link.href.startsWith('http') ? (
                      <a href={link.href} target="_blank" rel="noreferrer">
                        {link.label}
                      </a>
                    ) : (
                      <Link href={link.href}>{link.label}</Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="rw-footer__meta">
          <span>refweir.dev · v0.6.0-beta · Apache-2.0</span>
          <span>Pure Go · zero CGO · one binary</span>
        </div>
      </div>

      <div className="rw-footer__mark" aria-hidden="true">
        <span>refweir</span>
      </div>
    </footer>
  );
}

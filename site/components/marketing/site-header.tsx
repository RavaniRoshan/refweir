import Link from 'next/link';
import { Logomark } from '@/components/icons';

type Current = 'docs' | 'changelog';

const GitHubUrl = 'https://github.com/RavaniRoshan/refweir';

/**
 * Public navigation. The mobile menu is a native `<details>` disclosure so it
 * opens without JavaScript and keeps focus behaviour from the platform.
 */
export function SiteHeader({ current }: { current?: Current }) {
  const links = [
    { href: '/#walkthrough', label: 'Workflow' },
    { href: '/docs/', label: 'Docs', current: 'docs' as const },
    { href: '/changelog/', label: 'Changelog', current: 'changelog' as const },
  ];

  return (
    <header className="rw-header">
      <div className="rw-shell rw-header__inner">
        <Link href="/" className="rw-brand" aria-label="refweir.dev — home">
          <Logomark size={22} className="rw-brand__mark" />
          <span>refweir</span>
          <span className="rw-brand__tag">dev</span>
        </Link>

        <nav className="rw-nav" aria-label="Primary">
          {links.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className="rw-nav__link"
              aria-current={'current' in link && link.current === current ? 'page' : undefined}
            >
              {link.label}
            </Link>
          ))}
          <a className="rw-nav__link" href={GitHubUrl} target="_blank" rel="noreferrer">
            GitHub
          </a>
        </nav>

        <div className="rw-header__actions">
          <Link href="/docs/getting-started/" className="rw-pill rw-pill--sm">
            Install
          </Link>
        </div>

        <details className="rw-menu">
          <summary aria-label="Open navigation">
            <span className="rw-menu__bars" aria-hidden="true" />
          </summary>
          <div className="rw-menu__panel">
            {links.map((link) => (
              <Link key={link.label} href={link.href} className="rw-nav__link">
                {link.label}
              </Link>
            ))}
            <a className="rw-nav__link" href={GitHubUrl} target="_blank" rel="noreferrer">
              GitHub
            </a>
            <Link href="/docs/getting-started/" className="rw-pill rw-pill--sm">
              Install
            </Link>
          </div>
        </details>
      </div>
    </header>
  );
}

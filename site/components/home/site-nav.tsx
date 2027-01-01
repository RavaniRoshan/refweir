import Link from 'next/link';

export interface SiteNavProps {
  current?: 'home' | 'changelog';
}

/** Static, accessible header shared by the landing and changelog routes. */
export function SiteNav({ current }: SiteNavProps) {
  return (
    <header className="bp-nav">
      <div className="bp-wrap bp-nav__inner">
        <Link prefetch={false} href="/" className="bp-nav__brand bp-focus" aria-label="Refweir home">
          <span className="bp-nav__mark" aria-hidden="true">R</span>
          <span>refweir</span>
        </Link>
        <nav aria-label="Primary">
          <div className="bp-nav__links">
            <Link prefetch={false} href="/docs/" className="bp-nav__link bp-focus">Docs</Link>
            <Link
              prefetch={false}
              href="/changelog/"
              className="bp-nav__link bp-focus"
              aria-current={current === 'changelog' ? 'page' : undefined}
            >
              Changelog
            </Link>
            <a
              href="https://github.com/RavaniRoshan/refweir"
              className="bp-nav__link bp-focus"
              target="_blank"
              rel="noreferrer"
            >
              GitHub
            </a>
            <Link prefetch={false} href="/#install" className="bp-nav__cta bp-focus">Install</Link>
          </div>
        </nav>
      </div>
    </header>
  );
}

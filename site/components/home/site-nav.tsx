import Link from 'next/link';
import { AsciiWordmark } from './wordmark';

export interface SiteNavProps {
  current?: 'home' | 'changelog';
}

/** Manpage primary nav: ASCII wordmark, hairline rule, mobile bracket drawer. */
export function SiteNav({ current }: SiteNavProps) {
  return (
    <header className="mp-nav">
      <div className="mp-wrap mp-nav__inner">
        <Link prefetch={false} href="/" className="mp-focus" aria-label="Refweir home">
          <AsciiWordmark />
        </Link>
        <div className="mp-nav__right">
          <nav aria-label="Primary" className="mp-nav__links">
            <Link prefetch={false} href="/docs/" className="mp-nav__link mp-focus">Docs</Link>
            <span className="mp-mute" aria-hidden="true">·</span>
            <Link
              prefetch={false}
              href="/changelog/"
              className="mp-nav__link mp-focus"
              aria-current={current === 'changelog' ? 'page' : undefined}
            >
              Changelog
            </Link>
            <span className="mp-mute" aria-hidden="true">·</span>
            <a
              href="https://github.com/RavaniRoshan/refweir"
              className="mp-nav__link mp-focus"
              target="_blank"
              rel="noreferrer"
            >
              GitHub
            </a>
          </nav>
          <details className="mp-nav__drawer">
            <summary className="mp-focus" aria-label="Toggle navigation menu">[=]</summary>
            <nav aria-label="Mobile navigation" className="mp-nav__drawer-links">
              <Link prefetch={false} href="/docs/" className="mp-nav__link mp-focus">Docs</Link>
              <Link prefetch={false} href="/changelog/" className="mp-nav__link mp-focus">Changelog</Link>
              <a
                href="https://github.com/RavaniRoshan/refweir"
                className="mp-nav__link mp-focus"
                target="_blank"
                rel="noreferrer"
              >
                GitHub
              </a>
            </nav>
          </details>
          <Link prefetch={false} href="/#install" className="mp-btn mp-focus">Install</Link>
        </div>
      </div>
    </header>
  );
}

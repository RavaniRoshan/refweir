'use client';

import { useEffect, useRef, useState, type ReactElement, type SVGProps } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import {
  IconBranch,
  IconCheck,
  IconChevron,
  IconCopy,
  IconDoc,
  IconGitHub,
  IconPlug,
  IconServer,
  IconTerminal,
  Logomark,
} from '@/components/icons';

type Current = 'docs' | 'changelog';
type MenuKey = 'workflow' | 'docs';

type MenuItem = {
  href: string;
  title: string;
  note: string;
  icon: (props: SVGProps<SVGSVGElement>) => ReactElement;
};

const GitHubUrl = 'https://github.com/RavaniRoshan/refweir';

/** Every destination here is a section on this page or a docs route that
 *  exists. The menus are a map of the product, not a place to invent pages. */
const menus: Record<MenuKey, { label: string; items: MenuItem[] }> = {
  workflow: {
    label: 'Workflow',
    items: [
      {
        href: '/#walkthrough',
        title: 'Guided review',
        note: 'Lease to merge gate on PR #41',
        icon: IconBranch,
      },
      {
        href: '/#blocked-merge',
        title: 'Blocked merge',
        note: 'Why PR #41 waits for approval',
        icon: IconCheck,
      },
      {
        href: '/#install',
        title: 'Local install',
        note: 'Install, bootstrap, and run',
        icon: IconTerminal,
      },
      {
        href: '/#clients',
        title: 'Agent clients',
        note: 'Claude Code, Cursor, Cline, Codex',
        icon: IconPlug,
      },
      {
        href: '/#enforcement',
        title: 'Pre-receive enforcement',
        note: 'What the server refuses',
        icon: IconCopy,
      },
      {
        href: '/#evidence',
        title: 'Trust & limits',
        note: 'Threat model, status, changelog',
        icon: IconServer,
      },
    ],
  },
  docs: {
    label: 'Docs',
    items: [
      { href: '/docs/', title: 'Overview', note: 'The product in one page', icon: IconDoc },
      {
        href: '/docs/getting-started/',
        title: 'Getting started',
        note: 'Fetch, bootstrap, connect',
        icon: IconTerminal,
      },
      {
        href: '/docs/explanation/capability-leases/',
        title: 'Capability leases',
        note: 'How scope is issued and held',
        icon: IconPlug,
      },
      {
        href: '/docs/explanation/merge-engine/',
        title: 'Merge engine',
        note: 'What happens to the branch',
        icon: IconBranch,
      },
      {
        href: '/docs/how-to/rulesets/',
        title: 'Rulesets',
        note: 'Gates a change has to clear',
        icon: IconCheck,
      },
      {
        href: '/docs/how-to/mcp-setup/',
        title: 'MCP setup',
        note: 'Point a client at the forge',
        icon: IconServer,
      },
    ],
  },
};

const menuKeys: MenuKey[] = ['workflow', 'docs'];

/**
 * Public navigation. An attached bar rather than a floating capsule: it sits
 * on the top edge, shares the page's shell gutter so the wordmark lines up
 * with every section heading below it, and only earns a surface once the page
 * moves. Panels open on hover and on click; the mobile sheet is portalled to
 * the body so the bar's own `backdrop-filter` cannot become its containing
 * block.
 */
export function SiteHeader({ current }: { current?: Current }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState<MenuKey | null>(null);
  const [sheet, setSheet] = useState(false);

  const triggers = useRef<Record<MenuKey, HTMLButtonElement | null>>({
    workflow: null,
    docs: null,
  });
  const toggle = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const hoverTimer = useRef<number | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!sheet) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    sheetRef.current?.querySelector<HTMLElement>('a, button')?.focus();
    return () => {
      document.body.style.overflow = previous;
      toggle.current?.focus();
    };
  }, [sheet]);

  useEffect(() => {
    if (!sheet) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSheet(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [sheet]);

  useEffect(() => () => {
    if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
  }, []);

  // Escape closes an open panel and returns focus to its trigger. The listener
  // sits on the document because a hover-opened panel has no focus to bubble
  // the key through the nav.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const key = open;
      setOpen(null);
      triggers.current[key]?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const openMenu = (key: MenuKey) => {
    if (hoverTimer.current) {
      window.clearTimeout(hoverTimer.current);
      hoverTimer.current = null;
    }
    setOpen(key);
  };

  const closeMenu = () => {
    if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => setOpen(null), 140);
  };

  return (
    <header className="rw-bar" data-scrolled={scrolled ? 'true' : 'false'}>
      <div className="rw-bar__inner">
        <Link href="/" className="rw-brand" aria-label="refweir.dev — home">
          <Logomark size={22} className="rw-brand__mark" />
          <span>refweir</span>
          <span className="rw-brand__tag">dev</span>
        </Link>

        <nav className="rw-nav" aria-label="Primary">
          <div className="rw-nav__capsule">
            <ul className="rw-nav__list">
            {menuKeys.map((key) => (
              <li
                key={key}
                className="rw-nav__item"
                data-open={open === key}
                onPointerEnter={() => openMenu(key)}
                onPointerLeave={closeMenu}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                    setOpen(null);
                  }
                }}
              >
                <button
                  type="button"
                  className="rw-nav__link rw-nav__trigger"
                  aria-expanded={open === key}
                  aria-controls={`rw-menu-${key}`}
                  ref={(element) => {
                    triggers.current[key] = element;
                  }}
                  onClick={() => (open === key ? setOpen(null) : openMenu(key))}
                >
                  {menus[key].label}
                  <IconChevron className="rw-nav__chevron" />
                </button>

                <div id={`rw-menu-${key}`} className="rw-menu">
                  <ul className="rw-menu__grid">
                    {menus[key].items.map((item) => (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          className="rw-menu__card"
                          aria-current={
                            key === 'docs' && item.href === '/docs/' && current === 'docs'
                              ? 'page'
                              : undefined
                          }
                          onClick={() => setOpen(null)}
                        >
                          <span className="rw-menu__tile">
                            <item.icon className="rw-menu__icon" />
                          </span>
                          <span className="rw-menu__text">
                            <span className="rw-menu__title">{item.title}</span>
                            <span className="rw-menu__note">{item.note}</span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}

            <li className="rw-nav__item">
              <Link
                href="/changelog/"
                className="rw-nav__link"
                aria-current={current === 'changelog' ? 'page' : undefined}
              >
                Changelog
              </Link>
            </li>
          </ul>
          </div>
        </nav>

        <div className="rw-bar__actions">
          <a
            className="rw-bar__icon"
            href={GitHubUrl}
            target="_blank"
            rel="noreferrer"
            aria-label="refweir on GitHub"
          >
            <IconGitHub className="rw-bar__github" />
          </a>
          <Link href="/docs/getting-started/" className="rw-pill rw-pill--primary rw-pill--sm">
            Install
          </Link>
        </div>

        <button
          type="button"
          className="rw-bar__toggle"
          data-open={sheet}
          aria-expanded={sheet}
          aria-controls="rw-sheet"
          aria-label="Navigation"
          ref={toggle}
          onClick={() => setSheet((value) => !value)}
        >
          <span className="rw-bar__bars" aria-hidden="true" />
        </button>
      </div>

      {sheet
        ? createPortal(
            <div id="rw-sheet" className="rw-sheet" role="dialog" aria-modal="true" aria-label="Navigation">
              <div className="rw-sheet__inner" ref={sheetRef}>
                {menuKeys.map((key) => (
                  <div key={key} className="rw-sheet__group">
                    <p className="rw-sheet__label">{menus[key].label}</p>
                    <ul className="rw-sheet__list">
                      {menus[key].items.map((item) => (
                        <li key={item.href}>
                          <Link href={item.href} className="rw-sheet__link" onClick={() => setSheet(false)}>
                            <item.icon className="rw-sheet__icon" />
                            <span>{item.title}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}

                <div className="rw-sheet__group">
                  <p className="rw-sheet__label">Elsewhere</p>
                  <ul className="rw-sheet__list">
                    <li>
                      <Link href="/changelog/" className="rw-sheet__link" onClick={() => setSheet(false)}>
                        <IconDoc className="rw-sheet__icon" />
                        <span>Changelog</span>
                      </Link>
                    </li>
                    <li>
                      <a
                        className="rw-sheet__link"
                        href={GitHubUrl}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => setSheet(false)}
                      >
                        <IconGitHub className="rw-sheet__icon" />
                        <span>GitHub</span>
                      </a>
                    </li>
                  </ul>
                </div>

                <Link
                  href="/docs/getting-started/"
                  className="rw-pill rw-pill--primary rw-sheet__cta"
                  onClick={() => setSheet(false)}
                >
                  Install
                </Link>
              </div>
            </div>,
            document.body,
          )
        : null}
    </header>
  );
}

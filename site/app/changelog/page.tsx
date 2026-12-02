import type { Metadata } from 'next';
import Link from 'next/link';
import '../landing.css';
import { IconArrowUpRight } from '@/components/icons';
import { Reveal } from '@/components/marketing/reveal';
import { SiteFooter } from '@/components/marketing/site-footer';
import { SiteHeader } from '@/components/marketing/site-header';

export const metadata: Metadata = {
  title: 'Changelog',
  description:
    'Every released change to Refweir, with the version and date it shipped in. The full history lives in CHANGELOG.md in the repository.',
  alternates: { canonical: '/changelog/' },
};

const GITHUB = 'https://github.com/RavaniRoshan/refweir';

interface Group {
  title: string;
  items: React.ReactNode[];
}

interface Entry {
  version: string;
  date: string;
  summary: string;
  groups: Group[];
  id: string;
}

const ENTRIES: Entry[] = [
  {
    version: 'Unreleased — renamed to Refweir',
    date: 'in progress',
    summary:
      'The project moved from its working name to Refweir. Binaries, environment variables, session cookies and the published base path all changed together.',
    id: 'unreleased',
    groups: [
      {
        title: 'Changed',
        items: [
          <>
            Product name <b>exist.io</b> → <b>Refweir</b>, with the Go module moving to{' '}
            <b>refweir.dev</b>.
          </>,
          <>
            Binaries <b>exist</b> → <b>refweir</b> and <b>existd</b> → <b>refweird</b>.
          </>,
          <>
            Environment variables <b>EXIST_*</b> → <b>REFWEIR_*</b>, and the session cookie
            renamed to match.
          </>,
          <>
            Deploy surfaces: Docker image and data path, Compose service, Helm chart, Terraform
            provider, goreleaser archives, install scripts and CI.
          </>,
        ],
      },
      {
        title: 'Migration',
        items: [
          <>
            Old → new URL, module, binary and environment-variable map is recorded in{' '}
            <a href={`${GITHUB}/blob/main/MIGRATION.md`}>MIGRATION.md</a>.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.6.0-beta',
    date: '2026-10-17',
    summary:
      'Review work moved inside the forge: inline suggestions, threaded comments, an auto-merge worker, notifications and a migration wizard.',
    id: 'v0-6-0-beta',
    groups: [
      {
        title: 'Added',
        items: [
          <>
            <b>Interactive review:</b> gutter controls to comment on a specific diff side, a
            suggestion-block parser with one-click apply, batch review submission and thread
            resolution.
          </>,
          <>
            <b>Event-driven auto-merge engine:</b> a background worker with per-pull-request
            locking that merges once required checks pass, exposed over the REST API.
          </>,
          <>
            <b>Notification centre and SMTP delivery:</b> a SQLite WAL-backed delivery log, unread
            counter and in-app centre, with a pure-Go SMTP client for email.
          </>,
          <>
            <b>Repository migration wizard:</b> a multi-platform importer for GitHub and generic
            Git providers.
          </>,
        ],
      },
    ],
  },
  {
    version: '0.5.0-beta',
    date: '2026-10-17',
    summary:
      'The release that made Refweir one binary: an embedded UI, an MCP server, and capability leases enforced at the Git transport.',
    id: 'v0-5-0-beta',
    groups: [
      {
        title: 'Added',
        items: [
          <>
            <b>Embedded web UI:</b> <b>refweird</b> serves the compiled React 19 / Vite client on
            port 8080 through Go <b>embed.FS</b>, with SPA fallback.
          </>,
          <>
            <b>MCP server:</b> 16 core tools, with a <b>/mcp</b> full-access endpoint and a{' '}
            <b>/mcp/readonly</b> sandbox for exploration.
          </>,
          <>
            <b>Agent capability leases:</b> ephemeral HMAC-SHA256 tokens with ref-prefix isolation
            (<b>refs/heads/agent/*</b>) enforced on Smart-HTTP and in pre-receive hooks.
          </>,
          <>
            <b>Pre-receive security hook:</b> secret scanning, non-fast-forward rejection and
            default branch protection.
          </>,
          <>
            <b>One-command bootstrap</b> and a one-line installer for Linux, macOS and Windows.
          </>,
        ],
      },
      {
        title: 'Frozen for launch',
        items: [
          <>
            LFS locking, SAML/SCIM SSO, the Terraform provider, the Helm chart and the
            multi-service compose file are marked experimental and frozen rather than described as
            shipped.
          </>,
        ],
      },
    ],
  },
];

export default function ChangelogPage() {
  return (
    <div className="rw-page">
      <noscript>
        <style>{'[data-reveal]{opacity:1!important;transform:none!important}'}</style>
      </noscript>

      <a href="#main" className="rw-skip">
        Skip to content
      </a>

      <SiteHeader current="changelog" />
      <Reveal />

      <main id="main" className="rw-shell rw-log">
        <div className="rw-log__intro">
          <p className="rw-eyebrow rw-eyebrow--rule">Changelog</p>
          <h1 className="rw-display">What shipped, and when.</h1>
          <p className="rw-lead">
            Released work only. Unfinished capabilities are listed as frozen or absent rather than
            described as available, and the full history stays in the repository.
          </p>
          <p>
            <a href={`${GITHUB}/blob/main/CHANGELOG.md`} className="rw-link">
              Read CHANGELOG.md
              <IconArrowUpRight className="rw-pill__arrow" />
            </a>
          </p>
        </div>

        {ENTRIES.map((entry) => (
          <article className="rw-log__entry" key={entry.id} id={entry.id}>
            <div className="rw-log__when">
              <h2 className="rw-log__version">{entry.version}</h2>
              <p className="rw-log__date">{entry.date}</p>
            </div>
            <div>
              <p className="rw-body" style={{ marginBottom: '1.75rem', maxWidth: '46rem' }}>
                {entry.summary}
              </p>
              <div className="rw-log__groups">
                {entry.groups.map((group) => (
                  <div className="rw-log__group" key={group.title}>
                    <h3>{group.title}</h3>
                    <ul>
                      {group.items.map((item, index) => (
                        <li key={index}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </article>
        ))}

        <p style={{ marginTop: '3rem' }}>
          <Link href="/docs/development/status/" className="rw-link">
            What is tested, experimental, or unavailable in this release
          </Link>
        </p>
      </main>

      <SiteFooter />
    </div>
  );
}

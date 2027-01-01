import type { Metadata } from 'next';
import Link from 'next/link';
import '../home.css';
import { SiteNav } from '@/components/home/site-nav';
import { SiteFoot } from '@/components/home/site-foot';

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
    version: '0.7.0',
    date: '2026-12-30',
    summary:
      'Origin-inspired forge UI and a data-driven four-step onboarding flow built entirely from live server signals.',
    id: 'v0-7-0',
    groups: [
      {
        title: 'Added',
        items: [
          <>Origin-inspired UI grammar in Refweir&apos;s own tokens: codebase home, Code dropdown with CLI/HTTPS/SSH clone tabs, <code>T</code> code search, and Diff / Tour review with checkboxes synced to viewed files.</>,
          <>Four-step onboarding: install/bootstrap, real API token creation, MCP config with injected token, and first capability-lease → clone → push → PR loop. Skipping leaves a resumable <b>Finish setup</b> chip.</>,
          <>Third-party UI research reference in <a href={`${GITHUB}/blob/main/docs/origin-ui-reference.md`}>docs/origin-ui-reference.md</a> and onboarding design in <a href={`${GITHUB}/blob/main/docs/onboarding-design.md`}>docs/onboarding-design.md</a>.</>,
        ],
      },
      {
        title: 'Fixed',
        items: [
          <>Token creation API sends <code>scopes</code> as a string matching the server handler and returns the one-time raw token.</>,
          <>Offline cluster-info fallback no longer reports a fake <code>publicUrl</code> that would auto-open onboarding against an unreachable instance.</>,
        ],
      },
    ],
  },
  {
    version: '0.6.0',
    date: '2026-12-27',
    summary:
      'Production launch: relative data directory normalization, capability-lease ceilings, fail-closed revocation checks, MCP body cap, /metrics guard, and clean release assets.',
    id: 'v0-6-0',
    groups: [
      {
        title: 'Fixed',
        items: [
          <>Relative <code>REFWEIR_DATA_DIR</code> and bootstrap <code>--data-dir</code> resolve to absolute paths; URL defaults derive from <code>REFWEIR_LISTEN_ADDR</code>.</>,
          <>1-hour capability-lease TTL ceiling, protected-ref blocking, strict repository resolution, and fail-closed revocation lookup.</>,
          <><code>refweird --help</code>, <code>refweir version</code>, non-loopback TLS warning, 4 MiB MCP body cap, and loopback/authenticated <code>/metrics</code>.</>,
        ],
      },
    ],
  },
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
            Product name <b>Refweir</b>, with the Go module at{' '}
            <b>github.com/RavaniRoshan/refweir</b>.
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
    <div className="bp-page">
      <a href="#main" className="bp-skip bp-focus">
        Skip to content
      </a>

      <SiteNav current="changelog" />

      <main id="main" className="bp-wrap bp-log">
        <div className="bp-log__intro">
          <span className="bp-index">Release history</span>
          <h1 className="bp-h2">What shipped, and when.</h1>
          <p className="bp-lead">
            Released work only. Unfinished capabilities are listed as frozen or absent rather than
            described as available, and the full history stays in the repository.
          </p>
          <p>
            <a href={`${GITHUB}/blob/main/CHANGELOG.md`} className="bp-link bp-focus">
              Read CHANGELOG.md →
            </a>
          </p>
        </div>

        {ENTRIES.map((entry) => (
          <article className="bp-log__entry" key={entry.id} id={entry.id}>
            <div>
              <h2 className="bp-log__version">{entry.version}</h2>
              <p className="bp-log__date">{entry.date}</p>
            </div>
            <div>
              <p className="bp-body" style={{ maxWidth: '46rem' }}>
                {entry.summary}
              </p>
              <div className="rw-log__groups">
                {entry.groups.map((group) => (
                  <div className="bp-log__group" key={group.title}>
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
          <Link href="/docs/development/status/" className="bp-link bp-focus">
            What is tested, experimental, or unavailable in this release →
          </Link>
        </p>
      </main>

      <SiteFoot />
    </div>
  );
}

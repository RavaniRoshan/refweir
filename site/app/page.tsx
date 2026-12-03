import type { Metadata } from 'next';
import Link from 'next/link';
import './landing.css';
import { CopyCommand } from '@/components/copy-command';
import { IconArrowRight, IconArrowUpRight } from '@/components/icons';
import { Bento } from '@/components/marketing/bento';
import {
  ClaudeMark,
  ClineMark,
  CodexMark,
  CursorMark,
  GitMark,
  McpMark,
} from '@/components/marketing/brand-marks';
import { Faq } from '@/components/marketing/faq';
import { GuidedReview } from '@/components/marketing/guided-review';
import { Hero } from '@/components/marketing/hero';
import { Reveal } from '@/components/marketing/reveal';
import { SiteFooter } from '@/components/marketing/site-footer';
import { SiteHeader } from '@/components/marketing/site-header';
import { Team } from '@/components/marketing/team';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

const INSTALL_COMMAND =
  'curl -fsSL https://raw.githubusercontent.com/RavaniRoshan/refweir/main/scripts/install.sh | bash';
const BOOTSTRAP_COMMAND =
  'refweird bootstrap --email admin@corp.refweir.dev --namespace acme --data-dir ./data';
const START_COMMAND = 'REFWEIR_DATA_DIR="$PWD/data" refweird';
const GITHUB = 'https://github.com/RavaniRoshan/refweir';

const CLIENTS = [
  { name: 'Claude Code', href: '/docs/tutorials/claude-code/', note: 'MCP + Git', mark: ClaudeMark },
  { name: 'Cursor', href: '/docs/tutorials/cursor/', note: 'MCP + Git', mark: CursorMark },
  { name: 'Cline', href: '/docs/tutorials/cline/', note: 'MCP + Git', mark: ClineMark },
  { name: 'Codex CLI', href: '/docs/tutorials/codex/', note: 'MCP + Git', mark: CodexMark },
  { name: 'Any MCP client', href: '/docs/how-to/mcp-setup/', note: 'Setup guide', mark: McpMark },
  { name: 'Git over SSH', href: '/docs/how-to/git-transport/', note: 'Transport', mark: GitMark },
];

const EVIDENCE = [
  {
    label: 'Threat model',
    value: 'Trust boundaries & assumptions',
    note: 'What Refweir enforces at HTTP, SSH, MCP, and hooks.',
    href: `${GITHUB}/blob/main/THREAT_MODEL.md`,
  },
  {
    label: 'Readiness',
    value: 'Open gates & limitations',
    note: 'Verified paths alongside unverified or frozen modules.',
    href: `${GITHUB}/blob/main/LAUNCH_READINESS.md`,
  },
  {
    label: 'Changelog',
    value: 'Dated release notes',
    note: 'Changes by release tag alongside known caveats.',
    href: `${GITHUB}/blob/main/CHANGELOG.md`,
  },
  {
    label: 'Loop contract',
    value: 'Agent workflow bounds',
    note: 'How lease scope, checks, and review fit together.',
    href: `${GITHUB}/blob/main/LOOP_GOALS.md`,
  },
  {
    label: 'Releases',
    value: 'Binaries & SHA256SUMS',
    note: 'Signed checksum manifests and platform archives.',
    href: `${GITHUB}/releases`,
  },
];

const LIMITATIONS = [
  {
    title: 'Single-host SQLite WAL storage',
    body: 'Metadata sits in ./data/meta.db rather than a multi-primary distributed SQL database; back up the data directory as one unit.',
  },
  {
    title: 'In-process go-git pack handling',
    body: 'Git objects are served directly in Go without spawning host Git for pack generation; large monorepos need matching host RAM.',
  },
  {
    title: 'Experimental and disabled enterprise paths',
    body: 'Git LFS locks and SCIM (/scim/v2/Users) are experimental and frozen; OIDC/SAML SSO fails closed with HTTP 501; Terraform and Helm are source-only.',
  },
];

export default function Home() {
  return (
    <div className="rw-page" id="top">
      <noscript>
        <style>
          {
            '[data-reveal]{opacity:1!important;transform:none!important}#walkthrough .rw-review__panel[hidden],#pr41-diff-panel[hidden]{display:grid!important}'
          }
        </style>
      </noscript>
      <a href="#main" className="rw-skip">
        Skip to content
      </a>
      <SiteHeader />
      <Reveal />

      <main id="main">
        {/* ── 1. Hero and compact PR #41 verdict ───────────────────────── */}
        <Hero />

        {/* ── 2. Primary guided review (lease → push → checks → refused push → blocked merge) */}
        <GuidedReview />

        {/* ── 3. Local install and client setup ────────────────────────── */}
        <section className="rw-install-section" id="install" aria-labelledby="install-title">
          <div className="rw-shell">
            <header className="rw-install-section__head">
              <h2 className="rw-h2" id="install-title">
                Run Refweir locally in three steps
              </h2>
              <p className="rw-lead rw-install-section__lead">
                Install <code>refweird</code> (the server) and <code>refweir</code> (the CLI),
                initialize a local database, and start the daemon against that same directory.
              </p>
            </header>

            <ol className="rw-install-list">
              <li className="rw-install-step">
                <div className="rw-install-step__head">
                  <span className="rw-install-step__num">Step 1</span>
                  <h3 className="rw-install-step__title">Install the binaries</h3>
                </div>
                <CopyCommand
                  shell="Bash — Linux, macOS, or Windows (WSL / Git Bash)"
                  command={INSTALL_COMMAND}
                  label="Copy install command"
                />
                <p className="rw-install-step__note">
                  Using native Windows PowerShell?{' '}
                  <Link href="/docs/getting-started/#windows-native-powershell" className="rw-link">
                    Download the Windows ZIP release and verify SHA256SUMS
                  </Link>{' '}
                  (documented from the GoReleaser manifest; tested locally on Linux).
                </p>
              </li>

              <li className="rw-install-step">
                <div className="rw-install-step__head">
                  <span className="rw-install-step__num">Step 2</span>
                  <h3 className="rw-install-step__title">Bootstrap data and admin key</h3>
                </div>
                <CopyCommand
                  shell="Bash / Shell"
                  command={BOOTSTRAP_COMMAND}
                  label="Copy bootstrap command"
                />
                <p className="rw-install-step__note">
                  Creates <code>./data/meta.db</code>, the starter repository{' '}
                  <code>acme/demo</code>, and prints an API key prefixed <code>key_</code> once —
                  save it before scrolling.
                </p>
              </li>

              <li className="rw-install-step">
                <div className="rw-install-step__head">
                  <span className="rw-install-step__num">Step 3</span>
                  <h3 className="rw-install-step__title">
                    Start the server using the same data directory
                  </h3>
                </div>
                <CopyCommand
                  shell="Bash · Keep running in Terminal 1"
                  command={START_COMMAND}
                  label="Copy daemon start command"
                />
                <div className="rw-install-signal" aria-label="Expected server startup output">
                  <p className="rw-install-signal__label">Ready when Terminal 1 prints:</p>
                  <pre className="rw-install-signal__pre">
                    <code>
                      refweird SSH listening on 127.0.0.1:2222{'\n'}
                      refweird listening on 127.0.0.1:8080
                    </code>
                  </pre>
                  <p className="rw-install-step__note">
                    Once both listening lines appear, open{' '}
                    <a href="http://localhost:8080" rel="noreferrer">
                      <code>http://localhost:8080</code>
                    </a>{' '}
                    in your browser and open a second terminal for <code>refweir</code> and{' '}
                    <code>git</code> commands. Full walkthrough in{' '}
                    <Link href="/docs/getting-started/" className="rw-link">
                      Getting started
                    </Link>
                    .
                  </p>
                </div>
              </li>
            </ol>

            <div className="rw-clients-block" id="clients">
              <div className="rw-clients-block__head">
                <h3 className="rw-h4">Connect any MCP or Git client</h3>
                <p className="rw-clients-block__sub">
                  Agents push to lease-scoped branches and open pull requests through standard Git
                  Smart-HTTP/SSH or <code>/mcp</code>. Each tile links to a setup guide — no vendor
                  endorsement or customer claim is implied.
                </p>
              </div>

              <ul className="rw-clients-block__grid">
                {CLIENTS.map((client) => (
                  <li key={client.name}>
                    <Link
                      href={client.href}
                      className="rw-client-tile"
                      aria-label={`${client.name} — ${client.note}`}
                    >
                      <client.mark className="rw-client-tile__mark" />
                      <span className="rw-client-tile__text">
                        <span className="rw-client-tile__name">{client.name}</span>
                        <span className="rw-client-tile__note">{client.note}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* ── 4. Architecture and trust evidence ───────────────────────── */}
        <Bento />

        <section className="rw-shell rw-trust" id="evidence" aria-labelledby="trust-title">
          <span id="one-binary" className="rw-anchor" aria-hidden="true" />
          <div className="rw-trust__head">
            <div>
              <h2 className="rw-h2" id="trust-title">
                Architecture, release status, and known limits
              </h2>
              <p className="rw-lead rw-trust__lead">
                Every capability claim maps back to testable files in the repository, alongside the
                known boundaries of the current <code>v0.6.0-beta</code> build.
              </p>
            </div>
            <div className="rw-trust__head-links">
              <Link href="/docs/architecture/" className="rw-pill rw-pill--outline rw-pill--sm">
                Read the architecture
                <IconArrowUpRight className="rw-pill__arrow" />
              </Link>
              <Link href="/docs/development/status/" className="rw-pill rw-pill--outline rw-pill--sm">
                Release status &amp; matrix
                <IconArrowUpRight className="rw-pill__arrow" />
              </Link>
            </div>
          </div>

          <div className="rw-limits">
            {LIMITATIONS.map((item) => (
              <div className="rw-limits__card" key={item.title}>
                <h3 className="rw-limits__title">{item.title}</h3>
                <p className="rw-limits__body">{item.body}</p>
              </div>
            ))}
          </div>

          <div className="rw-evidence__grid">
            {EVIDENCE.map((item) => (
              <a
                key={item.label}
                href={item.href}
                target="_blank"
                rel="noreferrer"
                className="rw-evidence__item"
              >
                <span className="rw-evidence__label">{item.label}</span>
                <span className="rw-evidence__value">{item.value}</span>
                <span className="rw-evidence__note">{item.note}</span>
              </a>
            ))}
          </div>
        </section>

        {/* ── 5. Maintainer and FAQ ────────────────────────────────────── */}
        <Team />

        <Faq />

        {/* ── 6. Final install action ──────────────────────────────────── */}
        <section className="rw-cta" aria-labelledby="closing-cta-title">
          <div className="rw-shell rw-cta__inner">
            <h2 className="rw-cta__title" id="closing-cta-title">
              Keep the merge.
            </h2>
            <p className="rw-cta__lead">
              Give coding agents an expiring branch, keep server policy on your own host, and review
              every PR before anything reaches main.
            </p>
            <div className="rw-cta__actions">
              <Link href="/docs/getting-started/" className="rw-pill rw-pill--primary">
                Try Refweir locally
                <IconArrowRight className="rw-pill__arrow" />
              </Link>
              <a href="#blocked-merge" className="rw-link rw-cta__secondary">
                See a blocked merge
              </a>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

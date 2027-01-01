import type { Metadata } from 'next';
import Link from 'next/link';
import './home.css';
import { CopyCommand } from '@/components/copy-command';
import { SiteNav } from '@/components/home/site-nav';
import { SiteFoot } from '@/components/home/site-foot';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

const GITHUB = 'https://github.com/RavaniRoshan/refweir';
const INSTALL_COMMAND =
  'curl -fsSL https://raw.githubusercontent.com/RavaniRoshan/refweir/main/scripts/install.sh | bash';
const BOOTSTRAP_COMMAND =
  'refweird bootstrap --email admin@corp.refweir.dev --namespace acme --data-dir ./data';

const CONTRACT = [
  {
    num: '01',
    title: 'Lease',
    body: 'An agent receives a cryptographically signed capability lease valid for at most one hour and scoped to refs/heads/agent/*. No lease may include main, master, or refs/tags/; revocation is checked on every operation and fails closed.',
    code: `POST /mcp  tools/call  lease_request
{ "allowedRefs": ["refs/heads/agent/"], "ttlSeconds": 3600 }`,
    href: '/docs/explanation/capability-leases/',
    link: 'Capability leases',
  },
  {
    num: '02',
    title: 'Branch',
    body: 'The agent clones and pushes with plain Git over Smart-HTTP on :8080 or the embedded pure-Go SSH server on :2222. The same binary serves MCP at /mcp and a sandboxed tool surface at /mcp/readonly.',
    code: `git clone http://lease:<token>@127.0.0.1:8080/acme/demo.git
git push origin agent/first-run:refs/heads/agent/first-run`,
    href: '/docs/how-to/git-transport/',
    link: 'Git transports',
  },
  {
    num: '03',
    title: 'Merge',
    body: 'Checks are recorded against the exact head commit. Rulesets publish each blocker separately; the human reviewer decides. The pre-receive hook rejects secrets, path traversal, and writes outside the lease.',
    code: `checks -> head commit 9f2c1ab
ruleset: 1 approval · required checks · no direct main writes`,
    href: '/docs/explanation/merge-engine/',
    link: 'Merge and policy engine',
  },
];

const CLIENTS = [
  { name: 'Claude Code', note: 'MCP + Git', href: '/docs/tutorials/claude-code/' },
  { name: 'Cursor', note: 'MCP + Git', href: '/docs/tutorials/cursor/' },
  { name: 'Cline', note: 'MCP + Git', href: '/docs/tutorials/cline/' },
  { name: 'Codex CLI', note: 'MCP + Git', href: '/docs/tutorials/codex/' },
  { name: 'Any MCP client', note: 'JSON-RPC 2.0', href: '/docs/how-to/mcp-setup/' },
  { name: 'Git over SSH', note: ':2222', href: '/docs/how-to/git-transport/' },
];

const LIMITS = [
  {
    title: 'SQLite WAL single writer',
    body: 'Reads scale concurrently; disk write transactions serialize through SQLite WAL locking. Concurrency numbers are measured, not estimated — see docs/benchmarks.md.',
  },
  {
    title: 'go-git memory profile',
    body: 'Bare repository operations run in Go memory. On repositories larger than 2 GB memory use is higher than native C git.',
  },
  {
    title: 'LFS v1 is experimental',
    body: 'CAS storage and the file-locking protocol are implemented and tested, but frozen for launch and not part of the supported surface.',
  },
  {
    title: 'SSO returns 501',
    body: 'OIDC and SAML callback endpoints fail closed with HTTP 501 in this build. SCIM 2.0 user sync is likewise frozen as experimental.',
  },
];

export default function Home() {
  return (
    <div className="bp-page" id="top">
      <a href="#main" className="bp-skip bp-focus">Skip to content</a>
      <SiteNav current="home" />

      <main id="main">
        {/* Hero */}
        <section className="bp-hero">
          <div className="bp-wrap bp-hero__inner">
            <span className="bp-index">Self-hosted Git forge for coding agents</span>
            <h1 className="bp-h1">Give agents a branch. Keep the merge.</h1>
            <p className="bp-lead">
              Refweir is the self-hosted forge for coding agents. One pure-Go binary serves Git,
              MCP, policy checks, and a human review UI on your own hardware.
            </p>
            <div className="bp-hero__actions">
              <a href="#install" className="bp-btn bp-focus">Install Refweir</a>
              <Link prefetch={false} href="/docs/getting-started/" className="bp-btn bp-btn--quiet bp-focus">
                Read the docs
              </Link>
            </div>
            <div className="bp-hero__specs">
              <span>CGO_ENABLED=0</span>
              <span>SQLite WAL</span>
              <span>Apache-2.0</span>
              <span>v0.7.0</span>
            </div>
          </div>
        </section>

        {/* 01 / The contract */}
        <section className="bp-section" id="contract">
          <div className="bp-wrap">
            <div className="bp-section__head">
              <span className="bp-index">01 / The contract</span>
              <h2 className="bp-h2">Three boundaries, enforced by the server.</h2>
            </div>
            <div className="bp-contract">
              {CONTRACT.map((item) => (
                <article className="bp-row" key={item.num}>
                  <span className="bp-row__num">{item.num}</span>
                  <div>
                    <h3 className="bp-h3 bp-row__title">{item.title}</h3>
                    <p className="bp-body">{item.body}</p>
                    <Link prefetch={false} href={item.href} className="bp-link bp-row__link bp-focus">
                      {item.link} →
                    </Link>
                  </div>
                  <pre className="bp-row__code">{item.code}</pre>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 02 / Install */}
        <section className="bp-section" id="install">
          <div className="bp-wrap">
            <div className="bp-section__head">
              <span className="bp-index">02 / Install</span>
              <h2 className="bp-h2">Two commands to a running forge.</h2>
            </div>
            <div className="bp-terminal">
              <div className="bp-terminal__bar">
                <span>terminal · linux / macos / windows</span>
                <span>v0.7.0</span>
              </div>
              <div className="bp-terminal__body">
                <CopyCommand command={INSTALL_COMMAND} label="Copy the install command" />
                <CopyCommand command={BOOTSTRAP_COMMAND} label="Copy the bootstrap command" />
                <div className="bp-terminal__note">
                  Start the daemon with <code>refweird</code>, then open{' '}
                  <code>http://localhost:8080</code>. Bootstrap prints an administrative API key
                  once. If ports are occupied, set <code>REFWEIR_LISTEN_ADDR</code> and{' '}
                  <code>REFWEIR_SSH_ADDR</code> before starting; URL defaults derive from the
                  listen address.
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 03 / Compatibility */}
        <section className="bp-section" id="clients">
          <div className="bp-wrap">
            <div className="bp-section__head">
              <span className="bp-index">03 / Works with</span>
              <h2 className="bp-h2">Standard Git and standard MCP.</h2>
            </div>
            <div className="bp-clients">
              {CLIENTS.map((client) => (
                <Link
                  prefetch={false}
                  key={client.name}
                  href={client.href}
                  className="bp-client bp-focus"
                  aria-label={`${client.name} — ${client.note}`}
                >
                  <span className="bp-client__name">{client.name}</span>
                  <span className="bp-client__note">{client.note}</span>
                </Link>
              ))}
            </div>
            <p className="bp-body bp-clients__note">
              Each has a tested setup guide. No customer relationship, no vendor endorsement.
            </p>
          </div>
        </section>

        {/* 04 / Limits and sources */}
        <section className="bp-section" id="limits">
          <div className="bp-wrap">
            <div className="bp-section__head">
              <span className="bp-index">04 / Limits &amp; sources</span>
              <h2 className="bp-h2">What this build is, and what it is not.</h2>
            </div>
            <div className="bp-limits">
              {LIMITS.map((limit) => (
                <div className="bp-limit" key={limit.title}>
                  <span className="bp-limit__title">{limit.title}</span>
                  <p className="bp-body">{limit.body}</p>
                </div>
              ))}
            </div>
            <div className="bp-sources">
              <Link prefetch={false} href="/docs/" className="bp-link bp-focus">Documentation →</Link>
              <a href={`${GITHUB}/blob/main/CHANGELOG.md`} className="bp-link bp-focus" target="_blank" rel="noreferrer">Changelog →</a>
              <a href={`${GITHUB}/blob/main/THREAT_MODEL.md`} className="bp-link bp-focus" target="_blank" rel="noreferrer">Threat model →</a>
              <a href={`${GITHUB}/blob/main/CLAIMS.md`} className="bp-link bp-focus" target="_blank" rel="noreferrer">Claims ledger →</a>
              <a href={`${GITHUB}/blob/main/LAUNCH_READINESS.md`} className="bp-link bp-focus" target="_blank" rel="noreferrer">Launch readiness →</a>
              <a href={`${GITHUB}/releases`} className="bp-link bp-focus" target="_blank" rel="noreferrer">Releases →</a>
            </div>
          </div>
        </section>
      </main>

      <SiteFoot />
    </div>
  );
}

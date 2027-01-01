import type { Metadata } from 'next';
import Link from 'next/link';
import './home.css';
import { CopyCommand } from '@/components/copy-command';
import { AsciiWordmark } from '@/components/home/wordmark';
import { InstallTabs } from '@/components/home/install-tabs';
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

const WHAT = [
  {
    label: 'One binary',
    text: 'Pure-Go Smart-HTTP (:8080), SSH (:2222), MCP, REST, rulesets and the review UI ship in one CGO_ENABLED=0 executable.',
    href: '/docs/architecture/',
    link: 'architecture',
  },
  {
    label: 'Leases, not blanket tokens',
    text: 'HMAC or Ed25519 capability leases expire within one hour and cannot include main, master or refs/tags/.',
    href: '/docs/explanation/capability-leases/',
    link: 'capability leases',
  },
  {
    label: 'Your storage',
    text: 'SQLite WAL and bare Git repositories on your own disk. A backup is a file, not a database migration.',
    href: '/docs/getting-started/',
    link: 'getting started',
  },
  {
    label: 'Policy at the boundary',
    text: 'Pre-receive secret scanning, ref traversal guards, commit-bound checks and rulesets decide each merge.',
    href: '/docs/how-to/rulesets/',
    link: 'rulesets',
  },
];

const LOOP = [
  {
    mark: '[1]',
    label: 'Request a lease',
    text: 'POST /mcp  tools/call  lease_request  {"allowedRefs":["refs/heads/agent/"],"ttlSeconds":3600}',
  },
  {
    mark: '[2]',
    label: 'Clone under the lease',
    text: 'git clone http://lease:<token>@127.0.0.1:8080/acme/demo.git',
  },
  {
    mark: '[3]',
    label: 'Push to an agent branch',
    text: 'git push origin agent/first-run:refs/heads/agent/first-run',
  },
  {
    mark: '[4]',
    label: 'Review and merge',
    text: 'Checks bind to the head commit; rulesets name each blocker; the human decides.',
  },
];

const CLIENTS = [
  { name: 'Claude Code', href: '/docs/tutorials/claude-code/' },
  { name: 'Cursor', href: '/docs/tutorials/cursor/' },
  { name: 'Cline', href: '/docs/tutorials/cline/' },
  { name: 'Codex CLI', href: '/docs/tutorials/codex/' },
  { name: 'Any MCP client', href: '/docs/how-to/mcp-setup/' },
  { name: 'Git over SSH', href: '/docs/how-to/git-transport/' },
];

const FAQ = [
  {
    q: 'Does an agent ever get a push to main?',
    a: 'No. A lease cannot allow refs/heads/main, refs/heads/master or refs/tags/, is capped at one hour, and is checked for revocation on every Git operation.',
  },
  {
    q: 'Do I need an external database or an SSH daemon?',
    a: 'No. SQLite in WAL mode and a pure-Go SSH server are embedded in refweird. Host git is used for packfile transfer.',
  },
  {
    q: 'What happens on port conflict?',
    a: 'Set REFWEIR_LISTEN_ADDR and REFWEIR_SSH_ADDR. Default PublicURL and GitURL derive from the listen address; /metrics stays loopback or authenticated unless REFWEIR_METRICS_PUBLIC=1.',
  },
  {
    q: 'Is SSO supported?',
    a: 'No. OIDC and SAML callback endpoints return HTTP 501 in this build. SCIM 2.0 user sync is frozen as experimental.',
  },
];

const LIMITS = [
  'SQLite WAL is single-writer: disk write transactions serialize; read lookups scale concurrently.',
  'go-git runs bare repository operations in Go memory; larger-than-2 GB repositories use more memory than native C git.',
  'Git LFS v1 CAS and file locking are implemented and tested but experimental and frozen for launch.',
  'OIDC/SAML SSO returns HTTP 501; SCIM 2.0 is frozen as experimental.',
];

export default function Home() {
  return (
    <div className="mp-page" id="top">
      <a href="#main" className="mp-skip mp-focus">Skip to content</a>
      <SiteNav current="home" />

      <main id="main" className="mp-wrap">
        {/* Hero */}
        <section className="mp-hero mp-hero__inner">
          <span className="mp-badge">[v0.7.0] early release</span>
          <h1 className="mp-display">The self-hosted Git forge for coding agents.</h1>
          <p className="mp-body">
            Refweir gives agents a real Git home — repositories, pull requests, checks and
            review — on hardware you control. One pure-Go binary, scoped capability leases,
            and human merge authority.
          </p>
          <CopyCommand command={INSTALL_COMMAND} label="Copy the install command" />
          <div className="mp-hero__actions">
            <a href="#install" className="mp-btn mp-focus">Get started</a>
            <Link prefetch={false} href="/docs/getting-started/" className="mp-btn mp-btn--quiet mp-focus">
              Read docs →
            </Link>
          </div>
        </section>

        {/* The single dark surface: hero TUI mockup */}
        <section className="mp-tui" aria-label="Refweir daemon terminal preview">
          <AsciiWordmark dark />
          <div className="mp-tui__prompt">{BOOTSTRAP_COMMAND}</div>
          <div className="mp-tui__hints">
            <span>tab lease</span>
            <span>ctrl-p commands</span>
            <span>:8080 smart-http</span>
            <span>:2222 ssh</span>
            <span>/mcp json-rpc</span>
          </div>
        </section>

        {/* [+] What is Refweir? */}
        <section className="mp-section" id="what">
          <h2 className="mp-section__label">[+] What is Refweir?</h2>
          <ul className="mp-list">
            {WHAT.map((item) => (
              <li className="mp-row" key={item.label}>
                <span className="mp-row__mark" aria-hidden="true">[+]</span>
                <span className="mp-row__text">
                  <strong>{item.label}</strong> &nbsp; {item.text}{' '}
                  <Link prefetch={false} href={item.href} className="mp-link">{item.link} →</Link>
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* [x] The agent loop */}
        <section className="mp-section" id="loop">
          <h2 className="mp-section__label">[x] The agent loop</h2>
          <ul className="mp-list">
            {LOOP.map((step) => (
              <li className="mp-row" key={step.mark}>
                <span className="mp-row__mark" aria-hidden="true">{step.mark}</span>
                <span className="mp-row__text">
                  <strong>{step.label}</strong>
                  <br />
                  <code>{step.text}</code>
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* [+] Install */}
        <section className="mp-section" id="install">
          <h2 className="mp-section__label">[+] Install</h2>
          <InstallTabs />
          <p className="mp-body mp-install__note">
            Run <code className="mp-code">refweird</code> after bootstrap, then open{' '}
            <code className="mp-code">http://localhost:8080</code>. The bootstrap output prints an
            administrative API key once. If ports are occupied, set{' '}
            <code className="mp-code">REFWEIR_LISTEN_ADDR</code> and{' '}
            <code className="mp-code">REFWEIR_SSH_ADDR</code>; URL defaults derive from the listen
            address. <Link prefetch={false} href="/docs/how-to/mcp-setup/" className="mp-link">MCP setup →</Link>
          </p>
        </section>

        {/* [+] Works with */}
        <section className="mp-section" id="clients">
          <h2 className="mp-section__label">[+] Works with</h2>
          <ul className="mp-list">
            {CLIENTS.map((client) => (
              <li className="mp-row" key={client.name}>
                <span className="mp-row__mark" aria-hidden="true">[-]</span>
                <span className="mp-row__text">
                  <Link prefetch={false} href={client.href} className="mp-link">{client.name} →</Link>
                </span>
              </li>
            ))}
          </ul>
          <p className="mp-caption">Each has a tested setup guide. No customer relationship, no vendor endorsement.</p>
        </section>

        {/* [+] FAQ */}
        <section className="mp-section" id="faq">
          <h2 className="mp-section__label">[+] FAQ</h2>
          <div className="mp-faq">
            {FAQ.map((item) => (
              <details className="mp-faq__item" key={item.q}>
                <summary>
                  <span className="mp-faq__toggle" aria-hidden="true" />
                  <span>{item.q}</span>
                </summary>
                <p className="mp-body">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* [-] Limits & sources */}
        <section className="mp-section" id="limits">
          <h2 className="mp-section__label">[-] Limits &amp; sources</h2>
          <ul className="mp-list">
            {LIMITS.map((text) => (
              <li className="mp-row" key={text}>
                <span className="mp-row__mark" aria-hidden="true">[-]</span>
                <span className="mp-row__text">{text}</span>
              </li>
            ))}
          </ul>
          <p className="mp-body mp-sources">
            <Link prefetch={false} href="/docs/" className="mp-link">Documentation →</Link>
            {' · '}
            <a href={`${GITHUB}/blob/main/CHANGELOG.md`} className="mp-link" target="_blank" rel="noreferrer">Changelog →</a>
            {' · '}
            <a href={`${GITHUB}/blob/main/THREAT_MODEL.md`} className="mp-link" target="_blank" rel="noreferrer">Threat model →</a>
            {' · '}
            <a href={`${GITHUB}/blob/main/CLAIMS.md`} className="mp-link" target="_blank" rel="noreferrer">Claims →</a>
            {' · '}
            <a href={`${GITHUB}/blob/main/LAUNCH_READINESS.md`} className="mp-link" target="_blank" rel="noreferrer">Readiness →</a>
            {' · '}
            <a href={`${GITHUB}/releases`} className="mp-link" target="_blank" rel="noreferrer">Releases →</a>
          </p>
        </section>
      </main>

      <SiteFoot />
    </div>
  );
}

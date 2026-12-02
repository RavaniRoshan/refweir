import Link from 'next/link';
import './landing.css';
import { CopyCommand } from '@/components/copy-command';
import {
  IconArrowRight,
  IconArrowUpRight,
  IconBranch,
  IconCheck,
  IconGitHub,
  IconPlug,
  IconServer,
  IconX,
  Logomark,
} from '@/components/icons';
import { Walkthrough } from '@/components/walkthrough';
import { asset } from '@/lib/asset';

const INSTALL_COMMAND =
  'curl -fsSL https://raw.githubusercontent.com/RavaniRoshan/refweir/main/scripts/install.sh | bash';
const BOOTSTRAP_COMMAND =
  'refweird bootstrap --email admin@corp.refweir.dev --namespace acme --data-dir ./data';

const SPECS = ['Pure Go', 'Zero CGO', 'One binary', 'SQLite WAL', 'Apache-2.0', 'v0.6.0-beta'];

const CALLOUTS = [
  { key: 'a', label: 'Lease scope · refs/heads/agent/*' },
  { key: 'b', label: 'Checks on 9f2c1ab · passing' },
  { key: 'c', label: 'Merge decision · blocked' },
];

const LIMITS = [
  {
    label: 'SQLite single-writer',
    body: 'Writes are serialized through SQLite WAL. Reads scale across goroutines; write throughput is sized for teams of 1–50 concurrent agents and engineers, not for a public forge.',
  },
  {
    label: 'go-git memory on large repositories',
    body: 'Packing happens in Go memory rather than through a native helper. Memory grows on repositories above roughly 2 GB, which is a deliberate trade for a self-contained binary.',
  },
  {
    label: 'Git LFS is experimental',
    body: 'The content-addressable store and the locking protocol pass their tests, and both are frozen for this release. Treat them as an evaluation path, not a storage commitment.',
  },
  {
    label: 'SSO endpoints return 501',
    body: 'OIDC and SAML handlers exist and are not wired into the admin routes. Single sign-on is documented as unavailable in this release rather than shown as a setting that does nothing.',
  },
];

export default function Home() {
  return (
    <div className="rw-page">
      <a href="#main" className="rw-skip">
        Skip to content
      </a>

      <header className="rw-header">
        <div className="rw-shell rw-header__inner">
          <Link href="/" className="rw-brand">
            <Logomark size={22} />
            <span>refweir.dev</span>
            <span className="rw-brand__version">v0.6.0-beta</span>
          </Link>
          <nav className="rw-nav" aria-label="Primary">
            <a href="#workflow" className="rw-nav__link rw-nav__link--optional">
              Workflow
            </a>
            <a href="#features" className="rw-nav__link rw-nav__link--optional">
              Features
            </a>
            <Link href="/docs/" className="rw-nav__link">
              Docs
            </Link>
            <a
              href="https://github.com/RavaniRoshan/refweir"
              target="_blank"
              rel="noreferrer"
              className="rw-nav__link rw-nav__github"
            >
              <IconGitHub className="size-4" />
              <span className="rw-nav__link--optional">GitHub</span>
            </a>
          </nav>
        </div>
      </header>

      <main id="main">
        {/* Hero */}
        <section className="rw-hero">
          <div className="rw-shell rw-hero__inner">
            <div className="rw-hero__meta">
              <span className="rw-hero__fact">
                <span className="rw-eyebrow__dot" />
                Self-hosted
              </span>
              <span className="rw-hero__fact">Apache-2.0</span>
              <span className="rw-hero__fact">One pure-Go binary</span>
            </div>

            <h1 className="rw-h1">
              <span className="rw-h1__line">Give agents a branch.</span>
              <span className="rw-h1__line rw-h1__accent">Keep the merge.</span>
            </h1>

            <div className="rw-hero__row">
              <div className="rw-hero__copy">
                <p className="rw-lede">
                  An agent gets a lease-scoped branch and a deadline. You get the diff, the checks
                  on that exact commit, and the reason a merge is allowed or blocked. Git, review,
                  MCP, and the UI ship in one binary on your hardware.
                </p>

                <div className="rw-actions rw-hero__actions">
                  <Link href="/docs/getting-started/" className="rw-btn rw-btn--primary">
                    Start the quickstart
                    <IconArrowRight className="rw-btn__arrow" />
                  </Link>
                  <a href="#workflow" className="rw-btn rw-btn--ghost">
                    Walk through a review
                  </a>
                </div>

                <p className="rw-support">
                  No account, no control plane, no vendor SDK. Any MCP-capable agent and any Git
                  client can talk to it.
                </p>
              </div>

              <figure className="rw-shot">
                <div className="rw-shot__frame">
                  <img
                    className="rw-shot__img"
                    src={asset('/product/forge-pr.png')}
                    width={1440}
                    height={900}
                    alt="A pull request in the Refweir forge: agent branch, changed files, checks on the current commit, and a blocked merge beside the diff."
                  />
                </div>
                {CALLOUTS.map((callout, index) => (
                  <span key={callout.key} className={`rw-callout rw-callout--${callout.key}`}>
                    <span className="rw-callout__num">{index + 1}</span>
                    {callout.label}
                  </span>
                ))}
                <figcaption className="rw-shot__caption">
                  <span>Demo capture · local seed instance</span>
                  <span>v0.6.0-beta</span>
                </figcaption>
              </figure>
            </div>

            <ol className="rw-legend">
              {CALLOUTS.map((callout, index) => (
                <li key={callout.key}>
                  <span className="rw-callout__num">{index + 1}</span>
                  <span>{callout.label}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Spec strip */}
        <div className="rw-spec">
          <div className="rw-shell">
            <ul className="rw-spec__list">
              {SPECS.map((spec) => (
                <li key={spec}>{spec}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Review walkthrough */}
        <section id="workflow" className="rw-section">
          <div className="rw-shell">
            <p className="rw-kicker">Review walkthrough</p>
            <h2 className="rw-h2 rw-rise">One pull request, four questions.</h2>
            <p className="rw-lede rw-rise rw-rise--d1" style={{ marginTop: '0.85rem' }}>
              What was this agent allowed to change, what actually changed, what evidence is
              attached to that commit, and why is the merge blocked. Step through the same four
              panels a reviewer sees.
            </p>
            <Walkthrough />
          </div>
        </section>

        {/* Features */}
        <section id="features" className="rw-section rw-hairline-top">
          <div className="rw-shell">
            <p className="rw-kicker">What it does</p>
            <h2 className="rw-h2 rw-rise">Scoped access. Reviewable change. The merge stays human.</h2>

            <div style={{ marginTop: 'clamp(2.5rem, 2rem + 3vw, 4rem)' }}>
              {/* 01 — Scoped Git access */}
              <article className="rw-feature rw-feature--split">
                <div className="rw-feature__copy rw-rise">
                  <h3 className="rw-feature__title">
                    <span className="rw-feature__icon">
                      <IconBranch />
                    </span>
                    Scoped Git access
                  </h3>
                  <p className="rw-support">
                    An agent never holds a credential that can write to <code>main</code>. It holds
                    an HMAC lease limited to <code>refs/heads/agent/*</code> and a deadline. The
                    boundary is enforced at pre-receive, so it holds for Smart-HTTP and for the
                    embedded SSH server alike — a push to <code>main</code> is rejected, not merely
                    discouraged.
                  </p>
                  <Link href="/docs/explanation/capability-leases/" className="rw-feature__link">
                    How capability leases work
                    <IconArrowUpRight />
                  </Link>
                </div>

                <div className="rw-panel rw-terminal rw-rise rw-rise--d1">
                  <div className="rw-panel__bar">
                    <span>acme/checkout-service</span>
                    <span className="rw-panel__pills">
                      <span className="rw-pill">ttl 60m</span>
                      <span className="rw-pill">pre-receive</span>
                    </span>
                  </div>
                  <pre className="rw-code">
                    <code>
                      <span className="rw-code__dim">
                        {'$ refweir lease issue --repo acme/checkout-service --ttl 60m\n'}
                      </span>
                      {'issued '}
                      <span className="rw-code__key">agl_7f3c…a91</span>
                      {' · scope '}
                      <span className="rw-code__str">refs/heads/agent/*</span>
                      {'\n\n'}
                      <span className="rw-code__dim">
                        {'$ git push origin agent/rounding\n'}
                      </span>
                      {'   b9c1e04..9f2c1ab  agent/rounding -> agent/rounding\n\n'}
                      <span className="rw-code__dim">{'$ git push origin HEAD:main\n'}</span>
                      <span style={{ color: 'var(--danger)' }}>
                        {'remote: GH007: lease boundary rejects refs/heads/main\n'}
                      </span>
                    </code>
                  </pre>
                </div>
              </article>

              {/* 02 — Review and policy */}
              <article className="rw-feature rw-feature--flip">
                <div className="rw-feature__copy rw-rise">
                  <h3 className="rw-feature__title">
                    <span className="rw-feature__icon">
                      <IconCheck />
                    </span>
                    Review and policy
                  </h3>
                  <p className="rw-support">
                    Every pull request names its merge base and head, shows the files that actually
                    changed, and lists the checks recorded against that commit. When a rule blocks
                    the merge, the rule is named next to the button instead of being left behind a
                    failed request.
                  </p>
                  <Link href="/docs/explanation/merge-engine/" className="rw-feature__link">
                    The merge engine
                    <IconArrowUpRight />
                  </Link>
                </div>

                <div className="rw-rise rw-rise--d1">
                  <div className="rw-panel">
                    <div className="rw-panel__bar">
                      <span>PR #142 · Fix rounding in total_cents</span>
                      <span className="rw-panel__pills">
                        <span className="rw-pill">base 4d81e07</span>
                        <span className="rw-pill">head 9f2c1ab</span>
                      </span>
                    </div>
                    <div className="rw-diff">
                      <div className="rw-diff__row" data-sign="ctx">
                        <span className="rw-diff__num">141</span>
                        <span className="rw-diff__mark" aria-hidden="true">
                          {' '}
                        </span>
                        <span className="rw-diff__code">
                          {'func Total(subtotal, shipping int64) int64 {'}
                        </span>
                      </div>
                      <div className="rw-diff__row" data-sign="del">
                        <span className="rw-diff__num">142</span>
                        <span className="rw-diff__mark" aria-hidden="true">
                          −
                        </span>
                        <span className="rw-diff__code">
                          {'    return int64(math.Round(float64(subtotal + shipping)))'}
                        </span>
                      </div>
                      <div className="rw-diff__row" data-sign="add">
                        <span className="rw-diff__num">142</span>
                        <span className="rw-diff__mark" aria-hidden="true">
                          +
                        </span>
                        <span className="rw-diff__code">
                          {'    return roundHalfUp(subtotal+shipping, currency)'}
                        </span>
                      </div>
                      <div className="rw-diff__row" data-sign="ctx">
                        <span className="rw-diff__num">143</span>
                        <span className="rw-diff__mark" aria-hidden="true">
                          {' '}
                        </span>
                        <span className="rw-diff__code">{'}'}</span>
                      </div>
                    </div>
                    <div className="rw-checks">
                      <p className="rw-checks__title">Checks on 9f2c1ab</p>
                      <ul className="rw-checks__list">
                        <li className="rw-checks__item" data-tone="pass">
                          <IconCheck />
                          <span>unit tests</span>
                          <span className="rw-checks__meta">pass · 2m 14s</span>
                        </li>
                        <li className="rw-checks__item" data-tone="pass">
                          <IconCheck />
                          <span>secret scan</span>
                          <span className="rw-checks__meta">pass · 3s</span>
                        </li>
                        <li className="rw-checks__item" data-tone="blocked">
                          <IconX />
                          <span>required review</span>
                          <span className="rw-checks__meta">missing on this head</span>
                        </li>
                      </ul>
                    </div>
                  </div>
                  <div className="rw-rule">
                    <span className="rw-rule__label">Merge blocked</span>
                    <p className="rw-rule__body">
                      A required approval exists on <code>7a1e9b2</code>, not on{' '}
                      <code>9f2c1ab</code>. The head moved after approval, so the approval is shown
                      as outdated and no longer authorises the merge.
                    </p>
                  </div>
                </div>
              </article>

              {/* 03 — MCP */}
              <article className="rw-feature rw-feature--split">
                <div className="rw-feature__copy rw-rise">
                  <h3 className="rw-feature__title">
                    <span className="rw-feature__icon">
                      <IconPlug />
                    </span>
                    MCP, not a private API
                  </h3>
                  <p className="rw-support">
                    Agents read trees, inspect diffs, open pull requests, and request leases over
                    the Model Context Protocol. <code>/mcp</code> exposes the working tool set;{' '}
                    <code>/mcp/readonly</code> is the sandbox for agents that only need to look.
                    There is no vendor SDK to adopt and nothing to proxy.
                  </p>
                  <Link href="/docs/how-to/mcp-setup/" className="rw-feature__link">
                    Connect an agent over MCP
                    <IconArrowUpRight />
                  </Link>
                </div>

                <div className="rw-panel rw-rise rw-rise--d1">
                  <div className="rw-panel__bar">
                    <span>client configuration</span>
                    <span className="rw-panel__pills">
                      <span className="rw-pill">JSON</span>
                    </span>
                  </div>
                  <div className="rw-endpoints">
                    <span className="rw-endpoint">
                      <IconPlug />
                      /mcp
                    </span>
                    <span className="rw-endpoint">
                      <IconPlug />
                      /mcp/readonly
                    </span>
                  </div>
                  <pre className="rw-code">
                    <code>
                      {'{\n  '}
                      <span className="rw-code__key">&quot;mcpServers&quot;</span>
                      {': {\n    '}
                      <span className="rw-code__key">&quot;refweir&quot;</span>
                      {': {\n      '}
                      <span className="rw-code__key">&quot;url&quot;</span>
                      {': '}
                      <span className="rw-code__str">
                        &quot;http://localhost:8080/mcp&quot;
                      </span>
                      {'\n    }\n  }\n}'}
                    </code>
                  </pre>
                </div>
              </article>

              {/* 04 — Self-hosting */}
              <article className="rw-feature rw-feature--flip">
                <div className="rw-feature__copy rw-rise">
                  <h3 className="rw-feature__title">
                    <span className="rw-feature__icon">
                      <IconServer />
                    </span>
                    One binary, your hardware
                  </h3>
                  <p className="rw-support">
                    <code>CGO_ENABLED=0</code>. Port <code>:8080</code> serves the UI, the REST API,
                    Smart-HTTP, and MCP. Port <code>:2222</code> is an embedded SSH server, so there
                    is no host daemon to install. Repositories are bare directories on disk and
                    state lives in SQLite WAL.
                  </p>
                  <Link href="/docs/architecture/" className="rw-feature__link">
                    Architecture and data layout
                    <IconArrowUpRight />
                  </Link>
                </div>

                <div className="rw-arch rw-rise rw-rise--d1">
                  <div className="rw-arch__node">
                    <p className="rw-arch__node-title">Agent</p>
                    <p className="rw-arch__node-sub">any MCP client · git</p>
                  </div>
                  <span className="rw-arch__link" aria-hidden="true" />
                  <div className="rw-arch__node rw-arch__node--core">
                    <p className="rw-arch__node-title">refweird</p>
                    <p className="rw-arch__node-sub">single process · no sidecar</p>
                    <div className="rw-arch__ports">
                      <span className="rw-arch__port">:8080 UI · REST · Git · MCP</span>
                      <span className="rw-arch__port">:2222 SSH</span>
                      <span className="rw-arch__port">SQLite WAL</span>
                    </div>
                  </div>
                  <span className="rw-arch__link" aria-hidden="true" />
                  <div className="rw-arch__node">
                    <p className="rw-arch__node-title">Reviewer</p>
                    <p className="rw-arch__node-sub">browser · your network</p>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* Limits */}
        <section id="limits" className="rw-section rw-hairline-top">
          <div className="rw-shell">
            <p className="rw-kicker">Operating limits</p>
            <h2 className="rw-h2 rw-rise">What this build does not do.</h2>
            <p className="rw-support rw-rise rw-rise--d1" style={{ marginTop: '0.75rem' }}>
              These are engineering trade-offs, not a roadmap. They are listed here so a team can
              decide before installing, not after.
            </p>
            <dl className="rw-limits">
              {LIMITS.map((limit, index) => (
                <div key={limit.label} className={`rw-limit rw-rise rw-rise--d${index % 3}`}>
                  <dt className="rw-limit__label">
                    <span className="rw-limit__flag" aria-hidden="true" />
                    {limit.label}
                  </dt>
                  <dd className="rw-limit__body">{limit.body}</dd>
                </div>
              ))}
            </dl>
            <p className="rw-support" style={{ marginTop: '1.25rem' }}>
              <Link href="/docs/development/status/" className="rw-feature__link">
                Tested, experimental, and unavailable in this release
                <IconArrowUpRight />
              </Link>
            </p>
          </div>
        </section>

        {/* Install */}
        <section id="install" className="rw-section rw-hairline-top">
          <div className="rw-shell">
            <p className="rw-kicker">Install</p>
            <h2 className="rw-h2 rw-rise">Three commands to a first pull request.</h2>

            <div className="rw-install">
              <div className="rw-install__steps">
                <div className="rw-install__step">
                  <span className="rw-install__num">1</span>
                  <span className="rw-install__label">Check what you already have</span>
                  <ul className="rw-prereqs">
                    <li>Linux</li>
                    <li>macOS</li>
                    <li>Windows</li>
                    <li>Git 2.30+</li>
                  </ul>
                </div>

                <div className="rw-install__step">
                  <span className="rw-install__num">2</span>
                  <span className="rw-install__label">Install the release</span>
                  <CopyCommand command={INSTALL_COMMAND} label="Copy the install command" />
                </div>

                <div className="rw-install__step">
                  <span className="rw-install__num">3</span>
                  <span className="rw-install__label">Bootstrap an administrator</span>
                  <CopyCommand command={BOOTSTRAP_COMMAND} label="Copy the bootstrap command" />
                  <p className="rw-install__hint" style={{ gridColumn: '2' }}>
                    Then open <code>http://localhost:8080</code>. The bootstrap step prints an
                    administrative token once; it is not shown again.
                  </p>
                </div>

                <p className="rw-install__hint">
                  Full flags, source builds, and troubleshooting live in{' '}
                  <Link href="/docs/getting-started/" className="rw-feature__link">
                    getting started
                  </Link>
                  .
                </p>
              </div>

              <div className="rw-output rw-rise rw-rise--d1">
                <div className="rw-output__bar">
                  <span>expected output</span>
                  <span>v0.6.0-beta</span>
                </div>
                <pre className="rw-output__lines">
                  <code>
                    {'refweird installed → ~/.local/bin\n'}
                    {'refweir  installed → ~/.local/bin\n'}
                    {'checksum '}
                    <span className="rw-output__ok">verified</span>
                    {'\n\n'}
                    {'namespace acme created\n'}
                    {'admin administrator@corp.refweir.dev\n'}
                    {'token '}
                    <span className="rw-code__dim">shown once, save it now</span>
                    {'\n\n'}
                    {'listening :8080  :2222\n'}
                    <span className="rw-caret" aria-hidden="true" />
                  </code>
                </pre>
              </div>
            </div>
          </div>
        </section>

        {/* Closing band */}
        <section className="rw-band">
          <div className="rw-shell rw-band__inner">
            <h2 className="rw-band__title">Give your agents a branch. Keep the merge.</h2>
            <div className="rw-actions">
              <Link href="/docs/getting-started/" className="rw-btn rw-btn--primary">
                Start the quickstart
                <IconArrowRight className="rw-btn__arrow" />
              </Link>
              <a href="#workflow" className="rw-btn rw-btn--ghost">
                Walk through a review
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="rw-footer">
        <div className="rw-shell">
          <div className="rw-footer__grid">
            <div className="rw-footer__brand">
              <Link href="/" className="rw-brand">
                <Logomark size={20} />
                <span>refweir.dev</span>
              </Link>
              <p className="rw-footer__tagline">
                A self-hosted Git forge where coding agents hold scoped leases and humans keep the
                merge.
              </p>
            </div>

            <div>
              <p className="rw-footer__col-title">Product</p>
              <ul className="rw-footer__links">
                <li>
                  <a href="#workflow">Review workflow</a>
                </li>
                <li>
                  <a href="#features">Features</a>
                </li>
                <li>
                  <a href="#limits">Operating limits</a>
                </li>
                <li>
                  <a href="#install">Install</a>
                </li>
              </ul>
            </div>

            <div>
              <p className="rw-footer__col-title">Docs</p>
              <ul className="rw-footer__links">
                <li>
                  <Link href="/docs/getting-started/">Getting started</Link>
                </li>
                <li>
                  <Link href="/docs/explanation/capability-leases/">Capability leases</Link>
                </li>
                <li>
                  <Link href="/docs/how-to/rulesets/">Rulesets</Link>
                </li>
                <li>
                  <Link href="/docs/reference/cli/">CLI reference</Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="rw-footer__col-title">Project</p>
              <ul className="rw-footer__links">
                <li>
                  <Link href="/docs/architecture/">Architecture</Link>
                </li>
                <li>
                  <Link href="/docs/development/status/">Release status</Link>
                </li>
                <li>
                  <a
                    href="https://github.com/RavaniRoshan/refweir/releases"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Releases
                  </a>
                </li>
                <li>
                  <a href="https://github.com/RavaniRoshan/refweir" target="_blank" rel="noreferrer">
                    Source
                  </a>
                </li>
                <li>
                  <Link href="/docs/legal/">Legal</Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="rw-footer__meta">
            <span>refweir.dev · v0.6.0-beta · Apache-2.0</span>
            <span>Pure Go · zero CGO · one binary</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

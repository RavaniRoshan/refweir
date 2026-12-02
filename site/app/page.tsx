import type { Metadata } from 'next';
import Link from 'next/link';
import './landing.css';
import { CopyCommand } from '@/components/copy-command';
import { IconArrowRight, IconArrowUpRight, IconCheck, IconX } from '@/components/icons';
import { Rail } from '@/components/marketing/rail';
import { Reveal } from '@/components/marketing/reveal';
import { SiteFooter } from '@/components/marketing/site-footer';
import { SiteHeader } from '@/components/marketing/site-header';
import { asset } from '@/lib/asset';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

const INSTALL_COMMAND =
  'curl -fsSL https://raw.githubusercontent.com/RavaniRoshan/refweir/main/scripts/install.sh | bash';
const BOOTSTRAP_COMMAND =
  'refweird bootstrap --email admin@corp.refweir.dev --namespace acme --data-dir ./data';
const GITHUB = 'https://github.com/RavaniRoshan/refweir';

/** CSS custom properties are not part of React's style type. */
const delay = (ms: number) => ({ '--reveal-delay': `${ms}ms` }) as React.CSSProperties;

const SLIDES = [
  {
    src: asset('/product/forge-pr.png'),
    alt: 'Pull request for acme/checkout-service: the lease scope and the checks recorded on the current head sit beside the diff, with a merge decision panel that states why the merge is blocked.',
    tag: 'Pull request',
    caption: 'Lease scope, checks on 9f2c1ab, and the merge decision in one view.',
  },
  {
    src: asset('/product/forge-agents.png'),
    alt: 'Agent console listing issued capability leases with the repository, allowed ref family and expiry for each agent.',
    tag: 'Agent leases',
    caption: 'Every agent holds a scoped, expiring lease — never repository-wide access.',
  },
  {
    src: asset('/product/forge-home.png'),
    alt: 'Repository overview with the review queue, recent commits and the clone URL for a self-hosted instance.',
    tag: 'Repository',
    caption: 'The forge you run yourself: repositories, review queue and clone URLs.',
  },
];

const STEPS = [
  {
    label: '01 / Lease scope',
    title: 'What this agent was allowed to change',
    lead: 'A lease is issued to one agent for one repository, one ref family and one deadline. Nothing outside that scope can be written, and the record outlives the session.',
    link: { href: '/docs/explanation/capability-leases/', label: 'How capability leases work' },
  },
  {
    label: '02 / Proposed change',
    title: 'What actually changed',
    lead: 'The review states the comparison it is showing — base, head and merge base — instead of leaving three-dot you to infer. A failed merge base is reported, not hidden behind a diff that looks complete.',
    link: { href: '/docs/explanation/merge-engine/', label: 'How the merge engine compares' },
  },
  {
    label: '03 / Checks on this commit',
    title: 'Evidence for this exact head',
    lead: 'Check results are attached to the commit they ran on. When a new push lands, the old pass stops counting and the review says so before you merge.',
    link: { href: '/docs/how-to/rulesets/', label: 'Required checks and rulesets' },
  },
  {
    label: '04 / Merge decision',
    title: 'Why the merge is blocked — or allowed',
    lead: 'Each gate reports its own outcome and the reason behind it. A failing policy, an outdated check and a missing approval are three different blockers, so the panel names them separately.',
    link: { href: '/docs/explanation/merge-engine/', label: 'Read the gate rules' },
  },
];

const TRIO = [
  {
    n: '1',
    tag: 'Install',
    variant: 'ink',
    title: 'Fetch the release',
    body: 'One command resolves the release for your platform, checks the published checksum and installs both binaries — never a moving branch.',
  },
  {
    n: '2',
    tag: 'Bootstrap',
    variant: 'soft',
    title: 'Create the forge',
    body: 'Bootstrap writes the administrator, the namespace and the SQLite database, then prints a token exactly once.',
  },
  {
    n: '3',
    tag: 'Connect',
    variant: 'soft',
    title: 'Give an agent a branch',
    body: 'Issue a lease, hand the agent its clone URL and the MCP endpoint, and wait for a pull request instead of a push to main.',
  },
];

const CLIENTS = [
  { name: 'Claude Code', href: '/docs/tutorials/claude-code/', note: 'MCP + Git' },
  { name: 'Cursor', href: '/docs/tutorials/cursor/', note: 'MCP + Git' },
  { name: 'Cline', href: '/docs/tutorials/cline/', note: 'MCP + Git' },
  { name: 'Codex CLI', href: '/docs/tutorials/codex/', note: 'MCP + Git' },
  { name: 'Any MCP client', href: '/docs/how-to/mcp-setup/', note: 'Setup guide' },
  { name: 'Git over SSH', href: '/docs/how-to/git-transport/', note: 'Transport' },
];

const PANELS = [
  {
    tone: 'sky',
    index: '01 · Lease',
    title: 'Scope before write',
    link: { href: '/docs/explanation/capability-leases/', label: 'Capability leases' },
  },
  {
    tone: 'cream',
    index: '02 · Change',
    title: 'A diff with its provenance',
    link: { href: '/docs/explanation/merge-engine/', label: 'Merge engine' },
  },
  {
    tone: 'lilac',
    index: '03 · Checks',
    title: 'Results bound to a commit',
    link: { href: '/docs/how-to/rulesets/', label: 'Rulesets' },
  },
  {
    tone: 'butter',
    index: '04 · Merge',
    title: 'The gate explains itself',
    link: { href: '/docs/tutorials/first-agent/', label: 'First agent walkthrough' },
  },
];

const EVIDENCE = [
  {
    label: 'Changelog',
    value: 'Every change, dated',
    note: 'Released work and known limits in one file.',
    href: `${GITHUB}/blob/main/CHANGELOG.md`,
  },
  {
    label: 'Threat model',
    value: 'What Refweir trusts',
    note: 'The security boundary, written down.',
    href: `${GITHUB}/blob/main/THREAT_MODEL.md`,
  },
  {
    label: 'Readiness',
    value: 'What we have not verified',
    note: 'Open gates, kept next to the release.',
    href: `${GITHUB}/blob/main/LAUNCH_READINESS.md`,
  },
  {
    label: 'Loop contract',
    value: 'What an agent may do',
    note: 'The agent loop, step by step.',
    href: `${GITHUB}/blob/main/LOOP_GOALS.md`,
  },
  {
    label: 'Releases',
    value: 'Signed artefacts',
    note: 'Binaries and checksums, per version.',
    href: `${GITHUB}/releases`,
  },
];

export default function Home() {
  return (
    <div className="rw-page">
      <noscript>
        <style>{'[data-reveal]{opacity:1!important;transform:none!important}'}</style>
      </noscript>

      <a href="#main" className="rw-skip">
        Skip to content
      </a>

      <SiteHeader />
      <Reveal />

      <main id="main">
        {/* ── Hero ─────────────────────────────────────────────────────── */}
        <section className="rw-hero">
          <div className="rw-shell rw-hero__inner">
            <p className="rw-eyebrow">Self-hosted Git forge · Apache-2.0</p>
            <h1 className="rw-display rw-hero__title">
              Give agents a branch. Keep the merge.
            </h1>
            <p className="rw-lead rw-hero__lead">
              Refweir gives every coding agent a scoped, expiring lease on one branch — then puts
              that lease, the checks on the current commit, and the exact merge decision in front of
              you.
            </p>
            <div className="rw-hero__cta">
              <Link href="/docs/getting-started/" className="rw-pill">
                Start the quickstart
                <IconArrowRight className="rw-pill__arrow" />
              </Link>
              <a href="#walkthrough" className="rw-link">
                Walk through a review
              </a>
            </div>
            <p className="rw-hero__note">
              v0.6.0-beta · one Go binary · Apache-2.0
            </p>
          </div>
        </section>

        {/* ── Capture stage ────────────────────────────────────────────── */}
        <section className="rw-stage" aria-label="Product screenshots">
          <div className="rw-stage__frame">
            <div className="rw-chrome">
              <span className="rw-chrome__dots" aria-hidden="true">
                <i /> <i /> <i />
              </span>
              <span className="rw-chrome__url">localhost:8080/acme/checkout-service/pull/41</span>
            </div>

            <div
              className="rw-carousel__track"
              id="capture-track"
              role="group"
              aria-label="Product screenshots"
              tabIndex={0}
            >
              {SLIDES.map((slide) => (
                <figure className="rw-slide" key={slide.tag}>
                  <img
                    src={slide.src}
                    alt={slide.alt}
                    width={1440}
                    height={900}
                    loading={slide.tag === 'Pull request' ? 'eager' : 'lazy'}
                    decoding="async"
                  />
                  <figcaption className="rw-slide__caption">
                    <span className="rw-slide__tag">{slide.tag}</span>
                    <span>{slide.caption}</span>
                    <span>Demo data, seeded locally</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>

          <Rail
            trackId="capture-track"
            trackLabel="screenshot"
            labels={SLIDES.map((slide) => slide.tag)}
          />
        </section>

        {/* ── One binary band ──────────────────────────────────────────── */}
        <section className="rw-band" id="one-binary">
          <div className="rw-shell rw-band__grid">
            <p className="rw-eyebrow rw-eyebrow--ink">Refweir in one binary</p>
            <div className="rw-band__copy">
              <h2 className="rw-h4">Your Git server, not someone else&apos;s.</h2>
              <p className="rw-body">
                One binary serves the API, the Git transport and the review UI. SQLite in WAL mode
                is the only state store, so a backup is a file, not a database migration.
              </p>
              <Link href="/docs/architecture/" className="rw-pill rw-pill--outline rw-pill--sm">
                Read the architecture
                <IconArrowUpRight className="rw-pill__arrow" />
              </Link>
            </div>
            <div className="rw-band__art">
              <div className="rw-receipt" aria-hidden="true">
                <div>
                  <b>refweird</b> v0.6.0-beta · linux/amd64
                </div>
                <div>
                  checksum <span className="rw-receipt__ok">verified</span>
                </div>
                <div>
                  namespace <b>acme</b> created
                </div>
                <div>
                  listening <b>:8080</b> <b>:2222</b>
                </div>
                <div>sqlite wal · data ./data</div>
              </div>
            </div>
          </div>
        </section>

        {/* ── Walkthrough ──────────────────────────────────────────────── */}
        <section className="rw-shell" id="walkthrough">
          <div className="rw-pair" id="features">
            <div className="rw-hero__inner" style={{ justifyItems: 'start', gap: '1.25rem' }}>
              <p className="rw-eyebrow rw-eyebrow--rule">The review</p>
              <h2 className="rw-h2" data-reveal>
                Agent access is a lease, not a login.
              </h2>
            </div>
            <p className="rw-lead rw-pair__lead" data-reveal style={delay(80)}>
              Four questions, answered on one screen. Open each step to see the record a reviewer
              actually reads before merging.
            </p>
          </div>

          <div className="rw-steps">
            {STEPS.map((step, index) => (
              <details className="rw-step" key={step.label} name="rw-review" open={index === 0}>
                <summary>
                  <span>
                    <span className="rw-step__label">{step.label}</span>
                    <span className="rw-h3">{step.title}</span>
                  </span>
                  <span className="rw-step__plus" aria-hidden="true" />
                </summary>
                <div className="rw-step__body">
                  <div className="rw-step__reveal">
                    <div>
                      <div className="rw-step__intro">
                        <p className="rw-body">{step.lead}</p>
                        <Link href={step.link.href} className="rw-link">
                          {step.link.label}
                          <IconArrowRight className="rw-pill__arrow" />
                        </Link>
                      </div>
                      {index === 0 ? <LeaseMock /> : null}
                      {index === 1 ? <DiffMock /> : null}
                      {index === 2 ? <ChecksMock /> : null}
                      {index === 3 ? <MergeMock /> : null}
                    </div>
                  </div>
                </div>
              </details>
            ))}
          </div>
        </section>

        {/* ── Three steps + install ────────────────────────────────────── */}
        <section className="rw-shell rw-trio" id="install">
          <div className="rw-trio__head">
            <div className="rw-hero__inner" style={{ justifyItems: 'start', gap: '1.25rem' }}>
              <p className="rw-eyebrow rw-eyebrow--rule">Install</p>
              <h2 className="rw-h2" data-reveal>
                Get to a first pull request in three steps
              </h2>
            </div>
            <p className="rw-lead" data-reveal style={delay(80)}>
              Refweir runs where your Git already runs. You need Go 1.22 or newer on the build
              host, or the release binary for your platform, and Git on the machine that clones.
            </p>
          </div>

          <div className="rw-trio__grid">
            {TRIO.map((item) => (
              <div className="rw-trio__item" key={item.n} data-reveal>
                <div className="rw-trio__index">{item.n}</div>
                <span
                  className={`rw-tag rw-trio__tag ${
                    item.variant === 'ink' ? 'rw-tag--neutral' : 'rw-tag--accent'
                  }`}
                >
                  {item.tag}
                </span>
                <h3 className="rw-h4">{item.title}</h3>
                <p className="rw-body rw-trio__body">{item.body}</p>
              </div>
            ))}
          </div>

          <div className="rw-install">
            <div className="rw-install__step">
              <span className="rw-install__label">
                <b>Step 1</b> install the release
              </span>
              <CopyCommand command={INSTALL_COMMAND} label="Copy the install command" />
            </div>
            <div className="rw-install__step">
              <span className="rw-install__label">
                <b>Step 2</b> bootstrap the forge
              </span>
              <CopyCommand command={BOOTSTRAP_COMMAND} label="Copy the bootstrap command" />
            </div>
            <p className="rw-install__note rw-install__note--wide">
              Then open <code>http://localhost:8080</code>. The bootstrap output prints an
              administrative token once — store it before the terminal scrolls. Flags, source
              builds and troubleshooting are in{' '}
              <Link href="/docs/getting-started/" className="rw-link">
                getting started
              </Link>
              .
            </p>
          </div>
        </section>

        {/* ── Client grid ──────────────────────────────────────────────── */}
        <section className="rw-shell rw-clients" id="clients">
          <div className="rw-pair" style={{ paddingBottom: 0 }}>
            <div className="rw-hero__inner" style={{ justifyItems: 'start', gap: '1.25rem' }}>
              <p className="rw-eyebrow rw-eyebrow--rule">Clients</p>
              <h2 className="rw-h2" data-reveal>
                Work with the tools you already use
              </h2>
            </div>
            <p className="rw-lead rw-pair__lead" data-reveal>
              Agents reach Refweir two ways: an MCP endpoint for repository operations, and plain
              Git over SSH for the clone and push. Each client below has a tested path.
            </p>
          </div>

          <div className="rw-clients__grid">
            {CLIENTS.map((client, index) => (
              <Link
                key={client.name}
                href={client.href}
                className="rw-client"
                data-reveal
                style={delay(index * 40)}
              >
                <span>
                  {client.name}
                  <small>{client.note}</small>
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* ── Evidence panels ──────────────────────────────────────────── */}
        <section className="rw-shell rw-panels" id="evidence-panels">
          <div className="rw-pair" style={{ paddingBottom: 0 }}>
            <div className="rw-hero__inner" style={{ justifyItems: 'start', gap: '1.25rem' }}>
              <p className="rw-eyebrow rw-eyebrow--rule">The flow</p>
              <h2 className="rw-h2" data-reveal>
                From lease to merge
              </h2>
            </div>
            <p className="rw-lead rw-pair__lead" data-reveal>
              Read left to right, or drag. Each panel is the record a reviewer opens at that stage,
              and each one links to the documentation that specifies it.
            </p>
          </div>

          <div
            className="rw-panels__track"
            id="panel-track"
            role="group"
            aria-label="Review evidence panels"
            tabIndex={0}
          >
            <article className="rw-panel" data-reveal>
              <div className="rw-panel__head">
                <span className="rw-panel__index">{PANELS[0].index}</span>
                <h3 className="rw-panel__title">{PANELS[0].title}</h3>
              </div>
              <div className="rw-panel__body">
                <LeaseMock compact />
                <Link href={PANELS[0].link.href} className="rw-panel__link">
                  {PANELS[0].link.label} →
                </Link>
              </div>
            </article>

            <article className="rw-panel rw-panel--cream" data-reveal>
              <div className="rw-panel__head">
                <span className="rw-panel__index">{PANELS[1].index}</span>
                <h3 className="rw-panel__title">{PANELS[1].title}</h3>
              </div>
              <div className="rw-panel__body">
                <DiffMock />
                <Link href={PANELS[1].link.href} className="rw-panel__link">
                  {PANELS[1].link.label} →
                </Link>
              </div>
            </article>

            <article className="rw-panel rw-panel--lilac" data-reveal>
              <div className="rw-panel__head">
                <span className="rw-panel__index">{PANELS[2].index}</span>
                <h3 className="rw-panel__title">{PANELS[2].title}</h3>
              </div>
              <div className="rw-panel__body">
                <ChecksMock />
                <Link href={PANELS[2].link.href} className="rw-panel__link">
                  {PANELS[2].link.label} →
                </Link>
              </div>
            </article>

            <article className="rw-panel rw-panel--butter" data-reveal>
              <div className="rw-panel__head">
                <span className="rw-panel__index">{PANELS[3].index}</span>
                <h3 className="rw-panel__title">{PANELS[3].title}</h3>
              </div>
              <div className="rw-panel__body">
                <MergeMock />
                <Link href={PANELS[3].link.href} className="rw-panel__link">
                  {PANELS[3].link.label} →
                </Link>
              </div>
            </article>
          </div>

          <div className="rw-panels__bar">
            <p className="rw-eyebrow" style={{ margin: 0 }}>
              Drag or use the arrows
            </p>
            <Rail
              trackId="panel-track"
              trackLabel="evidence panel"
              labels={PANELS.map((panel) => panel.index)}
              dots={false}
            />
          </div>
        </section>

        {/* ── Evidence band ────────────────────────────────────────────── */}
        <section className="rw-shell rw-evidence" id="evidence">
          <div className="rw-hero__inner" style={{ justifyItems: 'start', gap: '1.25rem' }}>
            <p className="rw-eyebrow rw-eyebrow--rule">In the open</p>
            <h2 className="rw-h2" data-reveal style={{ maxWidth: '22ch' }}>
              Claims come with their source
            </h2>
            <p className="rw-lead" data-reveal style={{ maxWidth: '38rem' }}>
              Version numbers, open gates and known limits live in the repository next to the code,
              not only on this page. These are the files a reviewer can read before trusting a
              release.
            </p>
          </div>

          <div className="rw-evidence__grid">
            {EVIDENCE.map((item, index) => (
              <a
                key={item.label}
                href={item.href}
                target="_blank"
                rel="noreferrer"
                className="rw-evidence__item"
                data-reveal
                style={delay(index * 40)}
              >
                <span className="rw-evidence__label">{item.label}</span>
                <span className="rw-evidence__value">{item.value}</span>
                <span className="rw-evidence__note">{item.note}</span>
              </a>
            ))}
          </div>
        </section>

        {/* ── Closing CTA ──────────────────────────────────────────────── */}
        <section className="rw-cta">
          <div className="rw-shell rw-cta__inner">
            <h2 className="rw-cta__title">Keep the merge.</h2>
            <p className="rw-cta__lead">
              Human merge authority, backed by server-side policy. Your agents get a branch; the
              decision stays with you.
            </p>
            <Link href="/docs/getting-started/" className="rw-pill">
              Start the quickstart
              <IconArrowRight className="rw-pill__arrow" />
            </Link>
            <p className="rw-cta__note">
              or{' '}
              <a href="#walkthrough" className="rw-link rw-link--quiet">
                walk through a review
              </a>
            </p>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

/* ── Mock records ─────────────────────────────────────────────────────
   Static HTML that mirrors the forge's own vocabulary. Every value is
   labelled demo data in the surrounding copy. */

function LeaseMock({ compact = false }: { compact?: boolean }) {
  return (
    <div className="rw-mock">
      <div className="rw-mock__bar">
        <span>lease</span>
        <b>agl_7f3c…a91</b>
        <span className="rw-tag rw-tag--pass" style={{ marginLeft: 'auto' }}>
          active
        </span>
      </div>
      <div className="rw-mock__body">
        <dl className="rw-kv">
          <dt>agent</dt>
          <dd>claude-code · session 4c1e</dd>
          <dt>repository</dt>
          <dd>acme/checkout-service</dd>
          <dt>allowed refs</dt>
          <dd>refs/heads/agent/*</dd>
          <dt>denied refs</dt>
          <dd>refs/heads/main · refs/tags/*</dd>
          {compact ? null : (
            <>
              <dt>issued by</dt>
              <dd>r.ravani · admin</dd>
            </>
          )}
        </dl>
        <div className="rw-ttl">
          <div className="rw-ttl__track">
            <span className="rw-ttl__fill" />
          </div>
          <div className="rw-ttl__scale">
            <span>issued 14:02</span>
            <span>expires 15:02</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function DiffMock() {
  return (
    <div className="rw-diff">
      <div className="rw-diff__head">
        internal/review/gate.go · base 4c1e8a2 · head 9f2c1ab · merge-base 4c1e8a2
      </div>
      <div className="rw-diff__line" data-kind="meta">
        <span className="rw-diff__n">41</span>
        <span>{'func (g *Gate) Evaluate(ctx context.Context) Verdict {'}</span>
      </div>
      <div className="rw-diff__line" data-kind="del">
        <span className="rw-diff__n">42</span>
        <span>{'-  if len(g.reasons) == 0 {'}</span>
      </div>
      <div className="rw-diff__line" data-kind="del">
        <span className="rw-diff__n">43</span>
        <span>{'-    return Allow()'}</span>
      </div>
      <div className="rw-diff__line" data-kind="add">
        <span className="rw-diff__n">42</span>
        <span>{'+  if !g.headMatches(ctx) {'}</span>
      </div>
      <div className="rw-diff__line" data-kind="add">
        <span className="rw-diff__n">43</span>
        <span>{'+    return Blocked(ReasonStaleCheck, g.head)'}</span>
      </div>
      <div className="rw-diff__line" data-kind="meta">
        <span className="rw-diff__n">44</span>
        <span>{'  }'}</span>
      </div>
    </div>
  );
}

function ChecksMock() {
  return (
    <ul className="rw-checks">
      <li className="rw-check">
        <span className="rw-check__dot rw-check__dot--pass" aria-hidden="true" />
        <span className="rw-check__name">go test ./...</span>
        <span className="rw-check__sha">9f2c1ab</span>
        <span className="rw-tag rw-tag--pass">
          <IconCheck style={{ width: '0.625rem', height: '0.625rem' }} /> passed
        </span>
      </li>
      <li className="rw-check">
        <span className="rw-check__dot rw-check__dot--pass" aria-hidden="true" />
        <span className="rw-check__name">web build</span>
        <span className="rw-check__sha">9f2c1ab</span>
        <span className="rw-tag rw-tag--pass">passed</span>
      </li>
      <li className="rw-check">
        <span className="rw-check__dot rw-check__dot--wait" aria-hidden="true" />
        <span className="rw-check__name">lint</span>
        <span className="rw-check__sha">3f8a1c0</span>
        <span className="rw-tag rw-tag--wait">stale</span>
      </li>
    </ul>
  );
}

function MergeMock() {
  return (
    <div className="rw-merge">
      <p className="rw-merge__title">
        <IconX style={{ width: '0.875rem', height: '0.875rem', color: 'var(--danger)' }} />
        Merge blocked
      </p>
      <ul className="rw-merge__why">
        <li>1 approving review required — 0 recorded</li>
        <li>lint last passed on 3f8a1c0; head is 9f2c1ab</li>
        <li>ruleset “protect main” requires linear history</li>
      </ul>
      <button type="button" className="rw-merge__button" disabled>
        Merge pull request
      </button>
    </div>
  );
}

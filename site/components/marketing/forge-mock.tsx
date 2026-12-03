/**
 * The forge, drawn in markup.
 *
 * Every panel on the capture stage is real HTML so it reflows at 360px, stays
 * selectable, and can be read by a screen reader. Nothing here calls the
 * network and nothing is a screenshot: the values are fixtures, and the
 * caption under each slide says so. Styled by `.rw-forge*` in landing.css.
 *
 * impeccable-disable undersized-ui-text, cramped-padding, low-contrast, nested-cards: this file draws the product's own application window at roughly two-thirds of life size, so its chrome is metered against that window (10px micro-labels against a 12px body) rather than against a live page. Pushing those labels to the 11px page floor would make the depicted app's chrome taller than its content rows and stop it reading as an app.
 */

const REPO = 'acme/checkout-service';

function Bar({ trail }: { trail?: string }) {
  return (
    <>
      <div className="rw-forge__bar">
        <span className="rw-forge__brand">
          <span className="rw-forge__mark" aria-hidden="true" />
          refweir
          <span className="rw-forge__instance">Live instance</span>
        </span>
        <span className="rw-forge__search">Search or jump to…</span>
        <span className="rw-forge__tools">
          <span className="rw-forge__chip">MCP</span>
          <span className="rw-forge__chip rw-forge__chip--ghost">Tour</span>
          <span className="rw-forge__avatar" aria-hidden="true">
            S
          </span>
        </span>
      </div>

      <div className="rw-forge__crumb">
        <span>
          <b>{REPO.split('/')[0]}</b> / <b>{REPO.split('/')[1]}</b>
        </span>
        <span className="rw-forge__tag">Public</span>
        {trail ? <span className="rw-forge__trail">{trail}</span> : null}
      </div>
    </>
  );
}

function Tabs({ active }: { active: string }) {
  const tabs = [
    ['Code', ''],
    ['Issues', '3'],
    ['Pull requests', '1'],
    ['Commits', ''],
    ['Agent Console', ''],
    ['Settings', ''],
  ];
  return (
    <div className="rw-forge__tabs">
      {tabs.map(([label, count]) => (
        <span key={label} data-active={label === active ? 'yes' : undefined}>
          {label}
          {count ? <span className="rw-forge__count">{count}</span> : null}
        </span>
      ))}
    </div>
  );
}

/* ── 01 Pull request review ─────────────────────────────────────────── */

const FILES = [
  ['internal/review/gate.go', '+18', '−2'],
  ['internal/review/gate_test.go', '+42', '−0'],
  ['web/src/views/PullRequestView.tsx', '+9', '−4'],
];

const DIFF = [
  ['meta', 'func (g *Gate) Decide(head string, checks []Check) Decision {'],
  ['ctx', '    if len(checks) == 0 {'],
  ['del', '        return Decision{State: StatePending}'],
  ['add', '        return Decision{State: StateBlocked, Rule: "no-check-on-head"}'],
  ['ctx', '    }'],
  ['ctx', '    for _, c := range checks {'],
  ['add', '        if c.Commit != head {'],
  ['add', '            return Decision{State: StateBlocked, Rule: "stale-check"}'],
  ['add', '        }'],
  ['ctx', '    }'],
  ['add', '    return Decision{State: StateAllowed}'],
  ['ctx', '}'],
];

export function PullRequestMock() {
  return (
    <div className="rw-forge">
      <Bar />
      <Tabs active="Pull requests" />

      <div className="rw-forge__prhead">
        <p className="rw-forge__title">
          Guard the refund path when the order is already captured
          <span className="rw-forge__num">#41</span>
        </p>
        <p className="rw-forge__meta">
          <span className="rw-forge__state">Open</span>
          <span className="rw-forge__meta-text">
            <b>agent/claude-code</b> wants to merge 3 commits into <b>main</b> from{' '}
            <code>refs/heads/agent/refund-guard</code>
          </span>
        </p>
      </div>

      <div className="rw-forge__cols">
        <div className="rw-forge__main">
          <div className="rw-forge__files">
            <span className="rw-forge__files-head">3 files changed</span>
            {FILES.map(([path, add, del]) => (
              <span className="rw-forge__file" key={path}>
                <span className="rw-forge__file-path">{path}</span>
                <span className="rw-forge__file-stat">
                  <b data-tone="add">{add}</b> <b data-tone="del">{del}</b>
                </span>
              </span>
            ))}
          </div>

          <div className="rw-forge__diff">
            <div className="rw-forge__diff-head">
              <span>internal/review/gate.go</span>
              <span className="rw-forge__refs">
                base <b>4c1e8a2</b> · head <b>9f2c1ab</b>
              </span>
            </div>
            {DIFF.map(([kind, text], index) => (
              <div className="rw-forge__line" data-kind={kind} key={`${kind}-${index}`}>
                <span className="rw-forge__ln" aria-hidden="true">
                  {String(index + 36)}
                </span>
                <span>{text}</span>
              </div>
            ))}
          </div>
        </div>

        <aside className="rw-forge__side">
          <section className="rw-forge__panel">
            <p className="rw-forge__label">Agent access</p>
            <div className="rw-forge__lease">
              <span className="rw-forge__lease-id">AG_7F3C_A91</span>
              <span className="rw-forge__tag rw-forge__tag--live">Active</span>
            </div>
            <dl className="rw-forge__kv">
              <dt>scope</dt>
              <dd>refs/heads/agent/*</dd>
              <dt>expires</dt>
              <dd>15:02 · 43 min left</dd>
            </dl>
            <span className="rw-forge__link">Lease record</span>
          </section>

          <section className="rw-forge__panel">
            <p className="rw-forge__label">
              Checks on this commit <code>9f2c1ab</code>
            </p>
            <ul className="rw-forge__checks">
              <li data-state="pass">
                <span className="rw-forge__dot" aria-hidden="true" />
                go test ./…
                <span className="rw-forge__check-meta">412 pass</span>
              </li>
              <li data-state="pass">
                <span className="rw-forge__dot" aria-hidden="true" />
                web build
                <span className="rw-forge__check-meta">38s</span>
              </li>
              <li data-state="block">
                <span className="rw-forge__dot" aria-hidden="true" />
                ruleset guard
                <span className="rw-forge__check-meta">1 approval</span>
              </li>
            </ul>
          </section>

          <section className="rw-forge__merge" data-state="blocked">
            <p className="rw-forge__merge-title">Merge blocked</p>
            <p className="rw-forge__merge-body">
              <b>Ruleset guard</b> requires one approving review. Checks on 9f2c1ab passed, so only
              the review is outstanding.
            </p>
            <span className="rw-forge__button" aria-hidden="true">
              Merge pull request
            </span>
          </section>
        </aside>
      </div>
    </div>
  );
}

/* ── 02 Agent leases ────────────────────────────────────────────────── */

const LEASES = [
  {
    agent: 'claude-code',
    session: 'session 4c1e',
    scope: 'refs/heads/agent/refund-guard',
    left: '43 min',
    state: 'active',
  },
  {
    agent: 'cursor',
    session: 'session 9ba2',
    scope: 'refs/heads/agent/*',
    left: '2 h 10 min',
    state: 'active',
  },
  {
    agent: 'codex',
    session: 'session 0f31',
    scope: 'refs/heads/agent/tests/*',
    left: '—',
    state: 'expired',
  },
  {
    agent: 'cline',
    session: 'session 77d0',
    scope: 'refs/heads/agent/docs/*',
    left: '—',
    state: 'revoked',
  },
];

/** The ledger keeps every ending, which is what makes revocation auditable. */
const EVENTS = [
  { time: '15:02', what: 'issued', tone: 'pass', detail: 'claude-code · 90 min', ref: 'agent/*' },
  { time: '15:04', what: 'push', tone: 'pass', detail: 'claude-code · 9f2c1ab', ref: 'agent/refund-guard' },
  { time: '14:51', what: 'revoked', tone: 'del', detail: 'cline · by r.ravani', ref: 'agent/docs/*' },
  { time: '13:20', what: 'expired', tone: 'warn', detail: 'codex · unused', ref: 'agent/tests/*' },
];

export function LeasesMock() {
  return (
    <div className="rw-forge">
      <Bar trail="Agent Console" />
      <Tabs active="Agent Console" />

      <div className="rw-forge__page">
        <div className="rw-forge__page-head">
          <p className="rw-forge__title">Agent leases</p>
          <span className="rw-forge__button rw-forge__button--sm" aria-hidden="true">
            Issue lease
          </span>
        </div>
        <p className="rw-forge__page-note">
          One lease per agent, per ref family, with an expiry. Revoking ends the push, not the
          record.
        </p>

        <div className="rw-forge__table" role="table" aria-label="Issued capability leases">
          <div className="rw-forge__tr rw-forge__tr--head" role="row">
            <span role="columnheader">Agent</span>
            <span role="columnheader">Ref scope</span>
            <span role="columnheader" data-hide="sm">
              Expires in
            </span>
            <span role="columnheader">Status</span>
          </div>
          {LEASES.map((lease) => (
            <div className="rw-forge__tr" role="row" key={lease.session}>
              <span role="cell" className="rw-forge__agent">
                <b>{lease.agent}</b>
                <span>{lease.session}</span>
              </span>
              <span role="cell" className="rw-forge__scope">
                {lease.scope}
              </span>
              <span role="cell" data-hide="sm">
                {lease.left}
              </span>
              <span role="cell">
                <span className="rw-forge__tag" data-tone={lease.state}>
                  {lease.state}
                </span>
              </span>
            </div>
          ))}
        </div>

        <section className="rw-forge__panel rw-forge__panel--log">
          <p className="rw-forge__label">
            Lease events <span>— retained after revocation</span>
          </p>
          <ul className="rw-forge__events">
            {EVENTS.map((event) => (
              <li key={`${event.time}-${event.what}`}>
                <time>{event.time}</time>
                <b data-tone={event.tone}>{event.what}</b>
                <span>{event.detail}</span>
                <code>{event.ref}</code>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

/* ── 03 Repository overview ─────────────────────────────────────────── */

const BRANCHES = [
  { name: 'main', note: 'protected', head: '4c1e8a2', by: 'r.ravani', tone: 'muted' },
  {
    name: 'agent/refund-guard',
    note: 'lease AG_7F3C_A91',
    head: '9f2c1ab',
    by: 'claude-code',
    tone: 'live',
  },
  { name: 'agent/tests/flake', note: 'lease expired', head: '3f8a1c0', by: 'codex', tone: 'warn' },
];

export function RepositoryMock() {
  return (
    <div className="rw-forge">
      <Bar />
      <Tabs active="Code" />

      <div className="rw-forge__page">
        <div className="rw-forge__page-head">
          <p className="rw-forge__title">
            {REPO} <span className="rw-forge__tag">Public</span>
          </p>
          <span className="rw-forge__button rw-forge__button--sm" aria-hidden="true">
            Code
          </span>
        </div>
        <p className="rw-forge__page-note">
          Checkout flow for the storefront. Review is required before anything reaches{' '}
          <code>main</code>.
        </p>

        <div className="rw-forge__clone">
          <span className="rw-forge__clone-label">clone</span>
          <code>git clone http://localhost:8080/acme/checkout-service.git</code>
        </div>

        <div className="rw-forge__cols rw-forge__cols--repo">
          <section className="rw-forge__panel">
            <p className="rw-forge__label">Needs review</p>
            <ul className="rw-forge__queue">
              <li>
                <span className="rw-forge__pr">#41 Guard the refund path</span>
                <span className="rw-forge__tag" data-tone="blocked">
                  blocked
                </span>
              </li>
              <li>
                <span className="rw-forge__pr">#40 Retry the webhook delivery</span>
                <span className="rw-forge__tag" data-tone="pass">
                  ready
                </span>
              </li>
            </ul>
          </section>

          <section className="rw-forge__panel">
            <p className="rw-forge__label">Recent commits</p>
            <ul className="rw-forge__commits">
              <li>
                <code>9f2c1ab</code> Reject a stale check on a moved head
                <span>agent/claude-code</span>
              </li>
              <li>
                <code>4c1e8a2</code> Name the rule that blocked the merge
                <span>r.ravani</span>
              </li>
              <li>
                <code>3f8a1c0</code> Record the lease on every push
                <span>agent/cursor</span>
              </li>
            </ul>
          </section>
        </div>

        <section className="rw-forge__panel rw-forge__panel--wide">
          <p className="rw-forge__label">
            Branches <code>3</code> <span>— main plus one per agent branch</span>
          </p>
          <ul className="rw-forge__branches">
            {BRANCHES.map((branch) => (
              <li key={branch.name}>
                <code>{branch.name}</code>
                <span data-tone={branch.tone}>{branch.note}</span>
                <span>{branch.head}</span>
                <span>{branch.by}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rw-forge__panel rw-forge__panel--wide">
          <p className="rw-forge__label">
            Ruleset <code>main</code> <span>— the same rules the merge panel reads</span>
          </p>
          <ul className="rw-forge__checks rw-forge__checks--two">
            <li data-state="pass">
              <span className="rw-forge__dot" aria-hidden="true" />
              checks must pass on the head commit
              <span className="rw-forge__check-meta">satisfied on 9f2c1ab</span>
            </li>
            <li data-state="pass">
              <span className="rw-forge__dot" aria-hidden="true" />
              no force-push to protected refs
              <span className="rw-forge__check-meta">enforced by the server</span>
            </li>
            <li data-state="block">
              <span className="rw-forge__dot" aria-hidden="true" />
              one approving review
              <span className="rw-forge__check-meta">outstanding on #41</span>
            </li>
            <li data-state="pass">
              <span className="rw-forge__dot" aria-hidden="true" />
              every push carries a lease
              <span className="rw-forge__check-meta">AG_7F3C_A91</span>
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}

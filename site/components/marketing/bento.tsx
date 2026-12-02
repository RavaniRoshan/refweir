/**
 * The bento: four cards of unequal size, drawn on the page's one near-black
 * field. Each card answers a question the rest of the page only implies —
 * the reference fills this shape with a testimonial, which Refweir cannot
 * honestly supply, so the large card carries what the server refuses instead.
 */

/** CSS custom properties are not part of React's style type. */
const delay = (ms: number) => ({ '--reveal-delay': `${ms}ms` }) as React.CSSProperties;

const REFUSALS = [
  { ref: 'refs/heads/main', reason: 'outside the lease scope', verdict: 'rejected' },
  { ref: 'refs/heads/agent/docs', reason: 'lease expired 4 min ago', verdict: 'rejected' },
  { ref: 'refs/heads/agent/tests', reason: 'force-push, protected ref', verdict: 'rejected' },
  { ref: 'refs/tags/v2.0.0', reason: 'tag creation outside the scope', verdict: 'rejected' },
];

const EVENTS = [
  { time: '15:02', what: 'issued', detail: 'claude-code · 90 min' },
  { time: '15:04', what: 'push', detail: '9f2c1ab · agent/refund-guard' },
  { time: '14:51', what: 'revoked', detail: 'cline · by r.ravani' },
  { time: '13:20', what: 'expired', detail: 'codex · unused' },
];

export function Bento() {
  return (
    <section className="rw-bento" id="enforcement">
      <div className="rw-shell">
        <div className="rw-bento__grid">
          <article className="rw-bento__card rw-bento__card--tall" data-reveal>
            <p className="rw-bento__kicker">Why it exists</p>
            <p className="rw-bento__statement">
              Agents write. <b>Reviewers decide.</b> Refweir is the server in between, and it keeps
              the receipts.
            </p>
            <p className="rw-bento__body">
              A lease names the refs an agent may push. Everything else is refused before it lands,
              whatever the client believes it is allowed to do.
            </p>
            <a className="rw-bento__pill" href="/docs/explanation/capability-leases/">
              Read the lease model
            </a>
            <p className="rw-bento__foot">v0.6.0-beta · Apache-2.0</p>
          </article>

          <article className="rw-bento__card rw-bento__card--wide" data-reveal style={delay(60)}>
            <p className="rw-bento__kicker">Enforcement</p>
            <h3 className="rw-bento__title">Refused before it lands</h3>
            <p className="rw-bento__body">
              The client can ask for anything. The pre-receive hook answers with the reason, and the
              push never becomes a commit.
            </p>

            <ul className="rw-bento__refusals">
              {REFUSALS.map((row) => (
                <li key={row.ref}>
                  <code>{row.ref}</code>
                  <span>{row.reason}</span>
                  <b>{row.verdict}</b>
                </li>
              ))}
            </ul>

            <a className="rw-bento__link" href="/docs/how-to/git-transport/">
              How the Git transport is guarded
              <span aria-hidden="true">→</span>
            </a>
          </article>

          <article className="rw-bento__card" data-reveal style={delay(120)}>
            <p className="rw-bento__kicker">Checks</p>
            <h3 className="rw-bento__title">A check belongs to a commit</h3>
            <p className="rw-bento__body">
              A green result on an old head is not evidence. When the head moves, Refweir asks for
              the check again rather than reusing it.
            </p>
            <a className="rw-bento__link" href="/docs/explanation/merge-engine/">
              The merge engine
              <span aria-hidden="true">→</span>
            </a>
          </article>

          <article className="rw-bento__card" data-reveal style={delay(180)}>
            <p className="rw-bento__kicker">Audit</p>
            <h3 className="rw-bento__title">Kept after the lease ends</h3>
            <ul className="rw-bento__events">
              {EVENTS.map((event) => (
                <li key={`${event.time}-${event.what}`}>
                  <time>{event.time}</time>
                  <b>{event.what}</b>
                  <span>{event.detail}</span>
                </li>
              ))}
            </ul>
            <a className="rw-bento__link" href="/docs/architecture/">
              Architecture
              <span aria-hidden="true">→</span>
            </a>
          </article>
        </div>

        <p className="rw-bento__note">
          Fixture repository <code>acme/checkout-service</code>. Values invented; behaviour matches
          the documented hook and ruleset.
        </p>
      </div>
    </section>
  );
}

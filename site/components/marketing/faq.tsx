import Link from 'next/link';
import { IconArrowRight } from '@/components/icons';

const GitHubUrl = 'https://github.com/RavaniRoshan/refweir';

/**
 * Questions a reader asks after the walkthrough, answered from the same
 * records the rest of the page cites. Native `<details>` with a shared `name`
 * makes it an exclusive accordion without JavaScript; browsers that ignore
 * `name` simply leave several rows open, which is still readable.
 */
const FAQ = [
  {
    question: 'Does an agent sign in with a personal token?',
    answer:
      'No. An agent asks for a capability lease and receives one scoped to a ref prefix such as refs/heads/agent/*, with an expiry and a named issuer. The lease is the credential, and it is recorded in the audit log when it is issued, used and revoked.',
    link: { label: 'How capability leases work', href: '/docs/explanation/capability-leases/' },
  },
  {
    question: 'What happens when an agent writes outside its lease?',
    answer:
      'The server rejects the push. The pre-receive check runs against the lease before the ref moves, so a write outside the prefix fails at the transport, not in review. Nothing is committed and no reviewer is paged.',
    link: { label: 'Ref scope and isolation', href: '/docs/explanation/capability-leases/' },
  },
  {
    question: 'Which coding agents can connect?',
    answer:
      'Any client that speaks Git and MCP. The docs carry a setup tutorial for Claude Code, Cursor, Cline and Codex, plus a minimal read-only MCP setup you can try before granting write scope.',
    link: { label: 'MCP setup', href: '/docs/how-to/mcp-setup/' },
  },
  {
    question: 'Do I run this, or do you host it?',
    answer:
      'You run it. Refweir is Apache-2.0 and self-hosted: one pure-Go binary serves the API, Git transport, MCP and the review UI on :8080, with SSH on :2222. SQLite in WAL mode is the only state store, so a backup is a file.',
    link: { label: 'Read the architecture', href: '/docs/architecture/' },
  },
  {
    question: 'What blocks a merge, and who decides?',
    answer:
      'Rulesets do, and the server decides. Checks are bound to a commit, so a new push invalidates the earlier result rather than inheriting it. A blocked merge names the rule that blocked it; the merge button stays unavailable until the current head passes.',
    link: { label: 'Rulesets and effective checks', href: '/docs/how-to/rulesets/' },
  },
  {
    question: 'Is SSO available yet?',
    answer:
      'Not in this release. The SSO endpoint returns 501 Not Implemented and the admin setting is not wired. SCIM user provisioning exists and is frozen as experimental. Both are documented as such rather than shown as switches you can flip.',
    link: { label: 'Release status', href: '/docs/development/status/' },
  },
];

export function Faq() {
  return (
    <section className="rw-shell rw-faq" id="questions" aria-labelledby="faq-title">
      <div className="rw-faq__head">
        <p className="rw-eyebrow rw-eyebrow--rule" id="faq-index">
          Questions
        </p>
        <h2 className="rw-h2" id="faq-title" data-reveal>
          The answers a reviewer asks for
        </h2>
        <p className="rw-lead rw-faq__lead" data-reveal>
          Six things that decide whether a team can let an agent write to its repository. Each one
          links to the page that specifies it.
        </p>
      </div>

      <div className="rw-faq__grid">
        <div className="rw-faq__list">
          {FAQ.map((item, index) => (
            <details className="rw-faq__item" key={item.question} name="rw-faq" open={index === 0}>
              <summary>
                <span className="rw-faq__num" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="rw-faq__q">{item.question}</span>
                <span className="rw-faq__toggle" aria-hidden="true" />
              </summary>
              <div className="rw-faq__body">
                <div className="rw-faq__reveal">
                  <div className="rw-faq__inner">
                    <p className="rw-faq__a">{item.answer}</p>
                    <Link href={item.link.href} className="rw-faq__link">
                      {item.link.label}
                      <IconArrowRight className="rw-pill__arrow" />
                    </Link>
                  </div>
                </div>
              </div>
            </details>
          ))}
        </div>

        <aside className="rw-faq__card">
          <p className="rw-faq__card-label">In this release</p>
          <p className="rw-faq__card-figure">v0.6.0-beta</p>
          <p className="rw-faq__card-note">
            One binary. Apache-2.0. Self-hosted on your own infrastructure.
          </p>
          <Link href="/docs/getting-started/" className="rw-pill rw-faq__card-pill">
            Start the quickstart
            <IconArrowRight className="rw-pill__arrow" />
          </Link>
          <a
            href={`${GitHubUrl}/issues`}
            target="_blank"
            rel="noreferrer"
            className="rw-pill rw-pill--outline rw-faq__card-pill"
          >
            Ask in the repository
          </a>
        </aside>
      </div>
    </section>
  );
}

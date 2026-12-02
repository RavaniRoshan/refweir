'use client';

import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { IconCheck, IconX } from '@/components/icons';

type Tone = 'pass' | 'blocked';

interface Row {
  key: string;
  value: string;
}

interface Step {
  index: string;
  title: string;
  tone: Tone;
  status: string;
  lead: string;
  context: string;
  rows: Row[];
  log?: string[];
  note: string;
}

const STEPS: Step[] = [
  {
    index: '01',
    title: 'Lease scope',
    tone: 'pass',
    status: 'Issued',
    lead: 'The agent asked for one ref family and a deadline. The lease records both, and nothing else.',
    context: 'acme/checkout-service · agent claude-code',
    rows: [
      { key: 'lease', value: 'agl_7f3c…a91' },
      { key: 'repository', value: 'acme/checkout-service' },
      { key: 'allowed refs', value: 'refs/heads/agent/*' },
      { key: 'denied refs', value: 'refs/heads/main, refs/tags/*' },
      { key: 'expires', value: 'in 47 minutes (60 minute TTL)' },
    ],
    note: 'Verified end to end: the lifecycle smoke allows a push to refs/heads/agent/smoke-feature and rejects an over-reach to main with GH007.',
  },
  {
    index: '02',
    title: 'Proposed change',
    tone: 'pass',
    status: 'Open',
    lead: 'Two files, one intent. The diff is computed from the merge base, so review sees only what the agent changed.',
    context: 'PR #142 · Fix rounding in total_cents for coupon stacking',
    rows: [
      { key: 'base', value: 'main · 4d81e07' },
      { key: 'head', value: 'agent/fix-total-rounding · 9f2c1ab' },
      { key: 'files', value: '2 changed · +18 −6' },
    ],
    log: [
      'order.go:142  - const total = Math.round(subtotal + shipping)',
      'order.go:142  + const total = roundHalfUp(subtotal + shipping, currency)',
      'order_test.go +3  it("rounds half-up per currency")',
    ],
    note: 'The three-dot comparison is explicit: base, head, and the merge base are all named, so a moved head is visible rather than silent.',
  },
  {
    index: '03',
    title: 'Checks on this commit',
    tone: 'pass',
    status: 'Passing',
    lead: 'Checks are attached to a commit, not to a branch name. These ran against 9f2c1ab.',
    context: 'commit 9f2c1ab · 3 checks recorded',
    rows: [
      { key: 'unit tests', value: '9f2c1ab · pass · 2m 14s' },
      { key: 'secret scan', value: '9f2c1ab · pass · 3s' },
      { key: 'lease boundary', value: '9f2c1ab · pass · 1s' },
    ],
    note: 'Fixture note: binding a check to a commit is the design under test. Automatic invalidation when a new head arrives is specified, not yet verified — so this page does not claim it.',
  },
  {
    index: '04',
    title: 'Merge decision',
    tone: 'blocked',
    status: 'Blocked',
    lead: 'A blocked merge is shown with the same weight as a passing one: what stopped it, and what clears it.',
    context: 'merge into main · required review',
    rows: [
      { key: 'result', value: 'Blocked: required review missing on 9f2c1ab' },
      { key: 'reason', value: 'head moved 7a1e9b2 → 9f2c1ab after approval' },
      { key: 'clears', value: 'one approval on 9f2c1ab, or a passing required check' },
    ],
    note: 'The prior approval is not silently transferred to the new head. A conflict, a stale check, and a missing check are three different reasons, and each is named.',
  },
];

export function Walkthrough() {
  const [active, setActive] = useState(0);
  const [ready, setReady] = useState(false);
  const reduceMotion = useReducedMotion();
  const tabsRef = useRef<Array<HTMLButtonElement | null>>([]);
  const baseId = useId();

  useEffect(() => setReady(true), []);

  const focusTab = (index: number) => {
    const next = (index + STEPS.length) % STEPS.length;
    setActive(next);
    tabsRef.current[next]?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowRight':
        event.preventDefault();
        focusTab(active + 1);
        break;
      case 'ArrowUp':
      case 'ArrowLeft':
        event.preventDefault();
        focusTab(active - 1);
        break;
      case 'Home':
        event.preventDefault();
        focusTab(0);
        break;
      case 'End':
        event.preventDefault();
        focusTab(STEPS.length - 1);
        break;
      default:
        break;
    }
  };

  return (
    <div className="rw-wt" data-ready={ready ? 'true' : 'false'}>
      <div className="rw-wt__rail">
        <p className="rw-wt__fixture">
          Example repository · not live data
        </p>
        <div
          role="tablist"
          aria-label="Review walkthrough"
          aria-orientation="vertical"
          className="rw-wt__tabs"
          onKeyDown={onKeyDown}
        >
          {STEPS.map((step, index) => {
            const selected = index === active;
            return (
              <button
                key={step.index}
                ref={(node) => {
                  tabsRef.current[index] = node;
                }}
                type="button"
                role="tab"
                id={`${baseId}-tab-${index}`}
                aria-selected={selected}
                aria-controls={`${baseId}-panel-${index}`}
                tabIndex={selected ? 0 : -1}
                className="rw-wt__tab"
                data-selected={selected ? 'true' : 'false'}
                onClick={() => setActive(index)}
              >
                {selected && (
                  <motion.span
                    layoutId={reduceMotion ? undefined : 'rw-wt-marker'}
                    className="rw-wt__marker"
                    aria-hidden="true"
                  />
                )}
                <span className="rw-wt__index">{step.index}</span>
                <span className="rw-wt__title">{step.title}</span>
                <span className="rw-wt__status" data-tone={step.tone}>
                  {step.tone === 'pass' ? (
                    <IconCheck className="rw-wt__status-icon" />
                  ) : (
                    <IconX className="rw-wt__status-icon" />
                  )}
                  {step.status}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="rw-wt__panels">
        {STEPS.map((step, index) => (
          <section
            key={step.index}
            id={`${baseId}-panel-${index}`}
            role="tabpanel"
            aria-labelledby={`${baseId}-tab-${index}`}
            className="rw-wt__panel"
            data-active={index === active ? 'true' : 'false'}
            tabIndex={0}
          >
            <header className="rw-wt__panel-head">
              <span className="rw-wt__context">{step.context}</span>
              <span className="rw-wt__chip" data-tone={step.tone}>
                {step.status}
              </span>
            </header>
            <p className="rw-wt__lead">{step.lead}</p>
            <dl className="rw-wt__rows">
              {step.rows.map((row) => (
                <div key={row.key} className="rw-wt__row">
                  <dt>{row.key}</dt>
                  <dd>{row.value}</dd>
                </div>
              ))}
            </dl>
            {step.log && (
              <pre className="rw-wt__log">
                <code>{step.log.join('\n')}</code>
              </pre>
            )}
            <p className="rw-wt__note">{step.note}</p>
          </section>
        ))}
      </div>
    </div>
  );
}

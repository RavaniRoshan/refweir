'use client';

import { useEffect, useRef, useState } from 'react';
import { IconCheck, IconX } from '@/components/icons';

/* ── Demo records ──────────────────────────────────────────────────────
   Four small model records of what a reviewer reads. Every value is
   invented and labelled demo data by the surrounding copy, so nothing here
   is a claim about a running instance. The interactions exist to show the
   shape of the reasoning — which ref a lease allows, which commit a check
   ran on, why a merge is withheld — not to imitate a live API.

   All four render their default state on the server, so the panels keep
   their content with JavaScript disabled.

   impeccable-disable undersized-ui-text: these four records draw a reviewer's own pane at reduced scale, so their chrome is metered against the pane (10px labels on a 12px body) rather than against a live page. */

/* ── 01 Lease ─────────────────────────────────────────────────────────── */

const REFS = [
  { ref: 'refs/heads/agent/*', allowed: true },
  { ref: 'refs/heads/main', allowed: false },
  { ref: 'refs/tags/*', allowed: false },
];

export function LeaseMock({ compact = false }: { compact?: boolean }) {
  const [probe, setProbe] = useState<string | null>(null);
  const [left, setLeft] = useState(43 * 60 + 12);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setLeft((value) => (value <= 1 ? 0 : value - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const minutes = Math.floor(left / 60);
  const seconds = left % 60;
  const percent = Math.max(0, Math.min(100, (left / (60 * 60)) * 100));
  const probed = REFS.find((ref) => ref.ref === probe);

  return (
    <div className="rw-mock">
      <div className="rw-mock__bar">
        <span>lease</span>
        <b>agl_7f3c…a91</b>
        <span className="rw-tag rw-tag--pass rw-mock__bar-tag">active</span>
      </div>
      <div className="rw-mock__body">
        <dl className="rw-kv">
          <dt>agent</dt>
          <dd>claude-code · session 4c1e</dd>
          <dt>repository</dt>
          <dd>acme/checkout-service</dd>
          {compact ? null : (
            <>
              <dt>issued by</dt>
              <dd>r.ravani · admin</dd>
            </>
          )}
        </dl>

        <div className="rw-refs" role="group" aria-label="Refs this lease covers">
          {REFS.map((item) => (
            <button
              key={item.ref}
              type="button"
              className="rw-ref"
              data-allow={item.allowed ? 'yes' : 'no'}
              aria-pressed={probe === item.ref}
              onClick={() => setProbe((current) => (current === item.ref ? null : item.ref))}
            >
              <span className="rw-ref__glyph" aria-hidden="true">
                {item.allowed ? '✓' : '×'}
              </span>
              <code>{item.ref}</code>
            </button>
          ))}
        </div>

        <p className="rw-probe" data-open={probed ? 'yes' : 'no'} aria-live="polite">
          {probed ? (
            probed.allowed ? (
              <>
                <b>allowed</b> — a push to <code>{probed.ref}</code> is inside this lease.
              </>
            ) : (
              <>
                <b>rejected</b> — <code>{probed.ref}</code> is outside this lease, so the push
                fails at the server, not in review.
              </>
            )
          ) : (
            <span className="rw-probe__hint">Select a ref to see whether this lease covers it.</span>
          )}
        </p>

        <div className="rw-ttl">
          <div className="rw-ttl__track" aria-hidden="true">
            <span className="rw-ttl__fill" style={{ width: `${percent}%` }} />
          </div>
          <div className="rw-ttl__scale">
            <span>issued 14:02</span>
            <span className="rw-ttl__left">
              {minutes}:{String(seconds).padStart(2, '0')} left
            </span>
            <span>expires 15:02</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── 02 Diff ─────────────────────────────────────────────────────────── */

type Line = {
  n: number | null;
  kind: 'meta' | 'add' | 'del' | 'skip';
  text: string;
  pair?: string;
  ws?: boolean;
};

const LINES: Line[] = [
  { n: 41, kind: 'meta', text: 'func (g *Gate) Evaluate(ctx context.Context) Verdict {' },
  { n: 42, kind: 'del', text: '-  if len(g.reasons) == 0 {', pair: 'a' },
  { n: 43, kind: 'del', text: '-    return Allow()', pair: 'a' },
  { n: 42, kind: 'add', text: '+  if !g.headMatches(ctx) {', pair: 'a' },
  { n: 43, kind: 'add', text: '+    return Blocked(ReasonStaleCheck, g.head)', pair: 'a' },
  { n: 44, kind: 'meta', text: '  }' },
  { n: 45, kind: 'del', text: '-  }', pair: 'w', ws: true },
  { n: 45, kind: 'add', text: '+    }', pair: 'w', ws: true },
];

export function DiffMock() {
  const [ignoreWs, setIgnoreWs] = useState(false);

  const added = LINES.filter((line) => line.kind === 'add' && !(ignoreWs && line.ws)).length;
  const removed = LINES.filter((line) => line.kind === 'del' && !(ignoreWs && line.ws)).length;

  return (
    <div className="rw-diff">
      <div className="rw-diff__head">
        <span className="rw-diff__path">internal/review/gate.go</span>
        <span className="rw-diff__refs">
          base <b>4c1e8a2</b> · head <b>9f2c1ab</b> · merge-base <b>4c1e8a2</b>
        </span>
      </div>

      <div className="rw-diff__body">
        {LINES.map((line, index) => {
          const skip = ignoreWs && line.ws;
          return (
            <div
              key={`${line.kind}-${index}`}
              className="rw-diff__line"
              data-kind={skip ? 'skip' : line.kind}
              data-pair={line.pair}
            >
              <span className="rw-diff__n">{line.n}</span>
              <span>{skip ? ` ${line.text.slice(1)}` : line.text}</span>
            </div>
          );
        })}
      </div>

      <div className="rw-diff__foot">
        <span className="rw-diff__count">
          <span data-tone="add">+{added}</span> <span data-tone="del">−{removed}</span>
        </span>
        <button
          type="button"
          className="rw-switch"
          role="switch"
          aria-checked={ignoreWs}
          onClick={() => setIgnoreWs((value) => !value)}
        >
          <span className="rw-switch__track" aria-hidden="true">
            <span className="rw-switch__knob" />
          </span>
          Ignore whitespace
        </button>
      </div>

      <p className="rw-diff__note" data-open={ignoreWs ? 'yes' : 'no'}>
        {ignoreWs
          ? '2 lines hidden — they differ only in indentation.'
          : '2 of these lines differ only in indentation.'}
      </p>
    </div>
  );
}

/* ── 03 Checks ───────────────────────────────────────────────────────── */

const CHECKS = [
  {
    name: 'go test ./...',
    sha: '9f2c1ab',
    state: 'pass',
    detail: 'Passed on the current head. 412 tests, 0 failures, 1m12s.',
  },
  {
    name: 'web build',
    sha: '9f2c1ab',
    state: 'pass',
    detail: 'Passed on the current head. Typecheck and static export completed in 38s.',
  },
  {
    name: 'lint',
    sha: '3f8a1c0',
    state: 'stale',
    detail: 'Last passed on 3f8a1c0. The head is 9f2c1ab, so this result cannot authorise a merge.',
  },
];

export function ChecksMock() {
  const [selected, setSelected] = useState(2);
  const rows = useRef<(HTMLButtonElement | null)[]>([]);

  const move = (delta: number) => {
    const next = (selected + delta + CHECKS.length) % CHECKS.length;
    setSelected(next);
    rows.current[next]?.focus();
  };

  const check = CHECKS[selected];

  return (
    <div className="rw-checks__wrap">
      <div className="rw-checks" role="radiogroup" aria-label="Checks recorded for this pull request">
        {CHECKS.map((item, index) => (
          <button
            key={item.name}
            ref={(node) => {
              rows.current[index] = node;
            }}
            type="button"
            role="radio"
            aria-checked={selected === index}
            tabIndex={selected === index ? 0 : -1}
            className="rw-check"
            data-selected={selected === index ? 'yes' : 'no'}
            onClick={() => setSelected(index)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
                event.preventDefault();
                move(1);
              } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
                event.preventDefault();
                move(-1);
              }
            }}
          >
            <span className={`rw-check__dot rw-check__dot--${item.state === 'stale' ? 'wait' : 'pass'}`} />
            <span className="rw-check__name">{item.name}</span>
            <span className="rw-check__sha">{item.sha}</span>
            <span className={`rw-tag rw-tag--${item.state === 'stale' ? 'wait' : 'pass'}`}>
              {item.state === 'stale' ? 'stale' : 'passed'}
            </span>
          </button>
        ))}
      </div>
      <p className="rw-checks__detail" aria-live="polite">
        <IconCheck className="rw-checks__icon" data-tone={check.state} />
        {check.detail}
      </p>
    </div>
  );
}

/* ── 04 Merge decision ───────────────────────────────────────────────── */

type Gate = { id: string; label: string; action: string; done: string };

const GATES: Gate[] = [
  { id: 'approval', label: '1 approving review required — 0 recorded', action: 'Record approval', done: '1 approval recorded on 9f2c1ab' },
  { id: 'stale', label: 'lint last passed on 3f8a1c0; head is 9f2c1ab', action: 'Re-run on 9f2c1ab', done: 'lint passed on 9f2c1ab' },
  { id: 'linear', label: 'ruleset “protect main” requires linear history', action: 'Rebase onto main', done: 'linear history — no merge commits' },
];

export function MergeMock() {
  const [resolved, setResolved] = useState<string[]>([]);
  const [announced, setAnnounced] = useState('');
  const clear = resolved.length === GATES.length;

  const resolve = (gate: Gate) => {
    setResolved((current) => {
      if (current.includes(gate.id)) return current;
      const next = [...current, gate.id];
      setAnnounced(next.length === GATES.length ? 'All gates pass on 9f2c1ab.' : `${gate.done}.`);
      return next;
    });
  };

  return (
    <div className="rw-merge" data-clear={clear ? 'yes' : 'no'}>
      <p className="rw-merge__title">
        {clear ? (
          <IconCheck style={{ width: '0.875rem', height: '0.875rem', color: 'var(--success)' }} />
        ) : (
          <IconX style={{ width: '0.875rem', height: '0.875rem', color: 'var(--danger)' }} />
        )}
        {clear ? 'Merge allowed' : 'Merge blocked'}
      </p>

      <ul className="rw-merge__why">
        {GATES.map((gate) => {
          const done = resolved.includes(gate.id);
          return (
            <li key={gate.id} data-done={done ? 'yes' : 'no'}>
              <span>{done ? gate.done : gate.label}</span>
              {done ? (
                <span className="rw-merge__done" aria-hidden="true">
                  ✓
                </span>
              ) : (
                <button type="button" className="rw-merge__fix" onClick={() => resolve(gate)}>
                  {gate.action}
                </button>
              )}
            </li>
          );
        })}
      </ul>

      <button type="button" className="rw-merge__button" disabled={!clear} onClick={() => setAnnounced('Demo record — nothing was merged.')}>
        {clear ? 'Merge pull request' : 'Merge pull request'}
      </button>

      <p className="rw-merge__status" aria-live="polite">
        {announced || (clear ? 'Server-side policy allows the merge.' : 'Each gate reports its own reason.')}
      </p>
    </div>
  );
}

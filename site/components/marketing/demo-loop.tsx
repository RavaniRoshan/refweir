'use client';

/**
 * The loop, played back.
 *
 * Five beats of one agent session on the fixture repository: a lease is
 * issued, the agent pushes to its own branch, the checks land on that head, a
 * push it is not entitled to make is refused, and the reviewer merges. The
 * window is the same forge the capture stage draws — plain HTML, same tokens —
 * so this reads as the product advancing rather than as five screenshots.
 *
 * Every value is invented and the same fixtures the rest of the page uses:
 * `acme/checkout-service`, PR #41, `agent/refund-guard`, `AG_7F3C_A91`,
 * `4c1e8a2` → `9f2c1ab`. Nothing here calls the network.
 *
 * The loop is not decorative: it pauses when it is off screen or the tab is
 * hidden, the reader can stop it and step through the beats by hand, and a
 * reader who has asked for reduced motion gets the last frame and the full
 * sequence without anything moving on its own.
 *
 * impeccable-disable undersized-ui-text: the beats draw the forge's own window at two-thirds of life size, so each beat's chrome is metered against that window (10px labels on a 12px body) and not against a live page.
 */

import { MotionConfig, motion, useInView, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

/** Long enough to read a transcript line, short enough to loop before the eye leaves. */
const BEAT_MS = 4200;

const EASE: [number, number, number, number] = [0.2, 0, 0, 1];

type Tone = 'cmd' | 'out' | 'ok' | 'err' | 'dim';

/** One line of a terminal transcript, revealed in sequence when its beat starts. */
function Line({
  i,
  active,
  tone,
  children,
}: {
  i: number;
  active: boolean;
  tone?: Tone;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      className="rw-demo__line"
      data-tone={tone}
      key={active ? 'shown' : 'hidden'}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: active ? 0.12 + i * 0.06 : 0, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

function Term({
  active,
  lines,
}: {
  active: boolean;
  lines: Array<{ text: string; tone?: Tone }>;
}) {
  return (
    <div className="rw-demo__term">
      {lines.map((line, i) => (
        <Line i={i} active={active} tone={line.tone} key={line.text}>
          {line.text}
        </Line>
      ))}
    </div>
  );
}

/* ── 01 The lease ───────────────────────────────────────────────────── */

function LeaseScreen({ active }: { active: boolean }) {
  const rows: Array<[string, string]> = [
    ['agent', 'claude-code · session 4c1e'],
    ['scope', 'refs/heads/agent/refund-guard'],
    ['expires', '15:02 · 90 minutes'],
    ['issued by', 'r.ravani'],
  ];

  return (
    <div className="rw-demo__screen">
      <div className="rw-demo__screen-head">
        <p className="rw-demo__screen-title">Capability lease</p>
        <span className="rw-demo__chip" data-tone="live">
          active
        </span>
      </div>

      <div className="rw-demo__lease">
        <Line i={0} active={active}>
          <code className="rw-demo__lease-id">AG_7F3C_A91</code>
        </Line>
        <Line i={1} active={active} tone="dim">
          one ref family, one expiry
        </Line>
      </div>

      <div className="rw-demo__split">
        <dl className="rw-demo__kv">
          {rows.map(([key, value], i) => (
            <Line i={i + 2} active={active} key={key}>
              <dt>{key}</dt>
              <dd>{value}</dd>
            </Line>
          ))}
        </dl>

        <div className="rw-demo__scope">
          <Line i={6} active={active} tone="dim">
            <span className="rw-demo__scope-head">allows</span>
          </Line>
          <Line i={7} active={active}>
            <span className="rw-demo__scope-row" data-state="pass">
              <span className="rw-forge__dot" aria-hidden="true" />
              <code>refs/heads/agent/refund-guard</code>
            </span>
          </Line>
          <Line i={8} active={active} tone="dim">
            <span className="rw-demo__scope-head">refused at the hook</span>
          </Line>
          {[
            'refs/heads/main',
            'refs/heads/agent/docs',
            'refs/tags/v2.0.0',
          ].map((ref, i) => (
            <Line i={9 + i} active={active} key={ref}>
              <span className="rw-demo__scope-row" data-state="block">
                <span className="rw-forge__dot" aria-hidden="true" />
                <code>{ref}</code>
              </span>
            </Line>
          ))}
        </div>
      </div>

      <Line i={13} active={active} tone="ok">
        Clone URL handed to the agent. No token with the run of the repository.
      </Line>
    </div>
  );
}

/* ── 02 The push ────────────────────────────────────────────────────── */

function PushScreen({ active }: { active: boolean }) {
  return (
    <div className="rw-demo__screen">
      <div className="rw-demo__screen-head">
        <p className="rw-demo__screen-title">git push</p>
        <span className="rw-demo__chip" data-tone="live">
          accepted
        </span>
      </div>
      <Term
        active={active}
        lines={[
          { text: '$ git push origin agent/refund-guard', tone: 'cmd' },
          { text: 'remote: lease AG_7F3C_A91 · 88 min left · agent/refund-guard', tone: 'dim' },
          { text: 'To http://localhost:8080/acme/checkout-service.git', tone: 'out' },
          { text: '   4c1e8a2..9f2c1ab  agent/refund-guard -> agent/refund-guard', tone: 'ok' },
          { text: '3 commits · every one recorded against the lease', tone: 'dim' },
        ]}
      />
    </div>
  );
}

/* ── 03 The checks ──────────────────────────────────────────────────── */

function ChecksScreen({ active }: { active: boolean }) {
  const checks: Array<[string, string, string]> = [
    ['pass', 'go test ./…', '412 pass'],
    ['pass', 'web build', '38 s'],
    ['block', 'ruleset guard', 'needs 1 approval'],
  ];

  return (
    <div className="rw-demo__screen">
      <div className="rw-demo__screen-head">
        <p className="rw-demo__screen-title">
          Checks on <code>9f2c1ab</code>
        </p>
        <span className="rw-demo__chip" data-tone="live">
          bound to head
        </span>
      </div>

      <div className="rw-demo__checks">
        {checks.map(([state, label, meta], i) => (
          <Line i={i} active={active} key={label}>
            <span className="rw-demo__row" data-state={state}>
              <span className="rw-forge__dot" aria-hidden="true" />
              {label}
              <span className="rw-forge__check-meta">{meta}</span>
            </span>
          </Line>
        ))}
      </div>

      <Line i={3} active={active} tone="dim">
        A result on an older head is not evidence — move the head and this reruns.
      </Line>
    </div>
  );
}

/* ── 04 The refusal ─────────────────────────────────────────────────── */

function RefusedScreen({ active }: { active: boolean }) {
  return (
    <div className="rw-demo__screen">
      <div className="rw-demo__screen-head">
        <p className="rw-demo__screen-title">git push origin main</p>
        <span className="rw-demo__chip" data-tone="stop">
          refused
        </span>
      </div>
      <Term
        active={active}
        lines={[
          { text: '$ git push origin main', tone: 'cmd' },
          { text: 'remote: pre-receive: refs/heads/main is outside lease AG_7F3C_A91', tone: 'err' },
          { text: 'remote: the lease covers refs/heads/agent/refund-guard', tone: 'err' },
          { text: '! [remote rejected] main -> main (pre-receive hook declined)', tone: 'err' },
          { text: 'error: failed to push some refs', tone: 'out' },
          { text: 'exit 1 · no commit was created on main', tone: 'dim' },
        ]}
      />
    </div>
  );
}

/* ── 05 The merge ───────────────────────────────────────────────────── */

function MergeScreen({ active }: { active: boolean }) {
  return (
    <div className="rw-demo__screen">
      <div className="rw-demo__screen-head">
        <p className="rw-demo__screen-title">
          #41 Guard the refund path <code>9f2c1ab</code>
        </p>
        <span className="rw-demo__chip" data-tone="done">
          merged
        </span>
      </div>

      <div className="rw-demo__gate">
        {[
          ['pass', 'lease covers the ref that was merged', 'AG_7F3C_A91'],
          ['pass', 'checks on the head commit', '9f2c1ab'],
          ['pass', 'one approving review', 'r.ravani'],
        ].map(([state, label, meta], i) => (
          <Line i={i} active={active} key={label}>
            <span className="rw-demo__gate-row" data-state={state}>
              <span className="rw-forge__dot" aria-hidden="true" />
              {label}
              <span className="rw-forge__check-meta">{meta}</span>
            </span>
          </Line>
        ))}
      </div>

      <Line i={3} active={active} tone="ok">
        main is now 9f2c1ab · merge recorded with the lease it came from
      </Line>
    </div>
  );
}

/* ── The band ───────────────────────────────────────────────────────── */

const BEATS: Array<{
  label: string;
  title: string;
  body: string;
  Screen: (props: { active: boolean }) => React.JSX.Element;
}> = [
  {
    label: 'Lease',
    title: 'Hand over a branch',
    body: 'The agent gets a ref scope and an expiry — not a token with the run of the repository. The lease is what every later push is measured against.',
    Screen: LeaseScreen,
  },
  {
    label: 'Push',
    title: 'It commits on its own branch',
    body: 'Three commits land on agent/refund-guard. The ref is inside the lease, so the push is accepted and the lease is recorded with it.',
    Screen: PushScreen,
  },
  {
    label: 'Checks',
    title: 'Results land on the head',
    body: 'The run is bound to 9f2c1ab. If the agent pushes again, the old result stops counting and the gate asks for the check a second time.',
    Screen: ChecksScreen,
  },
  {
    label: 'Refused',
    title: 'The wrong ref stops at the hook',
    body: 'The client can ask for anything. A push to main is declined by the pre-receive hook, with the reason, before it becomes a commit.',
    Screen: RefusedScreen,
  },
  {
    label: 'Merge',
    title: 'You answer in one screen',
    body: 'Lease, diff and checks sit beside the change, and the gate names the rule it decided on. Every claim on that screen links to a record.',
    Screen: MergeScreen,
  },
];

export function DemoLoop() {
  const ref = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion() ?? false;
  /* `useReducedMotion` resolves during the first client render, so branching
     markup on it directly makes the server and client trees disagree and
     breaks hydration. Wait for the mount, then switch. */
  const [mounted, setMounted] = useState(false);
  const still = mounted && prefersReduced;
  const inView = useInView(ref, { amount: 0.35 });
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (still) return;
    if (!playing || !inView) return;
    const id = window.setTimeout(() => setIndex((i) => (i + 1) % BEATS.length), BEAT_MS);
    return () => window.clearTimeout(id);
  }, [index, playing, inView, still]);

  /* A reader who asks for less motion does not get a frozen first frame: the
     band becomes a still, five-part walkthrough instead — every screen drawn,
     nothing on a timer. That is the same information the loop carries, so the
     loop is never the only way to read it. */
  const shown = still ? 0 : index;
  const running = !still && playing && inView;
  const final = shown === BEATS.length - 1;

  return (
    <MotionConfig reducedMotion="user">
      <section
        className="rw-demo"
        id="loop"
        aria-labelledby="rw-demo-title"
        data-mode={still ? 'still' : 'loop'}
      >
        <div className="rw-shell" ref={ref}>
          <header className="rw-demo__head">
            <h2 className="rw-demo__title" id="rw-demo-title">
              Normally you take the diff on trust.
              <br />
              <em>Here, every claim has a record.</em>
            </h2>
            <p className="rw-demo__lead">
              One agent session, start to finish, in five beats. Watch what the server allows, what
              it refuses, and what it keeps.
            </p>
          </header>

          <div className="rw-demo__grid">
            <div className="rw-demo__rail">
              <ol className="rw-demo__beats">
                {BEATS.map((beat, i) => {
                  const active = i === shown;
                  const number = String(i + 1).padStart(2, '0');
                  return (
                    <li key={beat.label} className="rw-demo__beat-item">
                      {still ? (
                        <>
                          <div className="rw-demo__beat" data-static="yes">
                            <span className="rw-demo__num" aria-hidden="true">
                              {number}
                            </span>
                            <span className="rw-demo__beat-text">
                              <span className="rw-demo__label">{beat.label}</span>
                              <span className="rw-demo__beat-title">{beat.title}</span>
                            </span>
                          </div>
                          <p className="rw-demo__body rw-demo__body--static">{beat.body}</p>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="rw-demo__beat"
                          data-active={active ? 'yes' : undefined}
                          data-done={i < shown ? 'yes' : undefined}
                          aria-current={active ? 'step' : undefined}
                          onClick={() => {
                            setIndex(i);
                            setPlaying(false);
                          }}
                        >
                          <span className="rw-demo__num" aria-hidden="true">
                            {number}
                          </span>
                          <span className="rw-demo__beat-text">
                            <span className="rw-demo__label">{beat.label}</span>
                            <span className="rw-demo__beat-title">{beat.title}</span>
                          </span>
                        </button>
                      )}
                    </li>
                  );
                })}
              </ol>

              {/* One slot for the prose rather than one per row: the rail then
                  keeps its height as the loop advances, and a reader who steps
                  by hand reads the beat they picked. */}
              {still ? null : (
                <motion.p
                  className="rw-demo__body"
                  key={shown}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, ease: EASE }}
                >
                  {BEATS[shown].body}
                </motion.p>
              )}
            </div>

            <div className="rw-demo__stage">
              <div className="rw-demo__bar">
                <span className="rw-chrome__dots" aria-hidden="true">
                  <i /> <i /> <i />
                </span>
                <span className="rw-chrome__url">
                  http://localhost:8080/acme/checkout-service
                </span>
                <span className="rw-demo__counter" aria-hidden="true">
                  {String(shown + 1).padStart(2, '0')} / 05
                </span>
              </div>

              <div className="rw-demo__progress" aria-hidden="true">
                <motion.div
                  className="rw-demo__progress-fill"
                  key={`${shown}-${running ? 'run' : 'hold'}`}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: running ? BEAT_MS / 1000 : 0.25, ease: 'linear' }}
                />
              </div>

              <div className="rw-demo__panels">
                {BEATS.map(({ label, Screen }, i) => {
                  const active = still || i === shown;
                  return (
                    <motion.div
                      className="rw-demo__panel"
                      key={label}
                      aria-hidden={active ? undefined : true}
                      inert={!active}
                      initial={false}
                      animate={{ opacity: active ? 1 : 0, y: active ? 0 : 10 }}
                      transition={{ duration: 0.4, ease: EASE }}
                    >
                      <p className="rw-demo__panel-tag">
                        {String(i + 1).padStart(2, '0')} · {label}
                      </p>
                      <Screen active={active} />
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="rw-demo__foot">
            {still ? null : (
              <button
                type="button"
                className="rw-demo__control"
                onClick={() => {
                  if (index === BEATS.length - 1) setIndex(0);
                  setPlaying((p) => !p);
                }}
              >
                <span className="rw-demo__control-icon" aria-hidden="true">
                  {playing ? '❙❙' : '▶'}
                </span>
                {playing ? 'Pause the loop' : final ? 'Play from the start' : 'Play the loop'}
              </button>
            )}
            <p className="rw-demo__note">
              Fixture repository <code>acme/checkout-service</code>. Values invented; the behaviour
              is the documented lease and pre-receive hook.
            </p>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}

'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { IconArrowRight, IconCheck, IconX } from '@/components/icons';
import { PR41_FIXTURE } from '@/components/marketing/pr41-fixture';

const PLAY_INTERVAL_MS = 4200;

interface StepDef {
  id: string;
  shortLabel: string;
  title: string;
  summary: string;
  category: string;
  docHref: string;
  docLabel: string;
}

const STEPS: StepDef[] = [
  {
    id: 'lease',
    shortLabel: 'Lease',
    title: 'An agent receives a branch lease with an expiry',
    summary:
      'Credentials are scoped to one repository, one ref prefix, and one deadline — never repository-wide write access.',
    category: 'Authorization · Capability lease',
    docHref: '/docs/explanation/capability-leases/',
    docLabel: 'How capability leases work',
  },
  {
    id: 'push',
    shortLabel: 'Branch push',
    title: 'Its push to the permitted branch succeeds',
    summary:
      'Commits land on refs/heads/agent/refund-guard because that ref matches the active lease. Every push records the lease ID.',
    category: 'Write boundary · Accepted push',
    docHref: '/docs/how-to/git-transport/',
    docLabel: 'Git Smart-HTTP and leases',
  },
  {
    id: 'checks',
    shortLabel: 'Checks',
    title: 'Checks are recorded against the exact commit',
    summary:
      'Passing results are bound to 9f2c1ab. Results on an earlier commit become stale as soon as the branch head moves.',
    category: 'Evidence · Commit-bound checks',
    docHref: '/docs/how-to/rulesets/',
    docLabel: 'Required checks and rulesets',
  },
  {
    id: 'refused',
    shortLabel: 'Refused push',
    title: 'A push to main is refused before a commit lands',
    summary:
      'Refusing a push enforces where the agent may write. The pre-receive hook declines refs/heads/main and exits non-zero.',
    category: 'Write boundary · Pre-receive hook',
    docHref: '/docs/explanation/capability-leases/',
    docLabel: 'Pre-receive scope enforcement',
  },
  {
    id: 'merge',
    shortLabel: 'Blocked merge',
    title: 'The reviewer sees what still blocks PR #41',
    summary:
      'Blocking a merge enforces review policy. Even after checks pass on 9f2c1ab, main waits until a reviewer approves.',
    category: 'Review policy · Merge gate',
    docHref: '/docs/explanation/merge-engine/',
    docLabel: 'How the merge engine decides',
  },
];

function StatusTag({
  tone,
  label,
}: {
  tone: 'pass' | 'blocked' | 'stale';
  label: string;
}) {
  return (
    <span className="rw-state-badge" data-tone={tone}>
      {tone === 'pass' ? (
        <IconCheck className="rw-state-badge__icon" />
      ) : tone === 'blocked' ? (
        <IconX className="rw-state-badge__icon" />
      ) : (
        <span className="rw-state-badge__mark" aria-hidden="true">
          !
        </span>
      )}
      <span>{label}</span>
    </span>
  );
}

export function GuidedReview() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [prefersReduced, setPrefersReduced] = useState(false);

  // Interactive controls inside individual steps
  const [selectedRef, setSelectedRef] = useState<string>(PR41_FIXTURE.lease.refProbes[1].ref);
  const [selectedCheckId, setSelectedCheckId] = useState<string>(PR41_FIXTURE.checks[2].id);
  const [approvedPreview, setApprovedPreview] = useState(false);
  const [diffOpen, setDiffOpen] = useState(false);
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(false);

  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setPrefersReduced(mq.matches);
      if (mq.matches) setPlaying(false);
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Open Step 5 ("Blocked merge") immediately when arriving via #blocked-merge
  useEffect(() => {
    const syncFromHash = () => {
      if (window.location.hash === '#blocked-merge') {
        setActiveIndex(4);
        setPlaying(false);
      }
    };
    syncFromHash();

    const onClick = (event: MouseEvent) => {
      const target = (event.target as Element | null)?.closest('a[href$="#blocked-merge"]');
      if (target) {
        setActiveIndex(4);
        setPlaying(false);
        sectionRef.current?.scrollIntoView({
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        });
      }
    };

    window.addEventListener('hashchange', syncFromHash);
    document.addEventListener('click', onClick);
    return () => {
      window.removeEventListener('hashchange', syncFromHash);
      document.removeEventListener('click', onClick);
    };
  }, []);

  useEffect(() => {
    if (!playing || prefersReduced) return;
    const timer = window.setTimeout(() => {
      setActiveIndex((prev) => (prev + 1) % STEPS.length);
    }, PLAY_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [activeIndex, playing, prefersReduced]);

  const selectStep = (index: number, focusTab = false) => {
    setActiveIndex(index);
    setPlaying(false);
    if (focusTab) {
      tabRefs.current[index]?.focus();
    }
  };

  const activeStep = STEPS[activeIndex];
  const probedRef =
    PR41_FIXTURE.lease.refProbes.find((item) => item.ref === selectedRef) ??
    PR41_FIXTURE.lease.refProbes[0];
  const activeCheck =
    PR41_FIXTURE.checks.find((item) => item.id === selectedCheckId) ?? PR41_FIXTURE.checks[0];

  const visibleDiffLines = PR41_FIXTURE.diffLines.filter(
    (line) => !(ignoreWhitespace && line.whitespaceOnly),
  );
  const addedCount = visibleDiffLines.filter((line) => line.kind === 'add').length;
  const removedCount = visibleDiffLines.filter((line) => line.kind === 'del').length;

  return (
    <section
      ref={sectionRef}
      className="rw-review"
      id="walkthrough"
      aria-labelledby="walkthrough-title"
    >
      {/* Preserve existing public anchors that consolidated into this section */}
      <span id="loop" className="rw-anchor" aria-hidden="true" />
      <span id="features" className="rw-anchor" aria-hidden="true" />
      <span id="evidence-panels" className="rw-anchor" aria-hidden="true" />
      <span id="blocked-merge" className="rw-anchor" aria-hidden="true" />

      <div className="rw-shell">
        <header className="rw-review__head">
          <div className="rw-review__head-copy">
            <h2 className="rw-h2" id="walkthrough-title">
              One PR, from branch lease to merge gate.
            </h2>
            <p className="rw-lead rw-review__lead">
              Follow the same fixture change (PR #{PR41_FIXTURE.prNumber} on{' '}
              <code>{PR41_FIXTURE.repo}</code>) through all five server boundaries. A refused push
              decides where an agent may write; a blocked merge decides whether the change meets
              review policy.
            </p>
          </div>

          <div className="rw-review__toolbar">
            <button
              type="button"
              className="rw-review__play"
              disabled={prefersReduced}
              aria-pressed={playing}
              onClick={() => setPlaying((prev) => !prev)}
            >
              <span className="rw-review__play-dot" aria-hidden="true" />
              {prefersReduced
                ? 'Manual mode (reduced motion)'
                : playing
                  ? 'Pause walkthrough'
                  : 'Play walkthrough'}
            </button>
            <span className="rw-review__demo-label">
              Demo data · {PR41_FIXTURE.repo}
            </span>
          </div>
        </header>

        <div className="rw-review__grid">
          <div
            className="rw-review__rail"
            role="tablist"
            aria-label="PR #41 guided review steps"
            aria-orientation="vertical"
          >
            {STEPS.map((step, index) => {
              const selected = index === activeIndex;
              return (
                <button
                  key={step.id}
                  ref={(node) => {
                    tabRefs.current[index] = node;
                  }}
                  type="button"
                  role="tab"
                  id={`rw-step-tab-${step.id}`}
                  aria-selected={selected}
                  aria-controls={`rw-step-panel-${step.id}`}
                  tabIndex={selected ? 0 : -1}
                  className="rw-review__tab"
                  data-selected={selected ? 'true' : 'false'}
                  onClick={() => selectStep(index)}
                  onKeyDown={(event) => {
                    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
                      event.preventDefault();
                      selectStep((index + 1) % STEPS.length, true);
                    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
                      event.preventDefault();
                      selectStep((index - 1 + STEPS.length) % STEPS.length, true);
                    } else if (event.key === 'Home') {
                      event.preventDefault();
                      selectStep(0, true);
                    } else if (event.key === 'End') {
                      event.preventDefault();
                      selectStep(STEPS.length - 1, true);
                    }
                  }}
                >
                  <span className="rw-review__tab-num" aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="rw-review__tab-text">
                    <span className="rw-review__tab-kicker">{step.shortLabel}</span>
                    <span className="rw-review__tab-title">{step.title}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="rw-review__stage">
            <div className="rw-review__chrome">
              <span className="rw-chrome__dots" aria-hidden="true">
                <i /> <i /> <i />
              </span>
              <span className="rw-review__url">{PR41_FIXTURE.repoUrl}/pulls/41</span>
              <span className="rw-review__counter">
                Step {activeIndex + 1} of {STEPS.length}
              </span>
            </div>

            <div className="rw-review__panels">
              {/* Step 1: Lease */}
              <div
                id="rw-step-panel-lease"
                role="tabpanel"
                aria-labelledby="rw-step-tab-lease"
                hidden={activeIndex !== 0}
                className="rw-review__panel"
              >
                <div className="rw-review__panel-head">
                  <span className="rw-review__category">{STEPS[0].category}</span>
                  <StatusTag tone="pass" label="ACTIVE LEASE" />
                </div>

                <p className="rw-review__panel-summary">{STEPS[0].summary}</p>

                <dl className="rw-review__kv">
                  <div>
                    <dt>Lease ID</dt>
                    <dd>
                      <code>{PR41_FIXTURE.lease.id}</code>
                    </dd>
                  </div>
                  <div>
                    <dt>Agent</dt>
                    <dd>
                      {PR41_FIXTURE.agent} · {PR41_FIXTURE.session}
                    </dd>
                  </div>
                  <div>
                    <dt>Permitted branch</dt>
                    <dd>
                      <code>{PR41_FIXTURE.lease.scope}</code>
                    </dd>
                  </div>
                  <div>
                    <dt>Expiry</dt>
                    <dd>
                      {PR41_FIXTURE.lease.expiresAt} ({PR41_FIXTURE.lease.ttlLabel} ·{' '}
                      {PR41_FIXTURE.lease.remainingLabel})
                    </dd>
                  </div>
                </dl>

                <div className="rw-review__subbox">
                  <p className="rw-review__subbox-label">Test what this lease allows or refuses:</p>
                  <div className="rw-review__probes" role="group" aria-label="Test lease ref scope">
                    {PR41_FIXTURE.lease.refProbes.map((probe) => (
                      <button
                        key={probe.ref}
                        type="button"
                        className="rw-review__probe-btn"
                        aria-pressed={selectedRef === probe.ref}
                        data-allow={probe.allowed ? 'yes' : 'no'}
                        onClick={() => setSelectedRef(probe.ref)}
                      >
                        <StatusTag
                          tone={probe.allowed ? 'pass' : 'blocked'}
                          label={probe.allowed ? 'ALLOW' : 'REFUSE'}
                        />
                        <code>{probe.ref}</code>
                      </button>
                    ))}
                  </div>
                  <p className="rw-review__probe-result" aria-live="polite">
                    {probedRef.explanation}
                  </p>
                </div>

                <div className="rw-review__panel-foot">
                  <Link href={STEPS[0].docHref} className="rw-review__doc-link">
                    {STEPS[0].docLabel}
                    <IconArrowRight className="rw-pill__arrow" />
                  </Link>
                </div>
              </div>

              {/* Step 2: Branch push succeeds */}
              <div
                id="rw-step-panel-push"
                role="tabpanel"
                aria-labelledby="rw-step-tab-push"
                hidden={activeIndex !== 1}
                className="rw-review__panel"
              >
                <div className="rw-review__panel-head">
                  <span className="rw-review__category">{STEPS[1].category}</span>
                  <StatusTag tone="pass" label="PUSH ACCEPTED" />
                </div>

                <p className="rw-review__panel-summary">{STEPS[1].summary}</p>

                <div className="rw-review__terminal" aria-label="Accepted git push transcript">
                  {PR41_FIXTURE.pushLines.map((line) => (
                    <div key={line.text} className="rw-review__term-line" data-tone={line.tone}>
                      {line.text}
                    </div>
                  ))}
                </div>

                <div className="rw-review__panel-foot">
                  <Link href={STEPS[1].docHref} className="rw-review__doc-link">
                    {STEPS[1].docLabel}
                    <IconArrowRight className="rw-pill__arrow" />
                  </Link>
                </div>
              </div>

              {/* Step 3: Checks recorded on exact commit */}
              <div
                id="rw-step-panel-checks"
                role="tabpanel"
                aria-labelledby="rw-step-tab-checks"
                hidden={activeIndex !== 2}
                className="rw-review__panel"
              >
                <div className="rw-review__panel-head">
                  <span className="rw-review__category">{STEPS[2].category}</span>
                  <StatusTag tone="pass" label="BOUND TO 9f2c1ab" />
                </div>

                <p className="rw-review__panel-summary">{STEPS[2].summary}</p>

                <div
                  className="rw-review__check-list"
                  role="radiogroup"
                  aria-label="Checks on PR #41"
                >
                  {PR41_FIXTURE.checks.map((item) => {
                    const selected = item.id === selectedCheckId;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        className="rw-review__check-item"
                        data-selected={selected ? 'true' : 'false'}
                        onClick={() => setSelectedCheckId(item.id)}
                      >
                        <StatusTag tone={item.state} label={item.badge} />
                        <span className="rw-review__check-name">{item.name}</span>
                        <code className="rw-review__check-sha">{item.sha}</code>
                        <span className="rw-review__check-meta">{item.summary}</span>
                      </button>
                    );
                  })}
                </div>

                <p className="rw-review__probe-result" aria-live="polite">
                  {activeCheck.detail}
                </p>

                <div className="rw-review__panel-foot">
                  <Link href={STEPS[2].docHref} className="rw-review__doc-link">
                    {STEPS[2].docLabel}
                    <IconArrowRight className="rw-pill__arrow" />
                  </Link>
                </div>
              </div>

              {/* Step 4: Refused push to main */}
              <div
                id="rw-step-panel-refused"
                role="tabpanel"
                aria-labelledby="rw-step-tab-refused"
                hidden={activeIndex !== 3}
                className="rw-review__panel"
              >
                <div className="rw-review__panel-head">
                  <span className="rw-review__category">{STEPS[3].category}</span>
                  <StatusTag tone="blocked" label="PUSH REFUSED" />
                </div>

                <p className="rw-review__panel-summary">{STEPS[3].summary}</p>

                <div className="rw-review__terminal" aria-label="Refused git push transcript">
                  {PR41_FIXTURE.refusedPushLines.map((line) => (
                    <div key={line.text} className="rw-review__term-line" data-tone={line.tone}>
                      {line.text}
                    </div>
                  ))}
                </div>

                <div className="rw-review__distinction">
                  <strong>Write boundary vs. merge policy:</strong> This push failed because{' '}
                  <code>refs/heads/main</code> is outside where lease{' '}
                  <code>{PR41_FIXTURE.lease.id}</code> may write. Zero commits reached{' '}
                  <code>main</code>. Step 5 shows merge policy when a pull request targets{' '}
                  <code>main</code> from an allowed branch.
                </div>

                <details className="rw-review__disclosure">
                  <summary>Other push attempts refused by the pre-receive hook</summary>
                  <ul className="rw-review__disclosure-list">
                    <li>
                      <code>refs/heads/agent/docs</code> — lease expired before push
                    </li>
                    <li>
                      <code>refs/heads/agent/tests</code> — non-fast-forward force push on
                      protected ref
                    </li>
                    <li>
                      <code>refs/tags/v2.0.0</code> — tag creation outside lease prefix
                    </li>
                  </ul>
                </details>

                <div className="rw-review__panel-foot">
                  <Link href={STEPS[3].docHref} className="rw-review__doc-link">
                    {STEPS[3].docLabel}
                    <IconArrowRight className="rw-pill__arrow" />
                  </Link>
                </div>
              </div>

              {/* Step 5: Blocked PR merge (Target of #blocked-merge CTA) */}
              <div
                id="rw-step-panel-merge"
                role="tabpanel"
                aria-labelledby="rw-step-tab-merge"
                hidden={activeIndex !== 4}
                className="rw-review__panel"
              >
                <div className="rw-review__panel-head">
                  <span className="rw-review__category">{STEPS[4].category}</span>
                  <StatusTag
                    tone={approvedPreview ? 'pass' : 'blocked'}
                    label={approvedPreview ? 'MERGEABLE (DEMO)' : PR41_FIXTURE.verdict.statusLabel}
                  />
                </div>

                {/* Verdict and blocking reason shown FIRST before file list and diff */}
                <div
                  className="rw-review__verdict-box"
                  data-state={approvedPreview ? 'allowed' : 'blocked'}
                  role="status"
                >
                  <div className="rw-review__verdict-top">
                    <StatusTag
                      tone={approvedPreview ? 'pass' : 'blocked'}
                      label={approvedPreview ? 'READY TO MERGE' : PR41_FIXTURE.verdict.statusLabel}
                    />
                    <strong className="rw-review__verdict-title">
                      {approvedPreview
                        ? PR41_FIXTURE.verdict.approvedStateTitle
                        : PR41_FIXTURE.verdict.title}
                    </strong>
                  </div>
                  <p className="rw-review__verdict-reason">
                    {approvedPreview
                      ? PR41_FIXTURE.verdict.approvedStateReason
                      : PR41_FIXTURE.verdict.reason}
                  </p>

                  <div className="rw-review__gate-rows">
                    <div className="rw-review__gate-row">
                      <StatusTag tone="pass" label="PASS" />
                      <span>
                        {PR41_FIXTURE.verdict.shortChecksSummary} (<code>{PR41_FIXTURE.headSha}</code>)
                      </span>
                    </div>
                    <div className="rw-review__gate-row">
                      <StatusTag
                        tone={approvedPreview ? 'pass' : 'blocked'}
                        label={approvedPreview ? 'PASS' : 'BLOCKED'}
                      />
                      <span>
                        {approvedPreview
                          ? `1 approving review recorded by ${PR41_FIXTURE.reviewer}`
                          : PR41_FIXTURE.verdict.policyBlocker}
                      </span>
                    </div>
                  </div>

                  <div className="rw-review__gate-actions">
                    <button
                      type="button"
                      className={approvedPreview ? 'rw-pill rw-pill--sm rw-pill--plate-outline' : 'rw-pill rw-pill--sm rw-pill--primary'}
                      onClick={() => setApprovedPreview((prev) => !prev)}
                    >
                      {approvedPreview
                        ? 'Reset to blocked state'
                        : `Approve as ${PR41_FIXTURE.reviewer} (demo)`}
                    </button>
                    <span className="rw-review__pr-meta">
                      PR #{PR41_FIXTURE.prNumber} · <code>{PR41_FIXTURE.branch}</code> →{' '}
                      <code>{PR41_FIXTURE.baseBranch}</code>
                    </span>
                  </div>
                </div>

                {/* File list appears AFTER verdict and reason */}
                <div className="rw-review__files">
                  <div className="rw-review__files-head">
                    <span>{PR41_FIXTURE.files.length} files changed</span>
                    <button
                      type="button"
                      className="rw-review__inspect-btn"
                      aria-expanded={diffOpen}
                      aria-controls="pr41-diff-panel"
                      onClick={() => setDiffOpen((prev) => !prev)}
                    >
                      {diffOpen ? 'Hide diff' : 'Inspect diff'}
                    </button>
                  </div>
                  <ul className="rw-review__file-list">
                    {PR41_FIXTURE.files.map((file) => (
                      <li key={file.path}>
                        <code>{file.path}</code>
                        <span className="rw-review__file-stats">
                          <span data-tone="add">{file.add}</span>{' '}
                          <span data-tone="del">{file.del}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div id="pr41-diff-panel" className="rw-review__diff" hidden={!diffOpen}>
                  <div className="rw-review__diff-head">
                    <code>{PR41_FIXTURE.diffPath}</code>
                    <span>{PR41_FIXTURE.diffProvenance}</span>
                  </div>
                  <div className="rw-review__diff-lines">
                    {visibleDiffLines.map((line, idx) => (
                      <div
                        key={`${line.kind}-${idx}`}
                        className="rw-review__diff-line"
                        data-kind={line.kind}
                      >
                        <span className="rw-review__diff-ln" aria-hidden="true">
                          {line.line}
                        </span>
                        <code>{line.text}</code>
                      </div>
                    ))}
                  </div>
                  <div className="rw-review__diff-foot">
                    <span>
                      +{addedCount} −{removedCount}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={ignoreWhitespace}
                      className="rw-review__ws-switch"
                      onClick={() => setIgnoreWhitespace((prev) => !prev)}
                    >
                      {ignoreWhitespace ? 'Showing code changes only' : 'Ignore whitespace'}
                    </button>
                  </div>
                </div>

                <div className="rw-review__panel-foot">
                  <Link href={STEPS[4].docHref} className="rw-review__doc-link">
                    {STEPS[4].docLabel}
                    <IconArrowRight className="rw-pill__arrow" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        <p className="rw-review__caption">
          Active step: <strong>{activeStep.shortLabel}</strong>. Everything shown here uses static
          demo fixtures matching Refweir&apos;s pre-receive hook and merge ruleset evaluator.
        </p>
      </div>
    </section>
  );
}

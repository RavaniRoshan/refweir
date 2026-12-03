'use client';

import Link from 'next/link';
import { IconArrowRight, IconCheck, IconX } from '@/components/icons';
import { PR41_FIXTURE } from '@/components/marketing/pr41-fixture';
import { SignalDitherField } from '@/components/marketing/signal-dither-field';

export function Hero() {
  return (
    <section className="rw-hero" aria-labelledby="hero-title">
      <div className="rw-hero__grid-bg" aria-hidden="true" />

      <div className="rw-shell rw-hero__shell">
        <div className="rw-hero__copy">
          <p className="rw-hero__eyebrow">
            <span className="rw-hero__beacon" aria-hidden="true" />
            <span>REFWEIR v0.6.0-BETA · APACHE-2.0</span>
          </p>

          <h1 className="rw-hero__title" id="hero-title">
            <span>Give agents</span>
            <span>a branch.</span>
            <span className="rw-hero__title-accent">Keep the merge.</span>
          </h1>

          <p className="rw-hero__lead">
            Self-hosted Git for coding agents. Give each agent a branch with an expiry and review
            its changes before they reach main.
          </p>

          <div className="rw-hero__actions">
            <Link href="/docs/getting-started/" className="rw-pill rw-pill--primary">
              Try Refweir locally
              <IconArrowRight className="rw-pill__arrow" />
            </Link>
            <a href="#blocked-merge" className="rw-pill rw-pill--outline">
              See a blocked merge
            </a>
          </div>
        </div>

        <aside
          className="rw-hero__scanner"
          aria-label="Signal scanner preview for PR #41 (demo data)"
        >
          <SignalDitherField className="rw-hero__dither" />

          <div className="rw-hero__scanner-inner">
            <div className="rw-hero__scanner-bar">
              <span className="rw-hero__demo-badge">Demo data</span>
              <span className="rw-hero__scanner-id">
                SIGNAL SCANNER · {PR41_FIXTURE.repo} · PR #{PR41_FIXTURE.prNumber}
              </span>
            </div>

            <p className="rw-hero__pr-title">{PR41_FIXTURE.prTitle}</p>

            <div className="rw-hero__modules">
              <div className="rw-hero__mod">
                <span className="rw-hero__mod-label">LEASE SCOPE</span>
                <code>{PR41_FIXTURE.lease.id}</code>
                <span className="rw-hero__mod-meta">{PR41_FIXTURE.lease.ttlLabel}</span>
              </div>
              <div className="rw-hero__mod">
                <span className="rw-hero__mod-label">TARGET REF</span>
                <code>
                  {PR41_FIXTURE.branch} → {PR41_FIXTURE.baseBranch}
                </code>
                <span className="rw-hero__mod-meta">head {PR41_FIXTURE.headSha}</span>
              </div>
            </div>

            <div className="rw-hero__check-row">
              <span className="rw-state-badge" data-tone="pass">
                <IconCheck className="rw-state-badge__icon" />
                <span>PASS</span>
              </span>
              <span className="rw-hero__check-text">
                {PR41_FIXTURE.verdict.shortChecksSummary}
              </span>
            </div>

            <div className="rw-hero__verdict" role="status">
              <div className="rw-hero__verdict-head">
                <span className="rw-state-badge" data-tone="blocked">
                  <IconX className="rw-state-badge__icon" />
                  <span>{PR41_FIXTURE.verdict.statusLabel}</span>
                </span>
                <strong className="rw-hero__verdict-title">{PR41_FIXTURE.verdict.title}</strong>
              </div>
              <p className="rw-hero__verdict-reason">{PR41_FIXTURE.verdict.reason}</p>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}

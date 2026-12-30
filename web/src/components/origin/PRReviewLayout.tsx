import React from 'react'
import { CheckCircle2, GitMerge, MessageSquare, MoreHorizontal, Pencil } from 'lucide-react'

export interface PRSidebarItem {
  label: string
  detail?: string
  tone?: 'success' | 'neutral' | 'danger'
}

export interface PRReviewLayoutProps {
  number: number
  title: string
  state: string
  author: string
  owner: string
  repo: string
  baseBranch: string
  headBranch: string
  updatedAt?: string
  additions?: number
  deletions?: number
  activeTab: 'activity' | 'commits' | 'checks' | 'changes'
  onTabChange: (tab: 'activity' | 'commits' | 'checks' | 'changes') => void
  tabCounts?: Partial<Record<'activity' | 'commits' | 'checks' | 'changes', number>>
  checksPassing?: number
  checksTotal?: number
  reviewers?: PRSidebarItem[]
  assignees?: PRSidebarItem[]
  labels?: PRSidebarItem[]
  readyToMerge?: boolean
  onAddComment?: () => void
  onMerge?: () => void
  children: React.ReactNode
}

/** Origin-inspired PR header + two-column review chrome. */
export function PRReviewLayout({
  number,
  title,
  state,
  author,
  owner,
  repo,
  baseBranch,
  headBranch,
  updatedAt,
  additions,
  deletions,
  activeTab,
  onTabChange,
  tabCounts,
  checksPassing,
  checksTotal,
  reviewers = [],
  assignees = [],
  labels = [],
  readyToMerge = false,
  onAddComment,
  onMerge,
  children,
}: PRReviewLayoutProps) {
  const tabs: Array<{ id: 'activity' | 'commits' | 'checks' | 'changes'; label: string }> = [
    { id: 'activity', label: 'Activity' },
    { id: 'commits', label: 'Commits' },
    { id: 'checks', label: 'Checks' },
    { id: 'changes', label: 'Changes' },
  ]

  return (
    <div className="origin-root space-y-4">
      <div className="origin-card p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="origin-status-pill" data-tone={state === 'open' ? undefined : state === 'merged' ? 'active' : 'neutral'}>
                <GitMerge className="w-3 h-3" />
                <span className="capitalize">{state}</span>
              </span>
              <h1 className="text-lg font-semibold tracking-tight text-text-1 truncate">
                {title} <span className="text-text-3 font-normal">#{number}</span>
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-text-2">
              <span className="font-medium text-text-1">{author}</span>
              <span>·</span>
              <span className="font-mono">{owner}/{repo}</span>
              <span>·</span>
              <span className="font-mono">{baseBranch} ← {headBranch}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" aria-label="More pull request actions" className="origin-btn-outline px-2">
              <MoreHorizontal className="w-3.5 h-3.5" />
            </button>
            {onAddComment && (
              <button type="button" onClick={onAddComment} className="origin-btn-outline inline-flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Add Comment</span>
              </button>
            )}
            {onMerge && state === 'open' && (
              <button type="button" onClick={onMerge} className="origin-btn-solid inline-flex items-center gap-1.5 border border-success bg-success text-white">
                <GitMerge className="w-3.5 h-3.5" />
                <span>Merge</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-2.5">
          <div className="flex items-center gap-1" role="tablist" aria-label="Pull request sections">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                data-active={activeTab === tab.id}
                onClick={() => onTabChange(tab.id)}
                className="origin-pill-tab inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>{tab.label}</span>
                {typeof tabCounts?.[tab.id] === 'number' && (
                  <span className="font-mono text-[11px] text-text-3">{tabCounts[tab.id]}</span>
                )}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 font-mono text-[11px] text-text-3">
            {updatedAt && <span>Updated {updatedAt}</span>}
            {typeof additions === 'number' && <span className="text-success">+{additions}</span>}
            {typeof deletions === 'number' && <span className="text-danger">-{deletions}</span>}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-9 min-w-0 space-y-4">
          {readyToMerge && (
            <div className="origin-callout" role="status">
              <CheckCircle2 className="w-4 h-4 text-success shrink-0" aria-hidden="true" />
              <div>
                <div className="font-semibold text-text-1">Ready to merge</div>
                <div className="text-[11px] text-text-2">All check and approval requirements have been met.</div>
              </div>
            </div>
          )}
          {children}
        </div>

        <aside className="lg:col-span-3 origin-card divide-y divide-hairline" aria-label="Pull request sidebar">
          <div className="origin-sidebar-section px-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs font-medium text-text-1">
              <span>Reviewers</span>
              <Pencil className="w-3 h-3 text-text-3" aria-hidden="true" />
            </div>
            {reviewers.length ? reviewers.map((item, idx) => (
              <div key={`${item.label}-${idx}`} className="flex items-center justify-between text-xs text-text-2">
                <span className="truncate">{item.label}</span>
                {item.detail && <span className={item.tone === 'danger' ? 'text-danger' : 'text-success'}>{item.detail}</span>}
              </div>
            )) : <p className="text-[11px] text-text-3">No reviewers assigned</p>}
          </div>
          <div className="origin-sidebar-section px-3.5 space-y-2">
            <div className="text-xs font-medium text-text-1">Checks</div>
            {typeof checksPassing === 'number' ? (
              <div className="flex items-center gap-1.5 text-xs text-success">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{checksPassing}{typeof checksTotal === 'number' ? ` / ${checksTotal}` : ''} Passing Checks</span>
              </div>
            ) : <p className="text-[11px] text-text-3">No checks reported</p>}
          </div>
          <div className="origin-sidebar-section px-3.5 space-y-2">
            <div className="text-xs font-medium text-text-1">Assignees</div>
            {assignees.length ? assignees.map((item, idx) => (
              <p key={`${item.label}-${idx}`} className="text-xs text-text-2 truncate">{item.label}</p>
            )) : <p className="text-[11px] text-text-3">No one; assign yourself</p>}
          </div>
          <div className="origin-sidebar-section px-3.5 space-y-2">
            <div className="text-xs font-medium text-text-1">Labels</div>
            {labels.length ? labels.map((item, idx) => (
              <span key={`${item.label}-${idx}`} className="origin-status-pill" data-tone="neutral">{item.label}</span>
            )) : <p className="text-[11px] text-text-3">None set</p>}
          </div>
        </aside>
      </div>
    </div>
  )
}

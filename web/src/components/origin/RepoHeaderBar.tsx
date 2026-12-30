import React, { useEffect, useRef, useState } from 'react'
import {
  Box,
  Check,
  ChevronDown,
  Code2,
  Copy,
  GitPullRequest,
  Search,
  Settings,
  Terminal,
} from 'lucide-react'
import { cn } from '@/lib/utils'

export type RepoHeaderTab = 'code' | 'prs' | 'settings'

export interface RepoHeaderBarProps {
  owner: string
  repo: string
  activeTab: RepoHeaderTab
  onTabChange: (tab: RepoHeaderTab) => void
  cloneUrlHttp: string
  cloneUrlSsh: string
  branch?: string
  branches?: string[]
  onBranchChange?: (branch: string) => void
  onSearch?: (query: string) => void
  openPrCount?: number
  enableShortcuts?: boolean
}

type CloneKind = 'cli' | 'https' | 'ssh'

/** Origin-inspired repository header: breadcrumb, pill tabs, code search, and Code dropdown. */
export function RepoHeaderBar({
  owner,
  repo,
  activeTab,
  onTabChange,
  cloneUrlHttp,
  cloneUrlSsh,
  branch = 'main',
  branches = [],
  onBranchChange,
  onSearch,
  openPrCount,
  enableShortcuts = true,
}: RepoHeaderBarProps) {
  const [codeOpen, setCodeOpen] = useState(false)
  const [cloneKind, setCloneKind] = useState<CloneKind>('https')
  const [copied, setCopied] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [branchOpen, setBranchOpen] = useState(false)
  const codeRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!codeOpen) return
    const onDown = (e: MouseEvent) => {
      if (codeRef.current && !codeRef.current.contains(e.target as Node)) setCodeOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [codeOpen])

  useEffect(() => {
    if (!enableShortcuts) return
    const onKey = (e: KeyboardEvent) => {
      const target = e.target
      if (target instanceof HTMLElement && target.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]')) return
      if (e.key.toLowerCase() === 't' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault()
        const input = document.getElementById('origin-repo-search')
        input?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [enableShortcuts])

  const cloneCommand = cloneKind === 'ssh'
    ? `git clone ${cloneUrlSsh}`
    : cloneKind === 'cli'
      ? `refweird bootstrap --data-dir ./data\n# clone after starting refweird:\ngit clone ${cloneUrlHttp}`
      : `git clone ${cloneUrlHttp}`

  const copyCommand = async () => {
    try {
      await navigator.clipboard.writeText(cloneCommand)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      setCopied(false)
    }
  }

  const tabs: Array<{ id: RepoHeaderTab; label: string; icon: React.ReactNode; count?: number }> = [
    { id: 'code', label: 'Code', icon: <Code2 className="w-3.5 h-3.5" /> },
    { id: 'prs', label: 'Pull Requests', icon: <GitPullRequest className="w-3.5 h-3.5" />, count: openPrCount },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-3.5 h-3.5" /> },
  ]

  return (
    <div className="origin-root border-b border-hairline bg-canvas">
      <div className="max-w-[1440px] mx-auto px-5 lg:px-10 py-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0 text-sm">
            <Box className="w-4 h-4 text-text-2 shrink-0" aria-hidden="true" />
            <span className="text-text-2 truncate">Codebase</span>
            <span className="text-text-3">/</span>
            <span className="text-text-2 truncate">{owner}</span>
            <span className="text-text-3">/</span>
            <span className="font-semibold text-text-1 truncate">{repo}</span>
          </div>
          <div className="flex items-center gap-2">
            <label className="relative inline-flex items-center">
              <Search className="w-3.5 h-3.5 absolute left-2.5 text-text-3" aria-hidden="true" />
              <input
                id="origin-repo-search"
                type="search"
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); onSearch?.(e.target.value) }}
                placeholder="Search code"
                aria-label="Search code"
                className="origin-input pl-8 pr-10 w-48"
              />
              <kbd className="origin-kbd absolute right-2">T</kbd>
            </label>
            <div ref={codeRef} className="relative">
              <button
                type="button"
                onClick={() => setCodeOpen((v) => !v)}
                aria-expanded={codeOpen}
                aria-haspopup="dialog"
                className="origin-btn-solid inline-flex items-center gap-1.5"
              >
                <Terminal className="w-3.5 h-3.5" />
                <span>Code</span>
                <ChevronDown className="w-3 h-3" />
              </button>
              {codeOpen && (
                <div role="dialog" aria-label="Clone repository" className="origin-modal absolute right-0 top-full mt-1.5 z-30 w-96 p-3 space-y-2.5">
                  <div className="flex items-center gap-1" role="tablist" aria-label="Clone method">
                    {(['cli', 'https', 'ssh'] as const).map((kind) => (
                      <button
                        key={kind}
                        type="button"
                        role="tab"
                        aria-selected={cloneKind === kind}
                        data-active={cloneKind === kind}
                        onClick={() => setCloneKind(kind)}
                        className="origin-pill-tab uppercase text-[11px] tracking-wide cursor-pointer"
                      >
                        {kind}
                      </button>
                    ))}
                  </div>
                  <pre className="rounded-md border border-hairline bg-canvas p-2.5 font-mono text-[11px] text-text-1 whitespace-pre-wrap break-all">
                    {cloneCommand}
                  </pre>
                  <div className="flex justify-end">
                    <button type="button" onClick={copyCommand} className="origin-btn-outline inline-flex items-center gap-1.5">
                      {copied ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1" role="tablist" aria-label="Repository sections">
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
                {tab.icon}
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && <span className="font-mono text-[11px] text-text-3">{tab.count}</span>}
              </button>
            ))}
          </div>
          <div className="relative">
            <button
              type="button"
              onClick={() => setBranchOpen((v) => !v)}
              aria-expanded={branchOpen}
              className="origin-btn-outline inline-flex items-center gap-1.5 font-mono text-[11px]"
            >
              <span>{branch}</span>
              <ChevronDown className="w-3 h-3" />
            </button>
            {branchOpen && branches.length > 0 && (
              <div className="origin-modal absolute right-0 top-full mt-1 z-20 w-48 p-1">
                {branches.map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => { onBranchChange?.(b); setBranchOpen(false) }}
                    className={cn('origin-nav-pill font-mono text-[11px]', b === branch && 'data-[active=true]')}
                    data-active={b === branch}
                  >
                    {b}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

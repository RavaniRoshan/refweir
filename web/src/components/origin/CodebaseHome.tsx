import { useMemo, useState } from 'react'
import {
  Box,
  Copy,
  Check,
  GitFork,
  Plus,
  Search,
  Settings,
  MoreHorizontal,
  ChevronLeft,
  ChevronRight,
  ArrowDown,
} from 'lucide-react'
import type { RepositoryRecord } from '@/lib/types'

export interface CodebaseHomeProps {
  repos: RepositoryRecord[]
  codebaseName?: string
  onSelectRepo?: (repo: RepositoryRecord) => void
  onCreateRepo?: () => void
  onSyncRepo?: () => void
  onOpenSettings?: () => void
  onAskAgent?: () => void
  loading?: boolean
  recentIds?: string[]
}

const PAGE_SIZE = 10

function relativeUpdated(value?: string): string {
  if (!value) return '—'
  return value
}

function RepoMark({ repo }: { repo: RepositoryRecord }) {
  const isExternal = Boolean(repo.is_fork || repo.parent_repo_id)
  return (
    <span
      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-raised border border-hairline text-text-2"
      aria-hidden="true"
      title={isExternal ? 'Forked repository' : 'Refweir-hosted repository'}
    >
      {isExternal ? <GitFork className="w-3.5 h-3.5" /> : <Box className="w-3.5 h-3.5" />}
    </span>
  )
}

/** Origin-inspired codebase home: Recently Viewed cards + dense All Repos table. */
export function CodebaseHome({
  repos,
  codebaseName,
  onSelectRepo,
  onCreateRepo,
  onSyncRepo,
  onOpenSettings,
  onAskAgent,
  loading = false,
  recentIds = [],
}: CodebaseHomeProps) {
  const [query, setQuery] = useState('')
  const [sortBy, setSortBy] = useState<'updated' | 'name'>('updated')
  const [page, setPage] = useState(1)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [menuId, setMenuId] = useState<string | null>(null)

  const orderedRecent = useMemo(() => {
    const recent = recentIds
      .map((id) => repos.find((r) => r.id === id || r.full_name === id))
      .filter((r): r is RepositoryRecord => Boolean(r))
    return (recent.length ? recent : repos).slice(0, 6)
  }, [repos, recentIds])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = repos.filter((r) =>
      !q || r.full_name.toLowerCase().includes(q) || r.name.toLowerCase().includes(q)
    )
    if (sortBy === 'name') return [...list].sort((a, b) => a.name.localeCompare(b.name))
    return list
  }, [repos, query, sortBy])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const copyClone = async (repo: RepositoryRecord) => {
    try {
      await navigator.clipboard.writeText(repo.clone_url || `http://localhost:8080/${repo.full_name}.git`)
      setCopiedId(repo.id)
      window.setTimeout(() => setCopiedId(null), 1500)
    } catch {
      setCopiedId(null)
    }
    setMenuId(null)
  }

  return (
    <div className="origin-root min-h-full px-5 py-8 lg:px-10">
      <div className="max-w-6xl mx-auto space-y-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-[22px] font-semibold tracking-tight text-text-1">
              {codebaseName || 'Codebase'}
            </h1>
            <p className="text-xs text-text-2 mt-0.5">
              Create and browse your Refweir repositories.
            </p>
          </div>
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-1.5 text-xs text-text-2 hover:text-text-1 cursor-pointer rounded-md px-2 py-1"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Settings</span>
            </button>
          )}
        </div>

        <section aria-label="Recently Viewed" className="space-y-2.5">
          <h2 className="text-xs font-medium text-text-2">Recently Viewed</h2>
          {orderedRecent.length ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {orderedRecent.map((repo) => (
                <button
                  key={`recent-${repo.id}`}
                  type="button"
                  onClick={() => onSelectRepo?.(repo)}
                  className="origin-card flex items-center gap-2.5 px-3.5 py-3 text-left cursor-pointer"
                >
                  <RepoMark repo={repo} />
                  <span className="text-xs font-medium text-text-1 truncate">{repo.name}</span>
                </button>
              ))}
            </div>
          ) : loading ? (
            <div className="text-xs text-text-3">Loading repositories…</div>
          ) : (
            <div className="origin-card px-4 py-6 text-xs text-text-2 text-center">
              No repositories viewed yet. Create a repository to get started.
            </div>
          )}
        </section>

        <section aria-label="All Repos" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-medium text-text-2">All Repos</h2>
            <div className="flex items-center gap-2">
              <label className="relative inline-flex items-center">
                <Search className="w-3.5 h-3.5 absolute left-2.5 text-text-3" aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => { setQuery(e.target.value); setPage(1) }}
                  placeholder="Find repo..."
                  aria-label="Find repo"
                  className="origin-input pl-8 w-44"
                />
              </label>
              {onCreateRepo && (
                <button type="button" onClick={onCreateRepo} className="origin-btn-outline inline-flex items-center gap-1">
                  <Plus className="w-3.5 h-3.5" />
                  <span>New</span>
                </button>
              )}
              {onSyncRepo && (
                <button type="button" onClick={onSyncRepo} className="origin-btn-solid inline-flex items-center gap-1.5">
                  <GitFork className="w-3.5 h-3.5" />
                  <span>Sync from GitHub</span>
                </button>
              )}
            </div>
          </div>

          <div className="origin-card overflow-hidden">
            <table className="origin-table" role="table" aria-label="All repositories">
              <thead>
                <tr>
                  <th scope="col" className="w-1/2">Name</th>
                  <th scope="col">
                    <button
                      type="button"
                      onClick={() => setSortBy(sortBy === 'updated' ? 'name' : 'updated')}
                      className="inline-flex items-center gap-1 text-text-2 hover:text-text-1 cursor-pointer"
                    >
                      <span>{sortBy === 'updated' ? 'Last Updated' : 'Name'}</span>
                      <ArrowDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th scope="col" className="w-10"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {pageItems.map((repo) => (
                  <tr key={repo.id}>
                    <td>
                      <div className="flex items-center gap-2 min-w-0">
                        <RepoMark repo={repo} />
                        <button
                          type="button"
                          onClick={() => onSelectRepo?.(repo)}
                          className="text-text-1 font-medium hover:underline truncate cursor-pointer text-left"
                        >
                          {repo.name}
                        </button>
                        {repo.is_private || repo.visibility === 'private' ? (
                          <span className="origin-status-pill" data-tone="neutral">Private</span>
                        ) : null}
                        {repo.archived ? (
                          <span className="origin-status-pill" data-tone="active">Archived</span>
                        ) : null}
                      </div>
                    </td>
                    <td className="text-text-2 font-mono text-[11px]">
                      {relativeUpdated(repo.updated_at)}
                    </td>
                    <td className="text-right relative">
                      <button
                        type="button"
                        aria-label={`Actions for ${repo.name}`}
                        onClick={() => setMenuId(menuId === repo.id ? null : repo.id)}
                        className="p-1 rounded text-text-3 hover:text-text-1 hover:bg-raised cursor-pointer"
                      >
                        <MoreHorizontal className="w-4 h-4" />
                      </button>
                      {menuId === repo.id && (
                        <div className="origin-modal absolute right-0 top-full mt-1 z-20 w-48 p-1 text-left">
                          <button
                            type="button"
                            onClick={() => copyClone(repo)}
                            className="origin-nav-pill text-xs"
                          >
                            {copiedId === repo.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                            <span>{copiedId === repo.id ? 'Copied clone URL' : 'Copy clone URL'}</span>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
                {!pageItems.length && !loading && (
                  <tr>
                    <td colSpan={3} className="text-center py-8 text-xs text-text-2">
                      {query ? 'No repositories match your search.' : 'No repositories yet. Create one or sync from GitHub.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            <div className="flex items-center justify-between border-t border-hairline px-3 py-2 text-[11px] text-text-3">
              <span>
                {filtered.length
                  ? `Showing ${(currentPage - 1) * PAGE_SIZE + 1}–${Math.min(currentPage * PAGE_SIZE, filtered.length)} of ${filtered.length}`
                  : 'Showing 0 of 0'}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-2 py-0.5 rounded border border-hairline disabled:opacity-40 cursor-pointer disabled:cursor-default"
                >
                  <ChevronLeft className="w-3.5 h-3.5 inline" />
                  <span className="ml-0.5">Prev</span>
                </button>
                <span className="px-1.5 font-mono">{currentPage} / {totalPages}</span>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-2 py-0.5 rounded border border-hairline disabled:opacity-40 cursor-pointer disabled:cursor-default"
                >
                  <span className="mr-0.5">Next</span>
                  <ChevronRight className="w-3.5 h-3.5 inline" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {onAskAgent && (
          <div className="flex justify-center pt-2">
            <button type="button" onClick={onAskAgent} className="origin-ask-chip cursor-pointer">
              <span>Ask Refweir</span>
              <kbd className="origin-kbd">⌘ I</kbd>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

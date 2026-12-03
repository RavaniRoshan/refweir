// refweir.dev Production API Client & Mode Switcher
// Provides clean separation between Live Production refweird API and isolated Sandbox Demo Mode.

import type {
  RepoInfo,
  FileItem,
  CommitItem,
  PullRequest,
  ReviewComment,
  NotificationItem,
  AgentActivityItem,
  AuditEvent,
  ClusterMetrics,
  SsoProvider,
  EnterpriseUser,
  UserProfile,
  SSOConfigData,
  UserSSHKey,
  PersonalAccessToken,
  IPAllowlistEntry,
  SSHCARecord,
  RulesetRecord,
  SymbolItem,
  AgentLease,
  AgentReviewResult,
  Issue,
  IssueComment,
  ReleaseItem,
  RepositoryRecord,
  ClusterSystemInfo,
  DeployKeyItem,
  RepoWebhookItem,
  RepoWebhookDeliveryItem,
  SyncForkResult,
} from './types'
import { normalizeAgentActivity } from './events'

import {
  mockDefaultRepo,
  mockSampleFiles,
  mockSampleReadme,
  mockSampleCommits,
  mockSamplePullRequests,
  mockSampleAgentActivities,
  mockAuditEvents,
  mockClusterMetrics,
  mockSsoProviders,
  mockEnterpriseUsers,
  mockRulesets,
  mockIPAllowlistEntries,
  mockSSHCAs,
  mockWebhookDeliveries,
  mockSampleIssues,
  mockSampleReleases,
} from './mockData'

// Re-export types for consumers
export type * from './types'

// Mode determination: Check Vite env variable, then localStorage fallback
export function isDemoModeActive(): boolean {
  // If explicitly forced via Vite environment
  if (import.meta.env.VITE_DEMO_MODE === 'true') return true
  // Allow interactive user toggle in localStorage
  const stored = localStorage.getItem('refweir_sandbox_demo_mode')
  if (stored !== null) return stored === 'true'
  // Default to PRODUCTION mode
  return false
}

export function setDemoModeActive(enabled: boolean) {
  localStorage.setItem('refweir_sandbox_demo_mode', enabled ? 'true' : 'false')
  window.dispatchEvent(new Event('refweir_mode_changed'))
}

// -------------------------------------------------------------
// Live Production API Helpers
// -------------------------------------------------------------

function getAuthHeader(): Record<string, string> {
  const token = localStorage.getItem('refweir_token') || ''
  if (!token) return {}
  return { Authorization: `Bearer ${token}` }
}

function apiFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const headers: Record<string, string> = {
    ...getAuthHeader(),
  }
  if (init.headers) {
    if (init.headers instanceof Headers) {
      init.headers.forEach((value, key) => {
        headers[key] = value
      })
    } else if (Array.isArray(init.headers)) {
      for (const [key, value] of init.headers) {
        headers[key] = value
      }
    } else {
      Object.assign(headers, init.headers)
    }
  }
  if (init.body && typeof init.body === 'string' && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json'
  }
  return fetch(url, {
    credentials: 'same-origin',
    ...init,
    headers,
  })
}

export async function fetchLiveServerStatus(signal?: AbortSignal): Promise<{ ok: boolean; status: string; latencyMs: number }> {
  const start = performance.now()
  try {
    const res = await apiFetch('/healthz', { signal })
    const elapsed = Math.round(performance.now() - start)
    if (!res.ok) return { ok: false, status: `HTTP ${res.status}`, latencyMs: elapsed }
    return { ok: true, status: 'Online (200 OK)', latencyMs: elapsed }
  } catch (err: any) {
    const elapsed = Math.round(performance.now() - start)
    return { ok: false, status: err.message || 'Offline', latencyMs: elapsed }
  }
}

// -------------------------------------------------------------
// Unified Data Providers (Production with Sandbox fallback)
// -------------------------------------------------------------

export async function getRepoInfo(owner: string, name: string, signal?: AbortSignal): Promise<RepoInfo> {
  if (isDemoModeActive()) {
    return mockDefaultRepo
  }

  try {
    const res = await apiFetch(`/api/v1/repos/${owner}/${name}`, {
      signal,
      headers: { ...getAuthHeader(), 'Content-Type': 'application/json' },
    })
    if (res.ok) {
      const data = await res.json()
      return {
        ownerSlug: owner,
        name: name,
        description: data.description || '',
        defaultBranch: data.defaultBranch || data.default_branch || 'main',
        isPrivate: Boolean(data.isPrivate || data.is_private || data.visibility === 'private'),
        isArchived: Boolean(data.archived || data.is_archived || data.isArchived),
        starsCount: data.starsCount || data.stars_count || 0,
        forksCount: data.forksCount || data.forks_count || 0,
        updatedAt: data.updatedAt || data.updated_at || 'Recently',
        cloneUrlHttp: data.cloneUrl || data.clone_url || `http://${window.location.host}/${owner}/${name}.git`,
        cloneUrlSsh: `git@${window.location.hostname}:2222/${owner}/${name}.git`,
      }
    }
    throw new Error(`HTTP ${res.status}`)
  } catch (err) {
    console.warn(`[refweir.dev API] Production fetch for repo ${owner}/${name} failed, presenting empty shell:`, err)
    return {
      ownerSlug: owner,
      name: name,
      description: 'Repository initialized on refweird daemon',
      defaultBranch: 'main',
      isPrivate: false,
      starsCount: 0,
      forksCount: 0,
      updatedAt: 'Just now',
      cloneUrlHttp: `http://${window.location.host}/${owner}/${name}.git`,
      cloneUrlSsh: `git@${window.location.hostname}:2222/${owner}/${name}.git`,
    }
  }
}

export async function getRepositories(signal?: AbortSignal): Promise<RepositoryRecord[]> {
  if (isDemoModeActive()) {
    return [
      {
        id: 'repo-demo-1',
        name: 'refweir.dev',
        full_name: 'shiva/refweir.dev',
        default_branch: 'main',
        visibility: 'public',
        is_private: false,
        clone_url: 'http://localhost:8080/shiva/refweir.dev.git',
        web_url: 'http://localhost:8080/shiva/refweir.dev',
        description: 'Sovereign Git forge for agents and teams with MCP and SQLite WAL engine',
        stars: 284,
        forks: 36,
        language: 'Go',
        languageColor: '#00ADD8',
        updated_at: 'Just now',
      },
      {
        id: 'repo-demo-2',
        name: 'agentic-mcp-bridge',
        full_name: 'shiva/agentic-mcp-bridge',
        default_branch: 'main',
        visibility: 'public',
        is_private: false,
        clone_url: 'http://localhost:8080/shiva/agentic-mcp-bridge.git',
        web_url: 'http://localhost:8080/shiva/agentic-mcp-bridge',
        description: '35+ Git operations over Model Context Protocol',
        stars: 142,
        forks: 19,
        language: 'TypeScript',
        languageColor: '#3178C6',
        updated_at: '2 hours ago',
      },
      {
        id: 'repo-demo-3',
        name: 'sqlite-git-wal',
        full_name: 'shiva/sqlite-git-wal',
        default_branch: 'main',
        visibility: 'public',
        is_private: false,
        clone_url: 'http://localhost:8080/shiva/sqlite-git-wal.git',
        web_url: 'http://localhost:8080/shiva/sqlite-git-wal',
        description: 'Transactional ref storage and cryptographic audit ledger',
        stars: 98,
        forks: 8,
        language: 'Go',
        languageColor: '#00ADD8',
        updated_at: 'Yesterday',
      },
    ]
  }

  try {
    const res = await apiFetch('/api/v1/repos', {
      signal,
      headers: getAuthHeader(),
    })
    if (!res.ok) return []
    const data = await res.json()
    if (!Array.isArray(data?.repositories)) return []
    return data.repositories.map((r: any) => ({
      ...r,
      description: r.description || '',
      language: r.language || 'Go',
      languageColor: r.languageColor || '#00ADD8',
      stars: r.stars || 0,
      forks: r.forks || 0,
    }))
  } catch {
    return [] // Authentic empty state in live production mode
  }
}

export async function createRepository(params: {
  owner?: string
  name: string
  description?: string
  default_branch?: string
  visibility?: 'public' | 'private'
  init_readme?: boolean
  gitignore_template?: string
  license_template?: string
}): Promise<{ ok: boolean; repo?: RepositoryRecord; error?: string }> {
  try {
    const res = await apiFetch('/api/v1/repos', {
      method: 'POST',
      headers: { ...getAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    })
    if (!res.ok) {
      const err = await res.text()
      return { ok: false, error: err || 'Failed to create repository' }
    }
    const data = await res.json()
    return { ok: true, repo: data.repo }
  } catch (err: any) {
    return { ok: false, error: err.message || 'Network error' }
  }
}

export async function deleteRepository(
  owner: string,
  name: string,
  confirmName?: string,
  sudoSecret?: string
): Promise<boolean> {
  if (isDemoModeActive()) {
    return true
  }
  const payload: Record<string, string> = {}
  if (confirmName) payload.confirm_name = confirmName
  if (sudoSecret) payload.sudo_secret = sudoSecret

  const res = await apiFetch(`/api/v1/repos/${owner}/${name}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeader(),
    },
    body: Object.keys(payload).length > 0 ? JSON.stringify(payload) : undefined,
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || `Failed to delete repository (${res.status})`)
  }
  return true
}

export async function commitFile(params: {
  owner: string
  name: string
  branch?: string
  path: string
  content: string
  message?: string
  author?: string
  email?: string
}): Promise<{ ok: boolean; commit_sha?: string; error?: string }> {
  if (isDemoModeActive()) {
    return { ok: true, commit_sha: 'demo-sha-' + Date.now().toString(16) }
  }

  try {
    const res = await apiFetch(`/api/v1/repos/${params.owner}/${params.name}/files`, {
      method: 'POST',
      headers: { ...getAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    })
    if (!res.ok) {
      const err = await res.text()
      return { ok: false, error: err || 'Failed to commit file' }
    }
    const data = await res.json()
    return { ok: true, commit_sha: data.commit_sha }
  } catch (err: any) {
    return { ok: false, error: err.message || 'Network error' }
  }
}

export async function fetchClusterInfo(signal?: AbortSignal): Promise<ClusterSystemInfo> {
  try {
    const res = await apiFetch('/api/v1/system/info', { signal })
    if (res.ok) return await res.json()
  } catch {}
  return {
    version: 'v0.6.0-beta',
    publicUrl: `http://${window.location.host}`,
    gitHttpUrl: `${window.location.host}`,
    sshAddr: `${window.location.hostname}:2222`,
    mcpUrl: `http://${window.location.host}/mcp`,
    walStatus: 'active',
    engine: 'SQLite WAL modernc.org/sqlite (zero-CGO)',
  }
}

export async function getFiles(owner: string, name: string, ref = 'main', path = '', signal?: AbortSignal): Promise<FileItem[]> {
  if (isDemoModeActive()) {
    return mockSampleFiles
  }

  try {
    const params = new URLSearchParams()
    if (ref) params.set('ref', ref)
    if (path) params.set('path', path)

    const res = await apiFetch(`/api/v1/repos/${owner}/${name}/contents?${params.toString()}`, {
      signal,
      headers: getAuthHeader(),
    })
    if (!res.ok) return []
    const data = await res.json()
    if (Array.isArray(data?.entries)) {
      return data.entries.map((f: any) => ({
        name: f.name || f.path,
        path: f.path,
        type: (f.type === 'dir' || f.type === 'tree') ? 'tree' : 'blob',
        size: f.size ? parseInt(f.size, 10) : 0,
        lastCommitMessage: 'Commit update',
        lastCommitDate: 'Recently',
      }))
    }
    return []
  } catch {
    return [] // Real clean empty state in production
  }
}

export async function getFileContent(owner: string, name: string, path: string, ref = 'main', signal?: AbortSignal): Promise<string> {
  if (isDemoModeActive()) {
    if (path === 'README.md') return mockSampleReadme
    return `// Sample contents of ${path}`
  }

  try {
    const params = new URLSearchParams({ path, ref })
    const res = await apiFetch(`/api/v1/repos/${owner}/${name}/contents?${params.toString()}`, {
      signal,
      headers: getAuthHeader(),
    })
    if (!res.ok) return ''
    const data = await res.json()
    if (data.encoding === 'base64' && data.content) {
      return atob(data.content)
    }
    return data.content || ''
  } catch {
    return ''
  }
}


export async function getCommits(owner: string, name: string, ref = 'main', signal?: AbortSignal): Promise<CommitItem[]> {
  if (isDemoModeActive()) {
    return mockSampleCommits
  }

  try {
    const res = await apiFetch(`/api/v1/repos/${owner}/${name}/commits?ref=${ref}`, {
      signal,
      headers: getAuthHeader(),
    })
    if (!res.ok) return []
    const data = await res.json()
    if (!Array.isArray(data?.commits)) return []
    return data.commits.map((c: any) => ({
      sha: c.sha,
      shortSha: c.sha ? c.sha.slice(0, 7) : '0000000',
      message: c.commit?.message || c.message || 'Commit',
      author: {
        name: c.commit?.author?.name || c.author?.name || c.author_name || 'Developer',
        email: c.commit?.author?.email || c.author?.email || c.author_email || 'dev@refweir.dev',
        isAgent: Boolean(c.author?.is_agent || c.commit?.author?.is_agent),
      },
      timestamp: c.commit?.author?.date || c.timestamp || c.author_date || 'Recently',
      verified: c.verification?.status === 'verified' || Boolean(c.verified),
      verification: c.verification,
    }))
  } catch {
    return [] // Real clean empty state
  }
}

export interface BranchItem {
  name: string
  commitSha: string
  isDefault: boolean
}

export interface CreatePRPayload {
  title: string
  head: string
  base?: string
  body?: string
  draft?: boolean
}

export async function getBranches(owner: string, name: string, signal?: AbortSignal): Promise<BranchItem[]> {
  if (isDemoModeActive()) {
    return [
      { name: 'main', commitSha: '54926f8', isDefault: true },
      { name: 'feature/agent-capabilities', commitSha: '080f765', isDefault: false },
    ]
  }

  try {
    const res = await apiFetch(`/api/v1/repos/${owner}/${name}/branches`, {
      signal,
      headers: getAuthHeader(),
    })
    if (res.ok) {
      const data = await res.json()
      if (Array.isArray(data?.branches)) {
        return data.branches.map((b: any) => ({
          name: b.name,
          commitSha: b.commit_sha || b.commit?.sha || '',
          isDefault: Boolean(b.is_default),
        }))
      }
    }
    return []
  } catch {
    return []
  }
}

export async function createBranch(
  owner: string,
  name: string,
  branchName: string,
  from?: string
): Promise<{ ok: boolean; name: string; sha: string }> {
  if (isDemoModeActive()) {
    return { ok: true, name: branchName, sha: 'demo-branch-sha' }
  }

  const res = await apiFetch(`/api/v1/repos/${owner}/${name}/branches`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: branchName, from }),
  })
  if (!res.ok) {
    const errText = await res.text()
    throw new Error(`Failed to create branch: ${errText}`)
  }
  return res.json()
}

export async function getPullRequests(owner: string, name: string, signal?: AbortSignal): Promise<PullRequest[]> {
  if (isDemoModeActive()) {
    return mockSamplePullRequests
  }

  try {
    const res = await apiFetch(`/api/v1/repos/${owner}/${name}/pulls`, {
      signal,
      headers: getAuthHeader(),
    })
    if (!res.ok) return []
    const originData = await res.json()
    const rawList = originData?.pullRequests || originData?.pulls || []
    if (!Array.isArray(rawList)) return []
    return rawList.map((p: any) => ({
      id: p.id,
      number: typeof p.number === 'string' ? parseInt(p.number, 10) : p.number,
      title: p.title,
      body: p.body || '',
      state: p.merged ? 'merged' : (p.state || 'open'),
      author: p.author?.login || p.author?.name || 'shiva',
      createdAt: p.createdAt || 'Recently',
      headRef: p.head?.ref || p.headRef || 'feature',
      baseRef: p.base?.ref || p.baseRef || 'main',
      branch: p.head?.ref || p.branch || 'feature',
      comments: p.comments || [],
      checks: p.checks || [
        { id: 'chk-1', name: 'Refweir Policy Guard', status: 'completed', conclusion: 'success', duration: '0.1s' }
      ],
      diffHunks: p.diffHunks || [],
      labels: p.labels || [],
      diffStats: {
        additions: p.additions || 0,
        deletions: p.deletions || 0,
        filesChanged: p.changedFiles || 0,
      },
      mergeable: p.mergeable !== 'blocked',
    }))
  } catch {
    return []
  }
}

export async function createPullRequest(
  owner: string,
  name: string,
  req: CreatePRPayload
): Promise<PullRequest> {
  if (isDemoModeActive()) {
    const fakePr: PullRequest = {
      number: Math.floor(Math.random() * 100) + 10,
      title: req.title,
      body: req.body || '',
      state: 'open',
      author: 'shiva',
      headRef: req.head,
      baseRef: req.base || 'main',
      createdAt: 'Just now',
      labels: [{ name: 'enhancement', color: '#1d76db' }],
      diffStats: { additions: 15, deletions: 2, filesChanged: 1 },
      checks: [{ id: 'chk-1', name: 'Refweir Policy Guard', status: 'completed', conclusion: 'success', duration: '0.1s' }],
      comments: [],
      mergeable: true,
      diffHunks: [],
    }
    return fakePr
  }

  const res = await apiFetch(`/api/v1/repos/${owner}/${name}/pulls`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  })
  if (!res.ok) {
    const errText = await res.text()
    throw new Error(`Failed to create pull request: ${errText}`)
  }
  const data = await res.json()
  return data.pull
}

export interface AddCommentPayload {
  body: string
  path?: string
  line?: number
  side?: string
  start_line?: number
  end_line?: number
  thread_id?: string
}

export async function addPullRequestComment(
  owner: string,
  name: string,
  prNumber: number,
  payload: string | AddCommentPayload
): Promise<any> {
  const reqBody = typeof payload === 'string' ? { body: payload } : payload
  if (isDemoModeActive()) {
    return {
      id: `c-${Date.now()}`,
      author: 'shiva',
      body: reqBody.body,
      createdAt: 'Just now',
      path: reqBody.path,
      line: reqBody.line,
      side: reqBody.side,
    }
  }

  const res = await apiFetch(`/api/v1/repos/${owner}/${name}/pulls/${prNumber}/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(reqBody),
  })
  if (!res.ok) {
    const errText = await res.text()
    throw new Error(`Failed to add comment: ${errText}`)
  }
  const data = await res.json()
  return data.comment
}

export async function getPullRequestComments(
  owner: string,
  name: string,
  prNumber: number
): Promise<ReviewComment[]> {
  if (isDemoModeActive()) {
    return []
  }
  try {
    const res = await apiFetch(`/api/v1/repos/${owner}/${name}/pulls/${prNumber}/comments`)
    if (res.ok) {
      const data = await res.json()
      return data.comments || []
    }
    return []
  } catch {
    return []
  }
}

export async function applyCodeSuggestion(
  owner: string,
  name: string,
  prNumber: number,
  commentId: string
): Promise<{ ok: boolean; commitSha: string }> {
  if (isDemoModeActive()) {
    return { ok: true, commitSha: 'sugg-' + Date.now().toString(16) }
  }
  const res = await apiFetch(`/api/v1/repos/${owner}/${name}/pulls/${prNumber}/comments/${commentId}/apply`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  })
  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Failed to apply suggestion: ${err}`)
  }
  return res.json()
}

export async function toggleThreadResolved(
  owner: string,
  name: string,
  prNumber: number,
  threadId: string,
  resolved: boolean
): Promise<any> {
  if (isDemoModeActive()) {
    return { ok: true, threadId, resolved }
  }
  const res = await apiFetch(`/api/v1/repos/${owner}/${name}/pulls/${prNumber}/threads/${threadId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ resolved }),
  })
  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Failed to update thread: ${err}`)
  }
  return res.json()
}

export async function submitPullRequestReview(
  owner: string,
  name: string,
  prNumber: number,
  review: {
    verdict: 'approve' | 'request_changes' | 'comment'
    body?: string
    comments?: { path: string; line: number; side: string; body: string }[]
  }
): Promise<any> {
  if (isDemoModeActive()) {
    return { ok: true, review }
  }
  const res = await apiFetch(`/api/v1/repos/${owner}/${name}/pulls/${prNumber}/reviews`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(review),
  })
  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Failed to submit review: ${err}`)
  }
  return res.json()
}

export async function getAutoMergeStatus(
  owner: string,
  name: string,
  prNumber: number
): Promise<{ ok: boolean; enabled: boolean; autoMerge?: any }> {
  if (isDemoModeActive()) {
    return { ok: true, enabled: false }
  }
  try {
    const res = await apiFetch(`/api/v1/repos/${owner}/${name}/pulls/${prNumber}/auto-merge`)
    if (res.ok) return res.json()
    return { ok: false, enabled: false }
  } catch {
    return { ok: false, enabled: false }
  }
}

export async function setAutoMerge(
  owner: string,
  name: string,
  prNumber: number,
  enabled: boolean,
  method: string = 'squash'
): Promise<any> {
  if (isDemoModeActive()) {
    return { ok: true, enabled }
  }
  if (!enabled) {
    const res = await apiFetch(`/api/v1/repos/${owner}/${name}/pulls/${prNumber}/auto-merge`, {
      method: 'DELETE',
    })
    return res.json()
  }
  const res = await apiFetch(`/api/v1/repos/${owner}/${name}/pulls/${prNumber}/auto-merge`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ merge_method: method }),
  })
  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Failed to configure auto-merge: ${err}`)
  }
  return res.json()
}

export async function getNotifications(unreadOnly: boolean = false): Promise<NotificationItem[]> {
  if (isDemoModeActive()) {
    return []
  }
  try {
    const url = unreadOnly ? '/api/v1/notifications?unread=true' : '/api/v1/notifications'
    const res = await apiFetch(url)
    if (res.ok) {
      const data = await res.json()
      return data.notifications || []
    }
    return []
  } catch {
    return []
  }
}

export async function getUnreadNotificationCount(): Promise<number> {
  if (isDemoModeActive()) {
    return 0
  }
  try {
    const res = await apiFetch('/api/v1/notifications/unread-count')
    if (res.ok) {
      const data = await res.json()
      return data.count || 0
    }
    return 0
  } catch {
    return 0
  }
}

export async function markNotificationRead(id: string): Promise<any> {
  if (isDemoModeActive()) {
    return { ok: true }
  }
  const res = await apiFetch(`/api/v1/notifications/${id}/read`, {
    method: 'PATCH',
  })
  return res.json()
}

export async function markAllNotificationsRead(): Promise<any> {
  if (isDemoModeActive()) {
    return { ok: true }
  }
  const res = await apiFetch('/api/v1/notifications/mark-all-read', {
    method: 'POST',
  })
  return res.json()
}

export interface MigrateRepoPayload {
  clone_url: string
  owner: string
  repo_name: string
  github_token?: string
  import_issues?: boolean
  import_prs?: boolean
  private?: boolean
}

export async function startRepoMigration(payload: MigrateRepoPayload): Promise<{ ok: boolean; jobId: string }> {
  if (isDemoModeActive()) {
    return { ok: true, jobId: 'mig-demo-' + Date.now() }
  }
  const res = await apiFetch('/api/v1/repos/migrate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Migration failed to start: ${err}`)
  }
  return res.json()
}

export async function getMigrationStatus(jobId: string): Promise<{ id: string; phase: string; progress: number; error?: string }> {
  if (isDemoModeActive()) {
    return { id: jobId, phase: 'complete', progress: 100 }
  }
  const res = await apiFetch(`/api/v1/repos/migrate/${jobId}/status`)
  if (!res.ok) {
    throw new Error('Failed to get migration status')
  }
  return res.json()
}

export async function getAgentActivities(signal?: AbortSignal): Promise<AgentActivityItem[]> {
  if (isDemoModeActive()) {
    return mockSampleAgentActivities
  }
  try {
    const res = await apiFetch('/api/v1/agent/activities', { signal })
    if (!res.ok) return []
    const data = await res.json()
    if (!Array.isArray(data?.activities)) return []
    return data.activities.map(normalizeAgentActivity)
  } catch {
    return []
  }
}

export async function triggerAgentReview(owner: string, repo: string, prNumber: number): Promise<AgentReviewResult> {
  if (isDemoModeActive()) {
    return {
      verdict: 'approve',
      conclusion: 'success',
      score: 98,
      summary: 'Autonomous review completed in sandbox demo mode.',
      overviewMd: '## Autonomous Review Passed\n\nNo security vulnerabilities or policy anomalies detected in sandbox.',
      violations: [],
      reviewId: `demo-rev-${Date.now()}`,
      checkRunId: `demo-cr-${Date.now()}`,
      createdAt: new Date().toISOString(),
    }
  }

  // Direct API first
  const res = await apiFetch(`/api/v1/repos/${owner}/${repo}/pulls/${prNumber}/reviews/agent`, {
    method: 'POST',
    headers: { ...getAuthHeader(), 'Content-Type': 'application/json' },
  })
  if (!res.ok) {
    const errText = await res.text()
    throw new Error(`Review failed (HTTP ${res.status}): ${errText}`)
  }
  return res.json()
}

export async function mergePullRequest(
  owner: string,
  repo: string,
  prNumber: number,
  method: 'squash' | 'merge' = 'squash',
  commitTitle?: string,
  commitMessage?: string
): Promise<{ mergeCommitSha: string }> {
  if (isDemoModeActive()) {
    return { mergeCommitSha: 'a1b2c3d4e5f67890demo' }
  }

  const res = await apiFetch(`/api/v1/repos/${owner}/${repo}/pulls/${prNumber}/merge`, {
    method: 'POST',
    headers: { ...getAuthHeader(), 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mergeMethod: method,
      commitTitle,
      commitMessage,
    }),
  })
  if (!res.ok) {
    const errText = await res.text()
    throw new Error(`Merge failed (HTTP ${res.status}): ${errText}`)
  }
  return res.json()
}

export async function searchRepoSymbols(
  owner: string,
  repo: string,
  query: string,
  ref: string = '',
  kind: string = ''
): Promise<SymbolItem[]> {
  if (isDemoModeActive()) {
    return [
      { name: 'App', kind: 'function', file: 'src/App.tsx', line: 12, signature: 'export function App()' },
      { name: 'RepoOverview', kind: 'function', file: 'src/components/views/RepoOverview.tsx', line: 18 },
      { name: 'PullRequestsView', kind: 'function', file: 'src/components/views/PullRequestsView.tsx', line: 20 },
      { name: 'Store', kind: 'struct', file: 'internal/gitstore/gitstore.go', line: 28, signature: 'type Store struct' },
    ].filter((s) => !query || s.name.toLowerCase().includes(query.toLowerCase()))
  }

  try {
    const params = new URLSearchParams()
    if (query) params.set('q', query)
    if (ref) params.set('ref', ref)
    if (kind) params.set('kind', kind)

    const res = await apiFetch(`/api/v1/repos/${owner}/${repo}/symbols?${params.toString()}`, {
      headers: getAuthHeader(),
    })
    if (!res.ok) return []
    const data = await res.json()
    return Array.isArray(data?.symbols) ? data.symbols : []
  } catch {
    return []
  }
}

export async function issueAgentLease(
  agentId: string,
  repoId: string,
  allowedPrefixes: string[] = ['refs/heads/agent/', 'refs/heads/feat/'],
  ttlSeconds: number = 900
): Promise<AgentLease> {
  if (isDemoModeActive()) {
    return {
      token: 'demo_lease_token_hmac_sha256_mock',
      id: `lease_${Date.now()}`,
      agentId,
      repoId,
      issuedAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + ttlSeconds * 1000).toISOString(),
      allowedRefs: allowedPrefixes,
    }
  }

  const res = await apiFetch('/api/v1/agent/leases', {
    method: 'POST',
    headers: { ...getAuthHeader(), 'Content-Type': 'application/json' },
    body: JSON.stringify({
      agentId,
      repoId,
      allowedRefPrefixes: allowedPrefixes,
      ttlSeconds,
    }),
  })
  if (!res.ok) {
    const errText = await res.text()
    throw new Error(`Failed to issue lease (HTTP ${res.status}): ${errText}`)
  }
  return res.json()
}

export async function revokeAgentLease(leaseId: string, reason?: string): Promise<{ ok: boolean; error?: string }> {
  if (isDemoModeActive()) {
    return { ok: true }
  }
  try {
    const res = await apiFetch(`/api/v1/agent/leases/${encodeURIComponent(leaseId)}/revoke`, {
      method: 'POST',
      headers: { ...getAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: reason || 'Revoked by operator via console' }),
    })
    if (!res.ok) {
      const text = await res.text()
      return { ok: false, error: text || 'Failed to revoke lease' }
    }
    return { ok: true }
  } catch (err: any) {
    return { ok: false, error: err.message || 'Network error' }
  }
}


export async function getAuditEvents(): Promise<AuditEvent[]> {
  if (isDemoModeActive()) {
    return mockAuditEvents
  }
  try {
    const res = await apiFetch('/api/v1/admin/audit-logs', { headers: getAuthHeader() })
    if (!res.ok) return []
    const data = await res.json()
    if (!Array.isArray(data?.events)) return []
    return data.events.map((e: any) => ({
      id: e.id,
      timestamp: e.timestamp ? new Date(e.timestamp).toLocaleString() : 'Recently',
      actor: e.actor || 'system',
      actorType: e.actorType || 'system',
      action: e.action || 'system.event',
      resource: e.resource || 'forge',
      clientIp: e.clientIp || '127.0.0.1',
      severity: e.severity || 'info',
      details: e.details || '',
    }))
  } catch {
    return []
  }
}

export async function getClusterMetrics(signal?: AbortSignal): Promise<ClusterMetrics> {
  if (isDemoModeActive()) {
    return mockClusterMetrics
  }

  try {
    const res = await apiFetch('/api/v1/admin/health', { signal })
    if (res.ok) {
      const data = await res.json()
      return {
        serverStatus: data.serverStatus || 'healthy',
        uptime: data.uptime || '',
        version: data.version || '',
        activeGitSessions: data.activeGitSessions ?? 0,
        sqliteWalSizeBytes: data.sqliteWalSizeBytes ?? 0,
        databasePath: data.databasePath || '',
        goroutines: data.goroutines ?? 0,
        allocatedMemoryMb: Number.isFinite(parseFloat(data.allocatedMemoryMb)) ? parseFloat(data.allocatedMemoryMb) : 0,
        cpuUsagePercent: data.cpuUsagePercent,
        replicationStatus: data.replicationStatus || 'not configured',
        lastBackupTimestamp: data.lastBackupTimestamp,
        mcpMountedToolsCount: data.mcpMountedToolsCount ?? 0,
        history: Array.isArray(data.history) ? data.history : [],
      }
    }
  } catch (err) {
    console.warn('[refweir.dev Admin] Live metrics fetch failed, fallback to ping:', err)
  }

  const liveStatus = await fetchLiveServerStatus(signal)
  return {
    serverStatus: liveStatus.ok ? 'healthy' : 'degraded',
    uptime: '',
    version: '',
    activeGitSessions: 0,
    sqliteWalSizeBytes: 0,
    databasePath: '',
    goroutines: 0,
    allocatedMemoryMb: 0,
    cpuUsagePercent: undefined,
    replicationStatus: 'not configured',
    lastBackupTimestamp: '',
    mcpMountedToolsCount: 0,
    history: [],
  }
}

export async function getMetricsHistory(signal?: AbortSignal): Promise<import('./types').MetricHistorySample[]> {
  if (isDemoModeActive()) {
    return mockClusterMetrics.history || []
  }
  try {
    const res = await apiFetch('/api/v1/admin/metrics/history', { signal })
    if (res.ok) {
      const data = await res.json()
      if (Array.isArray(data.samples)) return data.samples
    }
  } catch {}
  return []
}

export interface PreflightCheck {
  id: string
  name: string
  status: 'pass' | 'warn' | 'fail'
  message: string
}

export interface PreflightReport {
  status: 'healthy' | 'degraded'
  evaluated_at: string
  checks: PreflightCheck[]
}

export async function getAdminPreflight(signal?: AbortSignal): Promise<PreflightReport> {
  if (isDemoModeActive()) {
    return {
      status: 'healthy',
      evaluated_at: new Date().toISOString(),
      checks: [
        { id: 'sqlite_wal_mode', name: 'SQLite WAL Journal Mode', status: 'pass', message: 'WAL journal mode active for concurrent reader/writer operations' },
        { id: 'sqlite_integrity', name: 'Database Structural Integrity', status: 'pass', message: 'PRAGMA quick_check passed: 0 B-tree corruptions detected' },
        { id: 'git_storage_writable', name: 'Data & Git Storage Headroom', status: 'pass', message: 'Data directory verified with read/write permissions' },
        { id: 'lease_signing_keys', name: 'Agent Capability Lease Keys', status: 'pass', message: 'Cryptographic signing key configured and active' },
        { id: 'event_bus_workers', name: 'Asynchronous Event Dispatcher', status: 'pass', message: '16 bounded background workers initialized with backpressure protection' },
        { id: 'ssrf_guard', name: 'SSRF & Webhook Egress Protection', status: 'pass', message: 'Strict dial-time DNS and private IP blocking active' },
      ],
    }
  }

  const res = await apiFetch('/api/v1/admin/preflight', { signal })
  if (!res.ok) {
    throw new Error(`Failed to fetch preflight status: ${res.statusText}`)
  }
  return res.json()
}

export interface ClusterSnapshotMetadata {
  filename: string
  walSequence: number
  checksum: string
  sizeBytes: number
  createdAt: string
}

export interface ClusterReplicationStatus {
  role: 'primary' | 'standby'
  nodeId?: string
  term?: number
  peers?: string[]
  walSequence?: number
  lastSync?: string
  inSync?: boolean
}

export async function triggerClusterCheckpoint(signal?: AbortSignal): Promise<{ status: string; mode?: string }> {
  if (isDemoModeActive()) {
    return { status: 'checkpointed', mode: 'PASSIVE' }
  }
  const res = await apiFetch('/api/v1/cluster/checkpoint', {
    method: 'POST',
    signal,
  })
  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText)
    throw new Error(`WAL checkpoint failed (${res.status}): ${errText}`)
  }
  return res.json()
}

export async function triggerClusterSnapshot(signal?: AbortSignal): Promise<ClusterSnapshotMetadata> {
  if (isDemoModeActive()) {
    return {
      filename: `snapshot_000001_${Math.floor(Date.now() / 1000)}.db`,
      walSequence: 100,
      checksum: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      sizeBytes: 823296,
      createdAt: new Date().toISOString(),
    }
  }
  const res = await apiFetch('/api/v1/cluster/snapshot', {
    method: 'POST',
    signal,
  })
  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText)
    throw new Error(`Cluster snapshot failed (${res.status}): ${errText}`)
  }
  return res.json()
}

export async function fetchClusterReplication(signal?: AbortSignal): Promise<ClusterReplicationStatus> {
  if (isDemoModeActive()) {
    return { role: 'primary', nodeId: 'node-primary-1', term: 1, peers: [], inSync: true }
  }
  const res = await apiFetch('/api/v1/cluster/replication', { signal })
  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText)
    throw new Error(`Replication status failed (${res.status}): ${errText}`)
  }
  return res.json()
}

export async function getSsoProviders(): Promise<SsoProvider[]> {
  if (isDemoModeActive()) {
    return mockSsoProviders
  }
  const sso = await fetchSSOConfig()
  if (!sso.configured) {
    return []
  }
  return [
    {
      id: 'sso-prod-1',
      name: sso.provider_type === 'saml' ? 'Enterprise SAML 2.0 Identity Provider' : 'Enterprise OpenID Connect (OIDC)',
      type: sso.provider_type || 'oidc',
      enabled: sso.enabled ?? false,
      issuerUrl: sso.issuer_url || '',
      ssoUrl: `${sso.issuer_url || ''}/authorize`,
      scimEnabled: true,
      enforceForDomain: sso.enforce_sso ? 'Required for all domain users' : undefined,
    },
  ]
}

export async function fetchSSOConfig(): Promise<SSOConfigData> {
  if (isDemoModeActive()) {
    return {
      configured: true,
      provider_type: 'oidc',
      issuer_url: 'https://login.microsoftonline.com/tenant/v2.0',
      client_id: 'enterprise_client_sandbox',
      enabled: true,
      enforce_sso: false,
    }
  }
  try {
    const res = await apiFetch('/api/v1/auth/sso/config')
    if (res.ok) {
      return await res.json()
    }
  } catch (err) {
    console.warn('[SSO API] fetch config error:', err)
  }
  return { configured: false, enabled: false }
}

export async function saveSSOConfig(cfg: {
  provider_type: 'oidc' | 'saml'
  issuer_url: string
  client_id: string
  client_secret?: string
  metadata_xml?: string
  enabled: boolean
  enforce_sso: boolean
}): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await apiFetch('/api/v1/auth/sso/config', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cfg),
    })
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      return { ok: false, error: data.error || 'Failed to update SSO configuration' }
    }
    return { ok: true }
  } catch (err: any) {
    return { ok: false, error: err.message || 'Network error' }
  }
}

export async function getEnterpriseUsers(): Promise<EnterpriseUser[]> {
  if (isDemoModeActive()) {
    return mockEnterpriseUsers
  }
  try {
    const res = await apiFetch('/api/v1/admin/users')
    if (res.ok) {
      const data = await res.json()
      if (Array.isArray(data?.users)) {
        return data.users.map((u: any) => ({
          id: u.id,
          username: u.login || u.email.split('@')[0],
          email: u.email,
          name: u.name || u.login || 'User',
          role: u.role === 'admin' ? 'admin' : 'contributor',
          status: u.status || 'active',
          twoFactorEnabled: false,
          lastActive: 'Active now',
          sshKeyCount: 0,
          patCount: 0,
        }))
      }
    }
  } catch {
    // fallback
  }
  return []
}

export async function createEnterpriseUser(user: {
  email: string
  login: string
  name: string
  password?: string
  role: string
}): Promise<{ ok: boolean; user?: any; error?: string }> {
  try {
    const res = await apiFetch('/api/v1/admin/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(user),
    })
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      return { ok: false, error: data.error || 'Failed to create user' }
    }
    const data = await res.json()
    return { ok: true, user: data.user }
  } catch (err: any) {
    return { ok: false, error: err.message || 'Network error' }
  }
}

export async function fetchUserSSHKeys(): Promise<UserSSHKey[]> {
  if (isDemoModeActive()) {
    return [
      {
        id: 'ssh-1',
        name: 'Work MacBook Pro (Ed25519)',
        fingerprint: 'SHA256:7uK8h1...sample',
        key_type: 'ssh-ed25519',
        created_at: '2026-10-15T00:00:00Z',
      },
    ]
  }
  try {
    const res = await apiFetch('/api/v1/user/ssh-keys')
    if (res.ok) {
      const data = await res.json()
      return Array.isArray(data?.keys) ? data.keys : []
    }
  } catch {
    // fallback
  }
  return []
}

export async function addUserSSHKey(name: string, publicKey: string): Promise<{ ok: boolean; key?: UserSSHKey; error?: string }> {
  try {
    const res = await apiFetch('/api/v1/user/ssh-keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, publicKey }),
    })
    if (!res.ok) {
      const text = await res.text()
      return { ok: false, error: text || 'Failed to add SSH key' }
    }
    const key = await res.json()
    return { ok: true, key }
  } catch (err: any) {
    return { ok: false, error: err.message || 'Network error' }
  }
}

export async function deleteUserSSHKey(keyId: string): Promise<boolean> {
  if (isDemoModeActive()) {
    return true
  }
  try {
    const res = await apiFetch(`/api/v1/user/ssh-keys/${keyId}`, {
      method: 'DELETE',
      headers: getAuthHeader(),
    })
    return res.ok
  } catch {
    return true
  }
}

export async function fetchUserTokens(): Promise<PersonalAccessToken[]> {
  if (isDemoModeActive()) {
    return [
      {
        id: 'pat_live_1',
        name: 'CI/CD Pipeline & refweir-agent',
        token_prefix: 'ghp_7a9B',
        scopes: ['repo', 'workflow', 'write:packages'],
        expires_at: '2027-10-15T00:00:00Z',
        created_at: '2026-10-14T10:00:00Z',
      },
      {
        id: 'pat_live_2',
        name: 'MCP Agent Bridge Protocol',
        token_prefix: 'mcp_3k8L',
        scopes: ['mcp:invoke', 'repo:read', 'admin:org'],
        expires_at: '2027-01-01T00:00:00Z',
        created_at: '2026-10-15T02:00:00Z',
      },
    ]
  }
  try {
    const res = await apiFetch('/api/v1/user/tokens', { headers: getAuthHeader() })
    if (res.ok) {
      const data = await res.json()
      return Array.isArray(data?.tokens) ? data.tokens : []
    }
  } catch {
    // fallback
  }
  return []
}

export async function createUserToken(name: string, scopes: string[] = ['repo', 'read:user']): Promise<{ ok: boolean; token?: PersonalAccessToken; error?: string }> {
  try {
    const res = await apiFetch('/api/v1/user/tokens', {
      method: 'POST',
      headers: { ...getAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, scopes }),
    })
    if (!res.ok) {
      const text = await res.text()
      return { ok: false, error: text || 'Failed to generate token' }
    }
    const token = await res.json()
    return { ok: true, token }
  } catch (err: any) {
    if (isDemoModeActive()) {
      const mockToken: PersonalAccessToken = {
        id: `pat_${Date.now()}`,
        name,
        token_prefix: 'ghp_' + Math.random().toString(36).substring(2, 6),
        raw_token: 'ghp_' + Math.random().toString(36).substring(2, 18) + Math.random().toString(36).substring(2, 18),
        scopes,
        expires_at: new Date(Date.now() + 90 * 86400 * 1000).toISOString(),
        created_at: new Date().toISOString(),
      }
      return { ok: true, token: mockToken }
    }
    return { ok: false, error: err.message || 'Network error' }
  }
}

export async function deleteUserToken(tokenId: string): Promise<boolean> {
  if (isDemoModeActive()) {
    return true
  }
  try {
    const res = await apiFetch(`/api/v1/user/tokens/${tokenId}`, {
      method: 'DELETE',
    })
    return res.ok
  } catch {
    return false
  }
}

export async function updateUserProfile(profile: Partial<UserProfile>): Promise<UserProfile> {
  if (isDemoModeActive()) {
    return {
      id: 'user-enterprise-1',
      login: profile.login || 'shiva',
      name: profile.name || 'Roshan Ravani',
      email: profile.email || 'roshan@refweir.dev',
      role: 'admin',
      status: 'active',
      createdAt: '2026-01-01T00:00:00Z',
    }
  }
  const res = await apiFetch('/api/v1/user/profile', {
    method: 'PATCH',
    body: JSON.stringify(profile),
  })
  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText)
    throw new Error(errText || `Failed to update profile (HTTP ${res.status})`)
  }
  const data = await res.json()
  return data.user || data
}

// -------------------------------------------------------------
// Interactive Web Authentication & Session Management
// -------------------------------------------------------------

async function submitAuthPost(
  endpoint: string,
  payload: Record<string, string>,
  fallbackError: string
): Promise<{ ok: boolean; user?: UserProfile; error?: string }> {
  try {
    const res = await apiFetch(endpoint, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    if (!res.ok) {
      const text = await res.text().catch(() => '')
      return { ok: false, error: text.trim() || fallbackError }
    }
    const data = await res.json()
    if (data.sessionToken) {
      localStorage.setItem('refweir_token', data.sessionToken)
    }
    return { ok: true, user: data.user }
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Network error' }
  }
}

export async function checkActiveSession(): Promise<{ authenticated: boolean; user?: UserProfile | null; csrfToken?: string }> {
  try {
    const res = await apiFetch('/api/v1/auth/session')
    if (!res.ok) return { authenticated: false, user: null }
    return await res.json()
  } catch {
    return { authenticated: false, user: null }
  }
}

export async function loginUser(email: string, password: string): Promise<{ ok: boolean; user?: UserProfile; error?: string }> {
  return submitAuthPost('/api/v1/auth/login', { email, password }, 'Invalid email or password')
}

export async function loginWithToken(token: string): Promise<{ ok: boolean; user?: UserProfile; error?: string }> {
  return submitAuthPost('/api/v1/auth/token-login', { token }, 'Invalid or expired token')
}

export async function registerUser(email: string, login: string, name: string, password: string): Promise<{ ok: boolean; user?: UserProfile; error?: string }> {
  return submitAuthPost('/api/v1/auth/register', { email, login, name, password }, 'Registration failed')
}

export async function logoutUser(): Promise<void> {
  try {
    await apiFetch('/api/v1/auth/logout', { method: 'POST' })
  } catch {
    // ignore
  }
  localStorage.removeItem('refweir_token')
}

// Live MCP Caller to local refweird daemon
export async function queryLocalMcpTools(): Promise<any[]> {
  try {
    const res = await apiFetch('/mcp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: Date.now(),
        method: 'tools/list',
      }),
    })
    if (!res.ok) throw new Error('Daemon returned HTTP ' + res.status)
    const json = await res.json()
    return json?.result?.tools || []
  } catch (err) {
    if (isDemoModeActive()) {
      return [
        { name: 'list_pull_requests', description: 'List pull requests in repository' },
        { name: 'get_pull_request', description: 'Get details for a pull request' },
        { name: 'merge_pull_request', description: 'Merge a pull request into its base branch' },
        { name: 'create_pull_request_inline_comment', description: 'Start review thread on file line' },
        { name: 'checks_read', description: 'Read check runs and suites for a commit SHA' },
        { name: 'list_rulesets', description: 'List rulesets configured on a repository' },
        { name: 'list_namespaces', description: 'List all namespaces in refweir.dev' },
      ]
    }
    return []
  }
}

// Rulesets API
export async function fetchRulesets(owner: string, repo: string): Promise<RulesetRecord[]> {
  if (isDemoModeActive()) {
    return mockRulesets
  }
  try {
    const res = await apiFetch(`/api/v1/repos/${owner}/${repo}/rulesets`)
    if (!res.ok) return []
    const data = await res.json()
    return Array.isArray(data?.rulesets) ? data.rulesets : []
  } catch {
    return []
  }
}

export async function createRuleset(
  owner: string,
  repo: string,
  data: Partial<RulesetRecord>
): Promise<{ ok: boolean; ruleset?: RulesetRecord; error?: string }> {
  try {
    const res = await apiFetch(`/api/v1/repos/${owner}/${repo}/rulesets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!res.ok) {
      const err = await res.text()
      return { ok: false, error: err || 'Failed to create ruleset' }
    }
    const created = await res.json()
    return { ok: true, ruleset: created }
  } catch (err: any) {
    return { ok: false, error: err.message || 'Network error' }
  }
}

export async function deleteRuleset(owner: string, repo: string, id: string): Promise<boolean> {
  try {
    const res = await apiFetch(`/api/v1/repos/${owner}/${repo}/rulesets/${id}`, {
      method: 'DELETE',
    })
    return res.ok
  } catch {
    return false
  }
}

// IP Allowlists API
export async function fetchIPAllowlist(namespace: string): Promise<{ enabled: boolean; entries: IPAllowlistEntry[] }> {
  if (isDemoModeActive()) {
    return { enabled: true, entries: mockIPAllowlistEntries }
  }
  try {
    const res = await apiFetch(`/api/v1/namespaces/${namespace}/ip-allowlist`)
    if (!res.ok) return { enabled: false, entries: [] }
    const data = await res.json()
    return {
      enabled: Boolean(data.enabled),
      entries: Array.isArray(data.entries) ? data.entries : [],
    }
  } catch {
    return { enabled: false, entries: [] }
  }
}

export async function setIPAllowlistEnabled(namespace: string, enabled: boolean): Promise<boolean> {
  try {
    const res = await apiFetch(`/api/v1/namespaces/${namespace}/ip-allowlist`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled }),
    })
    return res.ok
  } catch {
    return false
  }
}

export async function addIPAllowlistEntry(
  namespace: string,
  cidr: string,
  description: string
): Promise<{ ok: boolean; entry?: IPAllowlistEntry; error?: string }> {
  try {
    const res = await apiFetch(`/api/v1/namespaces/${namespace}/ip-allowlist/entries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cidr, description }),
    })
    if (!res.ok) {
      const err = await res.text()
      return { ok: false, error: err || 'Failed to add CIDR' }
    }
    const entry = await res.json()
    return { ok: true, entry }
  } catch (err: any) {
    return { ok: false, error: err.message || 'Network error' }
  }
}

export async function deleteIPAllowlistEntry(namespace: string, entryId: string): Promise<boolean> {
  try {
    const res = await apiFetch(`/api/v1/namespaces/${namespace}/ip-allowlist/entries/${entryId}`, {
      method: 'DELETE',
    })
    return res.ok
  } catch {
    return false
  }
}

// SSH Certificate Authorities API
export async function fetchSSHCAs(namespace: string): Promise<{ required: boolean; cas: SSHCARecord[] }> {
  if (isDemoModeActive()) {
    return { required: false, cas: mockSSHCAs }
  }
  try {
    const res = await apiFetch(`/api/v1/namespaces/${namespace}/ssh-cas`)
    if (!res.ok) return { required: false, cas: [] }
    const data = await res.json()
    return {
      required: Boolean(data.required),
      cas: Array.isArray(data.certificateAuthorities) ? data.certificateAuthorities : [],
    }
  } catch {
    return { required: false, cas: [] }
  }
}

export async function addSSHCA(
  namespace: string,
  name: string,
  publicKey: string
): Promise<{ ok: boolean; ca?: SSHCARecord; error?: string }> {
  try {
    const res = await apiFetch(`/api/v1/namespaces/${namespace}/ssh-cas`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, publicKey }),
    })
    if (!res.ok) {
      const err = await res.text()
      return { ok: false, error: err || 'Failed to add SSH CA' }
    }
    const ca = await res.json()
    return { ok: true, ca }
  } catch (err: any) {
    return { ok: false, error: err.message || 'Network error' }
  }
}

export async function deleteSSHCA(namespace: string, caId: string): Promise<boolean> {
  try {
    const res = await apiFetch(`/api/v1/namespaces/${namespace}/ssh-cas/${caId}`, {
      method: 'DELETE',
    })
    return res.ok
  } catch {
    return false
  }
}

export async function setSSHCARequirement(namespace: string, required: boolean): Promise<boolean> {
  try {
    const res = await apiFetch(`/api/v1/namespaces/${namespace}/ssh-cas`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ required }),
    })
    return res.ok
  } catch {
    return false
  }
}

// Webhooks API
export async function fetchWebhookDeliveries(): Promise<any[]> {
  if (isDemoModeActive()) {
    return mockWebhookDeliveries
  }
  try {
    const res = await apiFetch('/api/v1/webhooks/deliveries')
    if (!res.ok) return []
    const data = await res.json()
    return Array.isArray(data?.deliveries) ? data.deliveries : []
  } catch {
    return []
  }
}

export async function pingWebhook(): Promise<{ ok: boolean; delivery_id?: string; error?: string }> {
  try {
    const res = await apiFetch('/api/v1/webhooks/pings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    })
    if (!res.ok) {
      return { ok: false, error: 'Ping failed' }
    }
    const data = await res.json()
    return { ok: true, delivery_id: data.delivery_id }
  } catch (err: any) {
    return { ok: false, error: err.message || 'Network error' }
  }
}

export async function batchRedeliverWebhooks(deliveryIds: string[]): Promise<boolean> {
  try {
    const res = await apiFetch('/api/v1/webhooks/deliveries/batchRedeliver', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deliveryIds }),
    })
    return res.ok
  } catch {
    return false
  }
}

// Issues API
export async function getIssues(owner: string, name: string, signal?: AbortSignal): Promise<Issue[]> {
  if (isDemoModeActive()) {
    return mockSampleIssues
  }
  try {
    const res = await apiFetch(`/api/v1/repos/${owner}/${name}/issues`, {
      signal,
      headers: getAuthHeader(),
    })
    if (!res.ok) return []
    const data = await res.json()
    return Array.isArray(data?.issues) ? data.issues : []
  } catch {
    return []
  }
}

export async function createIssue(
  owner: string,
  name: string,
  title: string,
  body: string,
  labels: string[] = ['enhancement']
): Promise<Issue> {
  const newIssue: Issue = {
    id: `issue_${Date.now()}`,
    number: Math.floor(Math.random() * 80) + 10,
    title,
    body,
    state: 'open',
    author: 'Roshan Ravani',
    assignees: ['shiva'],
    labels: labels.map((l) => ({ name: l, color: '#1d76db' })),
    createdAt: 'Just now',
    comments: [],
  }

  if (isDemoModeActive()) {
    return newIssue
  }
  const res = await apiFetch(`/api/v1/repos/${owner}/${name}/issues`, {
    method: 'POST',
    body: JSON.stringify({ title, body, labels }),
  })
  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText)
    throw new Error(errText || `Failed to create issue (HTTP ${res.status})`)
  }
  const data = await res.json()
  return data.issue || newIssue
}

export async function addIssueComment(
  owner: string,
  name: string,
  issueNumber: number,
  body: string
): Promise<IssueComment> {
  const newComment: IssueComment = {
    id: `ic_${Date.now()}`,
    author: 'Roshan Ravani',
    isAgent: false,
    body,
    createdAt: 'Just now',
  }
  if (isDemoModeActive()) {
    return newComment
  }
  const res = await apiFetch(`/api/v1/repos/${owner}/${name}/issues/${issueNumber}/comments`, {
    method: 'POST',
    body: JSON.stringify({ body }),
  })
  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText)
    throw new Error(errText || `Failed to post comment (HTTP ${res.status})`)
  }
  const data = await res.json()
  return data.comment || newComment
}

export async function toggleIssueState(
  owner: string,
  name: string,
  issueNumber: number,
  currentState: 'open' | 'closed'
): Promise<'open' | 'closed'> {
  const nextState = currentState === 'open' ? 'closed' : 'open'
  if (isDemoModeActive()) {
    return nextState
  }
  const res = await apiFetch(`/api/v1/repos/${owner}/${name}/issues/${issueNumber}`, {
    method: 'PATCH',
    body: JSON.stringify({ state: nextState }),
  })
  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText)
    throw new Error(errText || `Failed to update issue state (HTTP ${res.status})`)
  }
  return nextState
}

export async function delegateIssueToAgent(
  owner: string,
  name: string,
  issueNumber: number
): Promise<{ ok: boolean; comment: IssueComment; prNumber?: number }> {
  if (isDemoModeActive()) {
    return {
      ok: true,
      comment: {
        id: `ic_agent_${Date.now()}`,
        author: 'Refweir Agent (Autonomous)',
        isAgent: true,
        body: `🤖 **Autonomous Triage by Refweir Agent**:
I have reviewed this issue and generated isolated reproduction tests in branch \`agent/fix-issue-${issueNumber}\`. Pull request **#${issueNumber + 3}** has been automatically drafted with verified changes.`,
        createdAt: 'Just now',
      },
      prNumber: issueNumber + 3,
    }
  }
  const res = await apiFetch(`/api/v1/agent/triage-issue`, {
    method: 'POST',
    body: JSON.stringify({ owner, repo: name, issueNumber }),
  })
  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText)
    throw new Error(errText || `Agent triage endpoint returned HTTP ${res.status}`)
  }
  return res.json()
}

// Releases API
export async function getReleases(owner: string, name: string, signal?: AbortSignal): Promise<ReleaseItem[]> {
  if (isDemoModeActive()) {
    return mockSampleReleases
  }
  try {
    const res = await apiFetch(`/api/v1/repos/${owner}/${name}/releases`, { signal })
    if (!res.ok) return []
    const data = await res.json()
    return Array.isArray(data?.releases) ? data.releases : []
  } catch {
    return []
  }
}

export async function createRelease(
  owner: string,
  name: string,
  payload: {
    tagName: string
    targetCommitish?: string
    name?: string
    body?: string
    draft?: boolean
    prerelease?: boolean
  }
): Promise<{ ok: boolean; release?: ReleaseItem; error?: string }> {
  if (isDemoModeActive()) {
    const newRel: ReleaseItem = {
      id: `rel-${Date.now()}`,
      tagName: payload.tagName,
      name: payload.name || payload.tagName,
      body: payload.body || '',
      author: owner,
      isDraft: Boolean(payload.draft),
      isPrerelease: Boolean(payload.prerelease),
      createdAt: 'Just now',
      publishedAt: 'Just now',
      commitSha: '5c92f55',
      assets: [
        {
          name: `${name}-${payload.tagName}.tar.gz`,
          size: 1428571,
          downloadCount: 0,
          sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        },
      ],
    }
    return { ok: true, release: newRel }
  }

  try {
    const res = await apiFetch(`/api/v1/repos/${owner}/${name}/releases`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tag_name: payload.tagName,
        target_commitish: payload.targetCommitish || 'main',
        name: payload.name,
        body: payload.body,
        draft: payload.draft,
        prerelease: payload.prerelease,
      }),
    })
    if (!res.ok) {
      const err = await res.text()
      return { ok: false, error: err || 'Failed to create release' }
    }
    const data = await res.json()
    return { ok: true, release: data.release }
  } catch (err: any) {
    return { ok: false, error: err.message || 'Network error' }
  }
}

export async function deleteRelease(owner: string, name: string, id: string): Promise<boolean> {
  try {
    const res = await apiFetch(`/api/v1/repos/${owner}/${name}/releases/${id}`, {
      method: 'DELETE',
    })
    return res.ok
  } catch {
    return false
  }
}

export interface CollaboratorItem {
  id: string
  login: string
  name: string
  role: string
  permission: string
  createdAt: string
}

export interface RepoSettingsPayload {
  new_name?: string
  description?: string
  default_branch?: string
  visibility?: string
  allow_merge_commit?: boolean
  allow_squash_merge?: boolean
  delete_branch_on_merge?: boolean
  archived?: boolean
  confirm_name?: string
  sudo_secret?: string
}

export async function updateRepoSettings(
  owner: string,
  name: string,
  payload: RepoSettingsPayload
): Promise<any> {
  if (isDemoModeActive()) {
    return { ok: true }
  }

  const res = await apiFetch(`/api/v1/repos/${owner}/${name}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const errText = await res.text()
    throw new Error(`Failed to update repo settings: ${errText}`)
  }
  return res.json()
}

export async function transferRepository(
  owner: string,
  name: string,
  payload: {
    new_owner: string
    confirm_name: string
    sudo_secret: string
  }
): Promise<{ ok: boolean; repo?: any }> {
  if (isDemoModeActive()) {
    return { ok: true }
  }

  const res = await apiFetch(`/api/v1/repos/${owner}/${name}/transfer`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const errText = await res.text()
    throw new Error(errText || 'Failed to transfer repository')
  }
  return res.json()
}

export async function getCollaborators(owner: string, name: string): Promise<CollaboratorItem[]> {
  if (isDemoModeActive()) {
    return [
      { id: '1', login: 'shiva', name: 'Roshan Ravani', role: 'Admin', permission: 'admin', createdAt: 'Recently' },
      { id: '2', login: 'alex', name: 'Alex Developer', role: 'Write', permission: 'write', createdAt: 'Yesterday' },
    ]
  }

  try {
    const res = await apiFetch(`/api/v1/repos/${owner}/${name}/collaborators`)
    if (!res.ok) return []
    const data = await res.json()
    return Array.isArray(data?.collaborators) ? data.collaborators : []
  } catch {
    return []
  }
}

export async function addCollaborator(
  owner: string,
  name: string,
  login: string,
  role = 'write'
): Promise<CollaboratorItem> {
  if (isDemoModeActive()) {
    return {
      id: `collab-${Date.now()}`,
      login,
      name: login,
      role: role.toUpperCase(),
      permission: role,
      createdAt: 'Just now',
    }
  }

  const res = await apiFetch(`/api/v1/repos/${owner}/${name}/collaborators`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ login, role }),
  })
  if (!res.ok) {
    const errText = await res.text()
    throw new Error(`Failed to add collaborator: ${errText}`)
  }
  const data = await res.json()
  return data.collaborator
}

export async function removeCollaborator(
  owner: string,
  name: string,
  login: string
): Promise<void> {
  if (isDemoModeActive()) {
    return
  }

  const res = await apiFetch(`/api/v1/repos/${owner}/${name}/collaborators/${login}`, {
    method: 'DELETE',
  })
  if (!res.ok) {
    const errText = await res.text()
    throw new Error(`Failed to remove collaborator: ${errText}`)
  }
}

// ==========================================
// Deploy Keys API
// ==========================================

export async function getDeployKeys(owner: string, name: string): Promise<DeployKeyItem[]> {
  if (isDemoModeActive()) {
    return [
      {
        id: 'depk-demo-1',
        repo_id: 'repo-demo',
        title: 'Production CI Runner',
        key: 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIG7n2X6B4m1j0k8c9p2r3s4t5u6v7w8x9y0z1a2b3c4d ci-runner@refweir.dev',
        fingerprint: 'SHA256:7uK+N9xL2pQ1rT5wV8yZ4bA6cD8eF0gH2jK4mN6pQ8s',
        read_only: true,
        last_used_at: '2026-10-15T12:00:00Z',
        created_at: '2026-10-01T00:00:00Z',
      },
    ]
  }

  const res = await apiFetch(`/api/v1/repos/${owner}/${name}/keys`)
  if (!res.ok) {
    throw new Error('Failed to fetch deploy keys')
  }
  return res.json()
}

export async function createDeployKey(
  owner: string,
  name: string,
  payload: { title: string; key: string; read_only: boolean }
): Promise<DeployKeyItem> {
  if (isDemoModeActive()) {
    return {
      id: `depk-${Date.now()}`,
      repo_id: 'repo-demo',
      title: payload.title,
      key: payload.key,
      fingerprint: 'SHA256:demoFingerprint' + Math.random().toString(36).substring(7),
      read_only: payload.read_only,
      created_at: new Date().toISOString(),
    }
  }

  const res = await apiFetch(`/api/v1/repos/${owner}/${name}/keys`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const errText = await res.text()
    throw new Error(errText || 'Failed to create deploy key')
  }
  return res.json()
}

export async function deleteDeployKey(owner: string, name: string, id: string): Promise<void> {
  if (isDemoModeActive()) {
    return
  }

  const res = await apiFetch(`/api/v1/repos/${owner}/${name}/keys/${id}`, {
    method: 'DELETE',
  })
  if (!res.ok) {
    const errText = await res.text()
    throw new Error(errText || 'Failed to delete deploy key')
  }
}

// ==========================================
// Repository Webhooks API
// ==========================================

export async function getRepoWebhooks(owner: string, name: string): Promise<RepoWebhookItem[]> {
  if (isDemoModeActive()) {
    return [
      {
        id: 'rwhk-demo-1',
        repo_id: 'repo-demo',
        url: 'https://ci.acme.corp/webhook',
        content_type: 'json',
        events: '["push", "pull_request"]',
        active: true,
        insecure_ssl: false,
        created_at: '2026-10-10T00:00:00Z',
        updated_at: '2026-10-10T00:00:00Z',
      },
    ]
  }

  const res = await apiFetch(`/api/v1/repos/${owner}/${name}/hooks`)
  if (!res.ok) {
    throw new Error('Failed to fetch repository webhooks')
  }
  return res.json()
}

export async function createRepoWebhook(
  owner: string,
  name: string,
  payload: {
    url: string
    content_type?: string
    secret?: string
    events?: string[]
    active?: boolean
    insecure_ssl?: boolean
  }
): Promise<RepoWebhookItem> {
  if (isDemoModeActive()) {
    return {
      id: `rwhk-${Date.now()}`,
      repo_id: 'repo-demo',
      url: payload.url,
      content_type: payload.content_type || 'json',
      events: JSON.stringify(payload.events || ['push']),
      active: payload.active ?? true,
      insecure_ssl: payload.insecure_ssl ?? false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }
  }

  const res = await apiFetch(`/api/v1/repos/${owner}/${name}/hooks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const errText = await res.text()
    throw new Error(errText || 'Failed to create webhook')
  }
  return res.json()
}

export async function deleteRepoWebhook(owner: string, name: string, id: string): Promise<void> {
  if (isDemoModeActive()) {
    return
  }

  const res = await apiFetch(`/api/v1/repos/${owner}/${name}/hooks/${id}`, {
    method: 'DELETE',
  })
  if (!res.ok) {
    const errText = await res.text()
    throw new Error(errText || 'Failed to delete webhook')
  }
}

export async function testRepoWebhook(
  owner: string,
  name: string,
  id: string
): Promise<{ ok: boolean; status: string }> {
  if (isDemoModeActive()) {
    return { ok: true, status: 'dispatched' }
  }

  const res = await apiFetch(`/api/v1/repos/${owner}/${name}/hooks/${id}/tests`, {
    method: 'POST',
  })
  if (!res.ok) {
    throw new Error('Failed to test webhook')
  }
  return res.json()
}

export async function getRepoWebhookDeliveries(
  owner: string,
  name: string,
  id: string
): Promise<RepoWebhookDeliveryItem[]> {
  if (isDemoModeActive()) {
    return [
      {
        id: 'del-demo-1',
        webhook_id: id,
        event: 'push',
        guid: 'c5b8e912-4029-41e9-b570-3d84920b7ea1',
        request_headers: '{"Content-Type": "application/json", "X-GitHub-Event": "push"}',
        request_payload: '{"ref": "refs/heads/main", "commits": 1}',
        response_status_code: 200,
        response_headers: '{"Content-Type": "application/json"}',
        response_body: '{"status": "ok"}',
        duration_ms: 32,
        delivered: true,
        created_at: 'Just now',
      },
    ]
  }

  const res = await apiFetch(`/api/v1/repos/${owner}/${name}/hooks/${id}/deliveries`)
  if (!res.ok) {
    throw new Error('Failed to fetch webhook deliveries')
  }
  return res.json()
}

export async function redeliverRepoWebhook(
  owner: string,
  name: string,
  id: string,
  deliveryId: string
): Promise<{ ok: boolean; redelivery_id: string }> {
  if (isDemoModeActive()) {
    return { ok: true, redelivery_id: 'redel-' + Date.now() }
  }

  const res = await apiFetch(`/api/v1/repos/${owner}/${name}/hooks/${id}/deliveries/${deliveryId}/redeliver`, {
    method: 'POST',
  })
  if (!res.ok) {
    throw new Error('Failed to redeliver webhook')
  }
  return res.json()
}

export interface DemoAgentRunResult {
  ok: boolean
  agent: string
  leaseId: string
  expiresAt: string
  branch: string
  title: string
  prNumber: number
  prUrl: string
  files: string[]
  auditTail: Array<{
    timestamp: string
    actor: string
    actorType: string
    action: string
    resource: string
    severity: string
  }>
}

/**
 * Trigger the hosted demo's bounded agent run. This performs a real lease-backed
 * push to an agent/* branch and opens a real pull request. It is only available
 * when the server was started with REFWEIR_DEMO_MODE=1; it must not be replaced
 * with canned data in sandbox demo mode.
 */
export async function runDemoAgent(): Promise<DemoAgentRunResult> {
  if (isDemoModeActive()) {
    throw new Error('The hosted agent run needs a live demo server. Turn off sandbox demo mode.')
  }
  const res = await apiFetch('/api/v1/demo/agent-run', { method: 'POST' })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || !data?.ok) {
    throw new Error(data?.error || `Demo agent run failed (HTTP ${res.status})`)
  }
  return data as DemoAgentRunResult
}

export interface DemoMergeResult {
  ok: boolean
  prNumber: number
  mergeCommitSha: string
  baseRef: string
}

/**
 * Merge the open agent/* pull request in the hosted demo. The server only
 * permits this in demo mode, only for the demo repository, and only for an
 * agent/* head branch into the default branch.
 */
export async function mergeDemoPullRequest(prNumber: number): Promise<DemoMergeResult> {
  if (isDemoModeActive()) {
    throw new Error('The hosted demo merge needs a live demo server. Turn off sandbox demo mode.')
  }
  const res = await apiFetch('/api/v1/demo/merge', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prNumber }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || !data?.ok) {
    throw new Error(data?.error || `Demo merge failed (HTTP ${res.status})`)
  }
  return data as DemoMergeResult
}

/**
 * Create a downstream fork of an existing repository.
 */
export async function forkRepository(
  owner: string,
  name: string,
  data?: { organization?: string; name?: string }
): Promise<RepositoryRecord> {
  if (isDemoModeActive()) {
    const targetOrg = data?.organization || 'refweir'
    const targetName = data?.name || name
    return {
      id: `repo_fork_${Date.now()}`,
      name: targetName,
      full_name: `${targetOrg}/${targetName}`,
      default_branch: 'main',
      visibility: 'public',
      is_private: false,
      clone_url: `http://localhost:8080/${targetOrg}/${targetName}.git`,
      web_url: `http://localhost:8080/${targetOrg}/${targetName}`,
      updated_at: new Date().toISOString(),
      is_fork: true,
      parent_repo_id: `repo_${owner}_${name}`,
    }
  }

  const res = await apiFetch(`/api/v1/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/forks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data || {}),
  })
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}))
    throw new Error(errData?.error || errData?.message || `Failed to fork repository (HTTP ${res.status})`)
  }
  return res.json()
}

/**
 * Synchronize a forked repository branch with upstream changes.
 */
export async function syncFork(
  owner: string,
  name: string,
  branch?: string
): Promise<SyncForkResult> {
  if (isDemoModeActive()) {
    return {
      merge_type: 'fast-forward',
      base_branch: branch || 'main',
      commit_sha: 'a1b2c3d4e5f67890123456789abcdef012345678',
      message: 'Fast-forward synchronized with upstream in sandbox mode',
    }
  }

  const res = await apiFetch(`/api/v1/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/forks/sync`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ branch }),
  })
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}))
    throw new Error(errData?.error || errData?.message || `Failed to sync fork (HTTP ${res.status})`)
  }
  return res.json()
}

/**
 * List repositories forked from a parent repository.
 */
export async function listForks(
  owner: string,
  name: string,
  limit = 30
): Promise<RepositoryRecord[]> {
  if (isDemoModeActive()) {
    return []
  }

  const res = await apiFetch(`/api/v1/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/forks?limit=${limit}`)
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}))
    throw new Error(errData?.error || errData?.message || `Failed to list forks (HTTP ${res.status})`)
  }
  const data = await res.json()
  return data || []
}

// Export initial fallback values for components that need synchronous structural defaults
// Live clusters start with zero stars and no mock clone URL until hydrated by the daemon.
export const defaultRepo: RepoInfo = {
  ownerSlug: 'acme',
  name: 'demo',
  description: 'Self-hosted Git repository.',
  defaultBranch: 'main',
  isPrivate: false,
  starsCount: 0,
  forksCount: 0,
  updatedAt: 'Recently',
  cloneUrlHttp: '',
  cloneUrlSsh: '',
}
export const sampleReadme = mockSampleReadme
export const sampleFiles = mockSampleFiles
export const sampleCommits = mockSampleCommits
export const samplePullRequests = mockSamplePullRequests
export const sampleAgentActivities = mockSampleAgentActivities
export const sampleIssues = mockSampleIssues
export const sampleReleases = mockSampleReleases


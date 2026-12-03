import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import {
  addIssueComment,
  addPullRequestComment,
  checkActiveSession,
  createBranch,
  createIssue,
  createPullRequest,
  createRuleset,
  defaultRepo,
  delegateIssueToAgent,
  deleteUserToken,
  getClusterMetrics,
  getMetricsHistory,
  loginWithToken,
  setDemoModeActive,
  toggleIssueState,
  updateRepoSettings,
  updateUserProfile,
} from '../api'

describe('api.ts live production integrity', () => {
  beforeEach(() => {
    localStorage.clear()
    setDemoModeActive(false)
    vi.restoreAllMocks()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('keeps defaultRepo free of inflated mock star counts', () => {
    expect(defaultRepo.starsCount).toBe(0)
  })

  it('loginWithToken exchanges API key and persists session token', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          user: { id: 'usr-1', login: 'acme', name: 'acme', email: 'admin@refweir.dev', role: 'admin', status: 'active' },
          sessionToken: 'sess_tok_abc',
          csrfToken: 'csrf_123',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    )
    vi.stubGlobal('fetch', fetchMock)

    const res = await loginWithToken('key_secret_123')
    expect(res.ok).toBe(true)
    expect(res.user?.login).toBe('acme')
    expect(localStorage.getItem('refweir_token')).toBe('sess_tok_abc')

    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/v1/auth/token-login')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body)).toEqual({ token: 'key_secret_123' })
  })

  it('loginWithToken returns ok:false on 401', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('Invalid or expired token', { status: 401 }))
    )

    const res = await loginWithToken('key_bad')
    expect(res.ok).toBe(false)
    expect(res.error).toContain('Invalid or expired token')
    expect(localStorage.getItem('refweir_token')).toBeNull()
  })

  it('checkActiveSession forwards stored Bearer token and same-origin credentials', async () => {
    localStorage.setItem('refweir_token', 'key_bootstrap_1')
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ authenticated: true, user: { id: 'u1', login: 'acme' } }), { status: 200 })
    )
    vi.stubGlobal('fetch', fetchMock)

    const sess = await checkActiveSession()
    expect(sess.authenticated).toBe(true)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/v1/auth/session')
    expect(init.headers?.Authorization).toBe('Bearer key_bootstrap_1')
    expect(init.credentials).toBe('same-origin')
  })

  it('attaches Authorization header on authenticated mutations', async () => {
    localStorage.setItem('refweir_token', 'key_live_tok')
    const fetchMock = vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ ok: true, id: '1', number: 1, pullRequest: { id: '1', number: 1 }, comment: { id: 'c1' }, ruleset: { id: 'r1' } }), {
          status: 200,
        })
      )
    )
    vi.stubGlobal('fetch', fetchMock)

    await createBranch('acme', 'demo', 'agent/feat', 'main')
    await createPullRequest('acme', 'demo', { title: 'Test', body: 'Body', headBranch: 'agent/feat', baseBranch: 'main', isAgentPr: true })
    await addPullRequestComment('acme', 'demo', 1, 'LGTM')
    await createRuleset('acme', 'demo', { name: 'Protect main', enforcement: 'active', kind: 'branch', includedRefNames: ['refs/heads/main'] })
    await updateRepoSettings('acme', 'demo', { description: 'Updated' })

    expect(fetchMock).toHaveBeenCalledTimes(5)
    for (const call of fetchMock.mock.calls) {
      const init = call[1] || {}
      expect(init.headers?.Authorization).toBe('Bearer key_live_tok')
    }
  })

  it('rejects live-mode mutations honestly instead of synthesizing fake successes', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('Internal error', { status: 500 }))
    )

    await expect(createIssue('acme', 'demo', 'Bug', 'Details')).rejects.toThrow()
    await expect(addIssueComment('acme', 'demo', 1, 'Note')).rejects.toThrow()
    await expect(toggleIssueState('acme', 'demo', 1, 'open')).rejects.toThrow()
    await expect(delegateIssueToAgent('acme', 'demo', 1)).rejects.toThrow()
    await expect(updateUserProfile({ name: 'New Name' })).rejects.toThrow()
    await expect(deleteUserToken('tok_1')).resolves.toBe(false)
  })

  it('never injects fabricated metrics or mockClusterMetrics.history on live failure', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('Unauthorized', { status: 401 }))
    )

    const metrics = await getClusterMetrics()
    expect(metrics.goroutines).toBe(0)
    expect(metrics.allocatedMemoryMb).toBe(0)
    expect(metrics.sqliteWalSizeBytes).toBe(0)
    expect(metrics.mcpMountedToolsCount).toBe(0)
    expect(metrics.history).toEqual([])

    const history = await getMetricsHistory()
    expect(history).toEqual([])
  })
})

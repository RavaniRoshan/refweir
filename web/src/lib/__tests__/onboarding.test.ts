import { describe, it, expect, beforeEach } from 'vitest'
import {
  computeOnboardingState,
  DEFAULT_ONBOARDING_PREFS,
  buildBootstrapCommands,
  buildFirstLoopCommands,
  buildMcpConfig,
  deriveMcpUrl,
  deriveSshAddr,
  loadOnboardingPrefs,
  saveOnboardingPrefs,
  type OnboardingPrefs,
  type RepositoryRecord,
} from '../onboarding'

const repo: RepositoryRecord = {
  id: 'repo-1',
  name: 'demo',
  full_name: 'acme/demo',
  default_branch: 'main',
  visibility: 'private',
  is_private: true,
  clone_url: 'http://127.0.0.1:19090/acme/demo.git',
  web_url: 'http://127.0.0.1:19090/acme/demo',
  updated_at: 'Just now',
}

const baseSignals = {
  systemInfo: { publicUrl: 'http://127.0.0.1:19090', mcpUrl: 'http://127.0.0.1:19090/mcp', sshAddr: '127.0.0.1:2222' },
  hasServerInfo: true,
  repos: [] as RepositoryRecord[],
  tokens: [] as any[],
  hasMergedPr: false,
  prefs: { ...DEFAULT_ONBOARDING_PREFS },
}

describe('onboarding state derivation', () => {
  it('starts at bootstrap and auto-opens on a fresh live instance', () => {
    const state = computeOnboardingState(baseSignals)
    expect(state.step).toBe('bootstrap')
    expect(state.completedCount).toBe(0)
    expect(state.shouldAutoOpen).toBe(true)
    expect(state.isComplete).toBe(false)
  })

  it('does not auto-open in demo mode or after dismissal', () => {
    expect(computeOnboardingState({ ...baseSignals, systemInfo: { demoMode: true } }).shouldAutoOpen).toBe(false)
    expect(computeOnboardingState({ ...baseSignals, hasServerInfo: false }).shouldAutoOpen).toBe(false)
    expect(computeOnboardingState({ ...baseSignals, prefs: { ...DEFAULT_ONBOARDING_PREFS, dismissed: true } }).shouldAutoOpen).toBe(false)
  })

  it('advances through real server signals, with token flowing first', () => {
    const s1 = computeOnboardingState({ ...baseSignals, repos: [repo] })
    expect(s1.step).toBe('token')
    expect(s1.completed.bootstrap).toBe(true)

    const s2 = computeOnboardingState({ ...baseSignals, repos: [repo], tokens: [{ id: 'k1' }] })
    expect(s2.step).toBe('connect')
    expect(s2.completedCount).toBe(2)

    const s3 = computeOnboardingState({
      ...baseSignals,
      repos: [repo],
      tokens: [{ id: 'k1' }],
      prefs: { ...DEFAULT_ONBOARDING_PREFS, connectDone: true },
    })
    expect(s3.step).toBe('first-loop')

    const s4 = computeOnboardingState({
      ...baseSignals,
      repos: [repo],
      tokens: [{ id: 'k1' }],
      hasMergedPr: true,
      prefs: { ...DEFAULT_ONBOARDING_PREFS, connectDone: true },
    })
    expect(s4.isComplete).toBe(true)
    expect(s4.completedCount).toBe(4)
  })

  it('accepts a session token for step 2 before /user/tokens reflects it', () => {
    const state = computeOnboardingState({
      ...baseSignals,
      repos: [repo],
      sessionToken: { raw: 'key_live_123', createdAt: '2026-12-30T00:00:00Z' },
    })
    expect(state.completed.token).toBe(true)
    expect(state.step).toBe('connect')
  })

  it('persists and reloads preferences', () => {
    localStorage.clear()
    const prefs: OnboardingPrefs = {
      dismissed: true,
      activeStep: 'connect',
      connectDone: false,
      firstLoopDone: false,
      dismissedAt: '2026-12-30T00:00:00Z',
    }
    saveOnboardingPrefs(prefs)
    expect(loadOnboardingPrefs()).toEqual(prefs)
  })
})

describe('onboarding command builders', () => {
  it('derives port-override bootstrap commands from real system info', () => {
    const cmds = buildBootstrapCommands(baseSignals.systemInfo)
    expect(cmds.bootstrap).toBe('REFWEIR_LISTEN_ADDR=127.0.0.1:19090 refweird bootstrap --email admin@corp.refweir.dev --namespace acme --data-dir ./data')
    expect(cmds.start).toBe('REFWEIR_LISTEN_ADDR=127.0.0.1:19090 refweird')
    expect(buildBootstrapCommands({ publicUrl: 'http://127.0.0.1:8080' }).start).toBe('refweird')
  })

  it('uses real mcpUrl and injected token in MCP config', () => {
    expect(deriveMcpUrl(baseSignals.systemInfo)).toBe('http://127.0.0.1:19090/mcp')
    expect(deriveSshAddr(baseSignals.systemInfo)).toBe('127.0.0.1:2222')
    expect(deriveSshAddr({ sshAddr: 'none' })).toBe('')

    const config = buildMcpConfig(baseSignals.systemInfo, 'key_live_123', 'claude-code')
    expect(config).toContain('"url": "http://127.0.0.1:19090/mcp"')
    expect(config).toContain('"Authorization": "Bearer key_live_123"')
    expect(buildMcpConfig(baseSignals.systemInfo, 'key_live_123', 'codex')).toContain('[mcp.servers.refweir]')
    expect(buildMcpConfig(baseSignals.systemInfo, null, 'cursor')).toContain('<YOUR_TOKEN>')
    expect(buildMcpConfig(baseSignals.systemInfo, 'key_live_123', 'cursor', true)).toContain('/mcp/readonly')
  })

  it('builds first-loop commands from the actual repo clone URL', () => {
    const cmds = buildFirstLoopCommands([repo], baseSignals.systemInfo)
    expect(cmds.lease).toContain('http://127.0.0.1:19090/mcp')
    expect(cmds.lease).toContain('"repoId":"acme/demo"')
    expect(cmds.clone).toContain('http://lease:$REFWEIR_LEASE_TOKEN@127.0.0.1:19090/acme/demo.git')
    expect(cmds.push).toContain('agent/first-run')
  })
})

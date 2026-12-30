import type { ClusterSystemInfo, RepositoryRecord, PersonalAccessToken } from '@/lib/types'

export const ONBOARDING_PREF_KEY = 'refweir_onboarding_v1'
export const ONBOARDING_TOKEN_KEY = 'refweir_onboarding_token'

export type OnboardingStepId = 'bootstrap' | 'token' | 'connect' | 'first-loop'

export const ONBOARDING_STEPS: ReadonlyArray<{
  id: OnboardingStepId
  label: string
  title: string
}> = [
  { id: 'bootstrap', label: '1 Install', title: 'Install and bootstrap your forge' },
  { id: 'token', label: '2 Token', title: 'Create an API token' },
  { id: 'connect', label: '3 Connect', title: 'Connect your coding agent' },
  { id: 'first-loop', label: '4 First loop', title: 'Run your first agent pull request' },
]

export interface OnboardingPrefs {
  dismissed: boolean
  activeStep: OnboardingStepId
  connectDone: boolean
  firstLoopDone: boolean
  dismissedAt: string | null
}

export const DEFAULT_ONBOARDING_PREFS: OnboardingPrefs = {
  dismissed: false,
  activeStep: 'bootstrap',
  connectDone: false,
  firstLoopDone: false,
  dismissedAt: null,
}

export interface SessionToken {
  raw: string
  createdAt: string
}

export interface OnboardingSignals {
  systemInfo: Partial<ClusterSystemInfo> | null
  /** True only after /api/v1/system/info succeeded — never auto-open on an unreachable server. */
  hasServerInfo?: boolean
  repos: RepositoryRecord[]
  tokens: PersonalAccessToken[]
  hasMergedPr: boolean
  prefs: OnboardingPrefs
  sessionToken?: SessionToken | null
}

export interface OnboardingState {
  step: OnboardingStepId
  completed: Record<OnboardingStepId, boolean>
  completedCount: number
  isDismissed: boolean
  isComplete: boolean
  /** Auto-open only on a fresh live instance with no repos and no explicit dismissal. */
  shouldAutoOpen: boolean
}

const STEP_IDS: OnboardingStepId[] = ONBOARDING_STEPS.map((s) => s.id)

function isStepId(value: unknown): value is OnboardingStepId {
  return typeof value === 'string' && STEP_IDS.includes(value as OnboardingStepId)
}

export function loadOnboardingPrefs(): OnboardingPrefs {
  try {
    const raw = localStorage.getItem(ONBOARDING_PREF_KEY)
    if (!raw) return { ...DEFAULT_ONBOARDING_PREFS }
    const parsed = JSON.parse(raw)
    return {
      dismissed: Boolean(parsed.dismissed),
      activeStep: isStepId(parsed.activeStep) ? parsed.activeStep : 'bootstrap',
      connectDone: Boolean(parsed.connectDone),
      firstLoopDone: Boolean(parsed.firstLoopDone),
      dismissedAt: typeof parsed.dismissedAt === 'string' ? parsed.dismissedAt : null,
    }
  } catch {
    return { ...DEFAULT_ONBOARDING_PREFS }
  }
}

export function saveOnboardingPrefs(prefs: OnboardingPrefs): void {
  try {
    localStorage.setItem(ONBOARDING_PREF_KEY, JSON.stringify(prefs))
  } catch {
    // Storage disabled — preferences remain in memory for this session.
  }
}

export function loadSessionToken(): SessionToken | null {
  try {
    const raw = sessionStorage.getItem(ONBOARDING_TOKEN_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return typeof parsed?.raw === 'string' && parsed.raw
      ? { raw: parsed.raw, createdAt: parsed.createdAt || new Date().toISOString() }
      : null
  } catch {
    return null
  }
}

export function saveSessionToken(token: SessionToken): void {
  try {
    sessionStorage.setItem(ONBOARDING_TOKEN_KEY, JSON.stringify(token))
  } catch {
    // Session token can still be held in component state.
  }
}

export function clearSessionToken(): void {
  try {
    sessionStorage.removeItem(ONBOARDING_TOKEN_KEY)
  } catch {
    // no-op
  }
}

/** Derive real onboarding progress from live server signals plus explicit user preferences. */
export function computeOnboardingState(signals: OnboardingSignals): OnboardingState {
  const { systemInfo, hasServerInfo = false, repos, tokens, hasMergedPr, prefs, sessionToken } = signals
  const completed: Record<OnboardingStepId, boolean> = {
    bootstrap: repos.length > 0,
    token: tokens.length > 0 || Boolean(sessionToken?.raw),
    connect: prefs.connectDone,
    'first-loop': hasMergedPr || prefs.firstLoopDone,
  }
  const completedCount = STEP_IDS.filter((id) => completed[id]).length
  const isComplete = completedCount === STEP_IDS.length
  const step = STEP_IDS.find((id) => !completed[id]) ?? 'first-loop'
  const isDemoMode = Boolean(systemInfo?.demoMode)
  const shouldAutoOpen = hasServerInfo && !isDemoMode && !prefs.dismissed && !isComplete && repos.length === 0

  return {
    step,
    completed,
    completedCount,
    isDismissed: prefs.dismissed,
    isComplete,
    shouldAutoOpen,
  }
}

/** Normalize any systemInfo.publicUrl or mcpUrl to an origin-safe base URL. */
export function deriveBaseUrl(systemInfo: Partial<ClusterSystemInfo> | null): string {
  const candidate = systemInfo?.publicUrl || (typeof window !== 'undefined' ? window.location.origin : 'http://127.0.0.1:8080')
  try {
    return new URL(candidate).origin
  } catch {
    return 'http://127.0.0.1:8080'
  }
}

export function deriveMcpUrl(systemInfo: Partial<ClusterSystemInfo> | null): string {
  if (systemInfo?.mcpUrl) {
    try {
      return new URL(systemInfo.mcpUrl).toString()
    } catch {
      // fall through
    }
  }
  return `${deriveBaseUrl(systemInfo)}/mcp`
}

export function deriveListenAddr(systemInfo: Partial<ClusterSystemInfo> | null): string {
  try {
    return new URL(deriveBaseUrl(systemInfo)).host
  } catch {
    return '127.0.0.1:8080'
  }
}

export function deriveSshAddr(systemInfo: Partial<ClusterSystemInfo> | null): string {
  const addr = systemInfo?.sshAddr || '127.0.0.1:2222'
  if (addr === 'none' || addr === 'disabled') return ''
  return addr
}

export function deriveFirstCloneUrl(repos: RepositoryRecord[], systemInfo: Partial<ClusterSystemInfo> | null): string {
  const first = repos[0]
  if (first?.clone_url) return first.clone_url
  const gitHost = systemInfo?.gitHttpUrl || deriveListenAddr(systemInfo)
  return `http://${gitHost}/acme/demo.git`
}

/** Commands come strictly from real CLI flags and scripts verified by scripts/test_first_run.sh. */
export function buildBootstrapCommands(systemInfo: Partial<ClusterSystemInfo> | null): {
  install: string
  bootstrap: string
  start: string
} {
  const listen = deriveListenAddr(systemInfo)
  const portOverride = listen === '127.0.0.1:8080' ? '' : `REFWEIR_LISTEN_ADDR=${listen} `
  return {
    install: 'curl -fsSL https://raw.githubusercontent.com/RavaniRoshan/refweir/main/scripts/install.sh | bash',
    bootstrap: `${portOverride}refweird bootstrap --email admin@corp.refweir.dev --namespace acme --data-dir ./data`,
    start: `${portOverride}refweird`,
  }
}

export type AgentClient = 'claude-code' | 'cursor' | 'cline' | 'codex'

export function buildMcpConfig(
  systemInfo: Partial<ClusterSystemInfo> | null,
  token: string | null,
  client: AgentClient,
  readOnly = false
): string {
  const url = `${deriveMcpUrl(systemInfo).replace(/\/$/, '')}${readOnly ? '/readonly' : ''}`
  const auth = `Bearer ${token || '<YOUR_TOKEN>'}`
  if (client === 'codex') {
    return `[mcp.servers.refweir]\nurl = "${url}"\nheaders = { Authorization = "${auth}" }`
  }
  return JSON.stringify(
    {
      mcpServers: {
        refweir: {
          url,
          headers: { Authorization: auth },
        },
      },
    },
    null,
    2
  )
}

export function buildFirstLoopCommands(
  repos: RepositoryRecord[],
  systemInfo: Partial<ClusterSystemInfo> | null
): { lease: string; clone: string; push: string } {
  const baseUrl = deriveBaseUrl(systemInfo)
  const cloneUrl = deriveFirstCloneUrl(repos, systemInfo)
  const repoPath = repos[0]?.full_name || 'acme/demo'
  return {
    lease: `curl -s -X POST ${baseUrl}/mcp -H "Content-Type: application/json" -H "Authorization: Bearer $REFWEIR_TOKEN" -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"lease_request","arguments":{"agentId":"first-run","repoId":"${repoPath}","allowedRefs":["refs/heads/agent/"],"ttlSeconds":3600}}}'`,
    clone: `git clone http://lease:$REFWEIR_LEASE_TOKEN@${cloneUrl.replace(/^https?:\/\//, '')}`,
    push: 'git checkout -b agent/first-run && git commit --allow-empty -m "first agent run" && git push -u origin agent/first-run',
  }
}

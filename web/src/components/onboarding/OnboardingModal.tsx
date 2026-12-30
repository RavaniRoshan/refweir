import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Box,
  Check,
  CheckCircle2,
  Copy,
  KeyRound,
  Layers,
  RefreshCw,
  Send,
  Terminal,
  X,
} from 'lucide-react'
import { Dialog } from '@/components/ui/Dialog'
import { Badge } from '@/components/ui/Badge'
import { createUserToken, isDemoModeActive, type PersonalAccessToken } from '@/lib/api'
import type { ClusterSystemInfo, PullRequest, RepositoryRecord } from '@/lib/types'
import {
  ONBOARDING_STEPS,
  buildBootstrapCommands,
  buildFirstLoopCommands,
  buildMcpConfig,
  clearSessionToken,
  deriveMcpUrl,
  deriveSshAddr,
  loadSessionToken,
  saveSessionToken,
  type AgentClient,
  type OnboardingPrefs,
  type OnboardingStepId,
  type SessionToken,
} from '@/lib/onboarding'
import { cn } from '@/lib/utils'

export interface OnboardingModalProps {
  isOpen: boolean
  onClose: () => void
  systemInfo: Partial<ClusterSystemInfo> | null
  repos: RepositoryRecord[]
  tokens: PersonalAccessToken[]
  prs?: PullRequest[]
  prefs: OnboardingPrefs
  activeStep: OnboardingStepId
  onChangeStep: (step: OnboardingStepId) => void
  onUpdatePrefs: (patch: Partial<OnboardingPrefs>) => void
  onTokensChanged?: () => void
  onComplete?: () => void
  onOpenDocs?: () => void
  onOpenCodebase?: () => void
  onOpenPullRequests?: () => void
}

const CLIENTS: Array<{ id: AgentClient; label: string; configPath: string }> = [
  { id: 'claude-code', label: 'Claude Code', configPath: '~/.claude/settings.json' },
  { id: 'cursor', label: 'Cursor', configPath: '~/.cursor/mcp.json' },
  { id: 'cline', label: 'Cline', configPath: 'cline_mcp_settings.json' },
  { id: 'codex', label: 'Codex', configPath: '~/.codex/config.toml' },
]

const STEP_ICONS: Record<OnboardingStepId, ReactNode> = {
  bootstrap: <Layers className="w-4 h-4" />,
  token: <KeyRound className="w-4 h-4" />,
  connect: <Send className="w-4 h-4" />,
  'first-loop': <Terminal className="w-4 h-4" />,
}

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value)
    return true
  } catch {
    return false
  }
}

function CommandBlock({
  label,
  command,
  hint,
  copiedKey,
  copyKey,
  onCopy,
}: {
  label: string
  command: string
  hint?: string
  copiedKey: string | null
  copyKey: string
  onCopy: (key: string, value: string) => void
}) {
  return (
    <div className="origin-card p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-text-1">{label}</span>
        <button
          type="button"
          onClick={() => onCopy(copyKey, command)}
          aria-label={`Copy ${label}`}
          className="origin-btn-outline inline-flex items-center gap-1.5 px-2 py-1 text-[11px]"
        >
          {copiedKey === copyKey ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copiedKey === copyKey ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="rounded-md border border-hairline bg-canvas px-3 py-2 font-mono text-[11px] text-text-1 whitespace-pre-wrap break-all select-text">
        {command}
      </pre>
      {hint && <p className="text-[11px] text-text-3">{hint}</p>}
    </div>
  )
}

/** Data-driven, resumable 4-step onboarding flow built on live server signals. */
export function OnboardingModal({
  isOpen,
  onClose,
  systemInfo,
  repos,
  tokens,
  prs = [],
  prefs,
  activeStep,
  onChangeStep,
  onUpdatePrefs,
  onTokensChanged,
  onComplete,
  onOpenDocs,
  onOpenCodebase,
  onOpenPullRequests,
}: OnboardingModalProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [copyFailed, setCopyFailed] = useState(false)
  const [client, setClient] = useState<AgentClient>('claude-code')
  const [readOnly, setReadOnly] = useState(false)
  const [creatingToken, setCreatingToken] = useState(false)
  const [tokenError, setTokenError] = useState<string | null>(null)
  const [sessionToken, setSessionToken] = useState<SessionToken | null>(() => loadSessionToken())
  const [revealToken, setRevealToken] = useState(false)
  const [infoError, setInfoError] = useState<string | null>(null)

  const isDemo = isDemoModeActive() || Boolean(systemInfo?.demoMode)
  const boot = useMemo(() => buildBootstrapCommands(systemInfo), [systemInfo])
  const mcpUrl = deriveMcpUrl(systemInfo)
  const sshAddr = deriveSshAddr(systemInfo)
  const loop = useMemo(() => buildFirstLoopCommands(repos, systemInfo), [repos, systemInfo])
  const hasMergedPr = prs.some((p) => p.state === 'merged')
  const completed: Record<OnboardingStepId, boolean> = {
    bootstrap: repos.length > 0,
    token: tokens.length > 0 || Boolean(sessionToken?.raw),
    connect: prefs.connectDone,
    'first-loop': hasMergedPr || prefs.firstLoopDone,
  }
  const completedCount = ONBOARDING_STEPS.filter((s) => completed[s.id]).length
  const activeIndex = ONBOARDING_STEPS.findIndex((s) => s.id === activeStep)
  const current = ONBOARDING_STEPS[Math.max(0, activeIndex)]

  useEffect(() => {
    if (!isOpen) setInfoError(null)
  }, [isOpen])

  useEffect(() => {
    if (!isOpen || completed['first-loop']) {
      if (completed['first-loop']) {
        clearSessionToken()
        setSessionToken(null)
      }
      return
    }
    if (completed.connect && !prefs.dismissed) {
      // Once agent config is copied, move user to the final actionable step.
      onChangeStep('first-loop')
    }
  }, [isOpen, completed.connect, completed['first-loop'], prefs.dismissed, onChangeStep])

  const handleCopy = useCallback(async (key: string, value: string) => {
    setCopyFailed(false)
    const ok = await copyText(value)
    if (!ok) {
      setCopyFailed(true)
      return
    }
    setCopiedKey(key)
    window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800)
  }, [])

  const handleCreateToken = async () => {
    if (isDemo) {
      setTokenError('Offline sandbox demo mode does not issue real credentials. Switch to your live instance to create a token.')
      return
    }
    setCreatingToken(true)
    setTokenError(null)
    const result = await createUserToken('onboarding-agent', ['*'])
    setCreatingToken(false)
    if (!result.ok || !result.token?.raw_token) {
      setTokenError(result.error || 'Could not create a token. Authenticate first or use the bootstrap API key.')
      return
    }
    const next = { raw: result.token.raw_token, createdAt: new Date().toISOString() }
    saveSessionToken(next)
    setSessionToken(next)
    setRevealToken(true)
    onTokensChanged?.()
  }

  const handleSkip = () => {
    onUpdatePrefs({ dismissed: true, dismissedAt: new Date().toISOString(), activeStep })
    onClose()
  }

  const handleNext = () => {
    if (activeStep === 'connect') onUpdatePrefs({ connectDone: true })
    if (activeStep === 'first-loop') onUpdatePrefs({ firstLoopDone: true })
    const nextIndex = Math.min(ONBOARDING_STEPS.length - 1, activeIndex + 1)
    const nextStep = ONBOARDING_STEPS[nextIndex].id
    onChangeStep(nextStep)
    onUpdatePrefs({ activeStep: nextStep })
    if (activeStep === 'first-loop') {
      clearSessionToken()
      setSessionToken(null)
      onComplete?.()
      onClose()
    }
  }

  const handleBack = () => {
    const prev = ONBOARDING_STEPS[Math.max(0, activeIndex - 1)].id
    onChangeStep(prev)
    onUpdatePrefs({ activeStep: prev })
  }

  const handleFinish = () => {
    clearSessionToken()
    setSessionToken(null)
    onUpdatePrefs({ dismissed: false, activeStep: 'first-loop' })
    onComplete?.()
    onClose()
  }

  const stepContent = () => {
    switch (activeStep) {
      case 'bootstrap':
        return (
          <div className="space-y-3">
            <p className="text-xs text-text-2 leading-relaxed">
              One pure-Go binary serves the Web UI, Smart-HTTP Git, pure-Go SSH, MCP, and the REST API.
              Bootstrap writes the SQLite WAL database and prints a one-time admin API key.
            </p>
            {isDemo ? (
              <div className="origin-callout" role="status">
                <Box className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Offline sandbox demo — commands below target your own machine, not this simulated instance.</span>
              </div>
            ) : null}
            <CommandBlock
              label="1. Install"
              command={boot.install}
              hint="Verifies SHA256SUMS and installs refweird + refweir."
              copiedKey={copiedKey}
              copyKey="install"
              onCopy={handleCopy}
            />
            <CommandBlock
              label="2. Bootstrap administrator"
              command={boot.bootstrap}
              hint={sshAddr ? `HTTP listens on ${deriveMcpUrl(systemInfo).replace('/mcp', '')}; SSH on ${sshAddr}. Save the printed API key.` : 'Save the printed API key; it is shown once.'}
              copiedKey={copiedKey}
              copyKey="bootstrap"
              onCopy={handleCopy}
            />
            <CommandBlock
              label="3. Start the daemon"
              command={boot.start}
              hint="Open the URL printed at startup to continue here."
              copiedKey={copiedKey}
              copyKey="start"
              onCopy={handleCopy}
            />
          </div>
        )

      case 'token':
        return (
          <div className="space-y-3">
            <p className="text-xs text-text-2 leading-relaxed">
              Agents authenticate over HTTPS and MCP with a personal access token or a short-lived capability lease.
              Creating a token here shows it once and carries it straight into the MCP config in the next step.
            </p>
            {sessionToken?.raw ? (
              <div className="origin-card p-3 space-y-2" role="status">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-text-1">Token ready ({sessionToken.raw.slice(0, 12)}…)</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setRevealToken((v) => !v)}
                      className="origin-btn-outline px-2 py-1 text-[11px]"
                    >
                      {revealToken ? 'Hide' : 'Reveal'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy('token', sessionToken.raw)}
                      className="origin-btn-outline inline-flex items-center gap-1 px-2 py-1 text-[11px]"
                    >
                      {copiedKey === 'token' ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey === 'token' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>
                {revealToken ? (
                  <pre className="rounded-md border border-hairline bg-canvas px-3 py-2 font-mono text-[11px] text-text-1 break-all select-text">
                    {sessionToken.raw}
                  </pre>
                ) : (
                  <p className="text-[11px] text-text-3">Stored for this browser session only; never written to localStorage.</p>
                )}
              </div>
            ) : (
              <div className="origin-card p-3 space-y-2.5">
                <button
                  type="button"
                  onClick={handleCreateToken}
                  disabled={creatingToken}
                  className="origin-btn-solid inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>{creatingToken ? 'Creating…' : 'Create token for this agent'}</span>
                </button>
                <p className="text-[11px] text-text-3">
                  Calls <code className="font-mono">POST /api/v1/user/tokens</code>. Requires an active web session; otherwise use the API key printed by bootstrap.
                </p>
              </div>
            )}
            {tokenError && (
              <div className="origin-callout" data-tone="danger" role="alert" style={{ borderColor: 'var(--danger)', background: 'var(--danger-soft)' }}>
                <span className="text-xs">{tokenError}</span>
                <button type="button" onClick={handleCreateToken} className="origin-btn-outline ml-auto inline-flex items-center gap-1 px-2 py-0.5 text-[11px]">
                  <RefreshCw className="w-3 h-3" /> Retry
                </button>
              </div>
            )}
            <CommandBlock
              label="API alternative (with your bootstrap key)"
              command={`curl -X POST ${deriveMcpUrl(systemInfo).replace('/mcp', '')}/api/v1/user/tokens -H "Authorization: Bearer <BOOTSTRAP_API_KEY>" -H "Content-Type: application/json" -d '{"name":"onboarding-agent","scopes":"*"}'`}
              copiedKey={copiedKey}
              copyKey="token-curl"
              onCopy={handleCopy}
            />
          </div>
        )

      case 'connect':
        return (
          <div className="space-y-3">
            <p className="text-xs text-text-2 leading-relaxed">
              Refweir mounts a JSON-RPC 2.0 MCP server at <code className="font-mono text-text-1">{mcpUrl}</code>
              {systemInfo?.mcpMountedToolsCount ? ` with ${systemInfo.mcpMountedToolsCount} tools` : ''}.
              The token from the previous step is inserted automatically.
            </p>
            <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Agent client">
              {CLIENTS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={client === c.id}
                  data-active={client === c.id}
                  onClick={() => setClient(c.id)}
                  className="origin-pill-tab cursor-pointer"
                >
                  {c.label}
                </button>
              ))}
            </div>
            <CommandBlock
              label={`Config for ${CLIENTS.find((c) => c.id === client)?.label} · ${CLIENTS.find((c) => c.id === client)?.configPath}`}
              command={buildMcpConfig(systemInfo, sessionToken?.raw || null, client, readOnly)}
              copiedKey={copiedKey}
              copyKey={`mcp-${client}-${readOnly}`}
              onCopy={handleCopy}
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-1.5 text-[11px] text-text-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={readOnly}
                  onChange={(e) => setReadOnly(e.target.checked)}
                  className="accent-[var(--signal)]"
                />
                <span>Use sandboxed <code className="font-mono">/mcp/readonly</code></span>
              </label>
              {!sessionToken?.raw && (
                <span className="text-[11px] text-text-3">No token yet — replace <code className="font-mono">&lt;YOUR_TOKEN&gt;</code> after step 2.</span>
              )}
            </div>
          </div>
        )

      case 'first-loop':
        return (
          <div className="space-y-3">
            <p className="text-xs text-text-2 leading-relaxed">
              An agent requests a 1-hour capability lease scoped to <code className="font-mono">refs/heads/agent/</code>,
              clones over Smart-HTTP, pushes to its agent branch, and opens a pull request for policy-gated review.
            </p>
            <CommandBlock
              label="1. Mint a capability lease via MCP"
              command={loop.lease}
              hint="Export the returned token as REFWEIR_LEASE_TOKEN and your API key as REFWEIR_TOKEN."
              copiedKey={copiedKey}
              copyKey="lease"
              onCopy={handleCopy}
            />
            <CommandBlock
              label="2. Clone under the lease"
              command={loop.clone}
              copiedKey={copiedKey}
              copyKey="clone"
              onCopy={handleCopy}
            />
            <CommandBlock
              label="3. Push to an agent branch"
              command={loop.push}
              hint="Direct pushes to main and refs/tags/ are rejected by the pre-receive hook."
              copiedKey={copiedKey}
              copyKey="push"
              onCopy={handleCopy}
            />
            <div className="origin-callout">
              <CheckCircle2 className="w-4 h-4 text-success shrink-0" aria-hidden="true" />
              <span>Continue in the UI: open Pull Requests, press <kbd className="origin-kbd">T</kbd> for Code Tour, then merge once checks pass.</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {onOpenCodebase && (
                <button type="button" onClick={() => { handleFinish(); onOpenCodebase() }} className="origin-btn-outline">
                  Open Codebase
                </button>
              )}
              {onOpenPullRequests && (
                <button type="button" onClick={() => { handleFinish(); onOpenPullRequests() }} className="origin-btn-solid">
                  Open Pull Requests
                </button>
              )}
            </div>
          </div>
        )
    }
  }

  if (!isOpen) return null

  return (
    <Dialog
      isOpen={isOpen}
      onClose={handleSkip}
      title="Set up your forge"
      maxWidth="2xl"
      className="origin-root"
    >
      <div className="origin-root space-y-0">
        <div className="flex items-start justify-between gap-3 border-b border-hairline px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-raised border border-hairline text-text-1">
              {STEP_ICONS[activeStep]}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-text-1">Set up your forge</span>
                <span className="origin-status-pill" data-tone="active">{completedCount} of 4 done</span>
              </div>
              <p className="text-[11px] text-text-2">
                {isDemo ? 'Offline sandbox demo — data is simulated' : 'Live commands derived from this server'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSkip}
            aria-label="Close checklist"
            className="p-1 rounded text-text-3 hover:text-text-1 hover:bg-raised cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 border-b border-hairline p-2" role="tablist" aria-label="Onboarding steps">
          {ONBOARDING_STEPS.map((s) => {
            const isDone = completed[s.id]
            const isActive = s.id === activeStep
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                data-active={isActive}
                onClick={() => { onChangeStep(s.id); onUpdatePrefs({ activeStep: s.id }) }}
                className="origin-pill-tab inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {isDone ? <CheckCircle2 className="w-3.5 h-3.5 text-success" /> : <span className="font-mono text-[10px] text-text-3">{ONBOARDING_STEPS.findIndex((x) => x.id === s.id) + 1}</span>}
                <span className="truncate">{s.label}</span>
              </button>
            )
          })}
        </div>

        <div className="p-5 space-y-3 max-h-[55vh] overflow-y-auto">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold tracking-tight text-text-1">{current.title}</h3>
            <Badge variant="outline" className="font-mono text-[10px]">Step {activeIndex + 1} of 4</Badge>
          </div>
          {stepContent()}
          {copyFailed && (
            <p className="text-[11px] text-danger" role="alert">
              Clipboard unavailable — select the command text and press Ctrl/Cmd+C to copy.
            </p>
          )}
          {infoError && (
            <div className="origin-callout" role="alert" style={{ borderColor: 'var(--danger)', background: 'var(--danger-soft)' }}>
              <span className="text-xs">{infoError}</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline px-5 py-3">
          <div className="flex items-center gap-2">
            <button type="button" onClick={handleSkip} className="origin-btn-outline">Skip for now</button>
            {onOpenDocs && (
              <button type="button" onClick={() => { handleSkip(); onOpenDocs() }} className="origin-nav-pill w-auto text-xs">
                <BookOpen className="w-3.5 h-3.5" />
                <span>Open Docs</span>
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            {activeIndex > 0 && (
              <button type="button" onClick={handleBack} className="origin-btn-outline inline-flex items-center gap-1">
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            )}
            <button
              type="button"
              onClick={activeStep === 'first-loop' ? handleFinish : handleNext}
              className={cn('origin-btn-solid inline-flex items-center gap-1.5')}
            >
              <span>{activeStep === 'first-loop' ? 'Finish setup' : 'Continue'}</span>
              {activeStep === 'first-loop' ? <Check className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </Dialog>
  )
}

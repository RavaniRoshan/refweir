import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import React from 'react'
import { OnboardingModal } from '../OnboardingModal'
import { DEFAULT_ONBOARDING_PREFS, type OnboardingPrefs } from '@/lib/onboarding'
import * as api from '@/lib/api'
import type { RepositoryRecord } from '@/lib/types'

vi.mock('@/lib/api', async () => {
  const actual = await vi.importActual<typeof api>('@/lib/api')
  return {
    ...actual,
    isDemoModeActive: vi.fn().mockReturnValue(false),
    createUserToken: vi.fn().mockResolvedValue({
      ok: true,
      token: { id: 'k1', name: 'onboarding-agent', token_prefix: 'key_7a9B', raw_token: 'key_7a9B1234567890', scopes: ['*'] },
    }),
  }
})

const systemInfo = {
  publicUrl: 'http://127.0.0.1:19090',
  mcpUrl: 'http://127.0.0.1:19090/mcp',
  sshAddr: '127.0.0.1:2222',
  mcpMountedToolsCount: 46,
}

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

function StatefulModal({
  initialStep = 'bootstrap',
  ...overrides
}: Partial<React.ComponentProps<typeof OnboardingModal>> & { initialStep?: OnboardingModalProps['activeStep'] }) {
  const [activeStep, setActiveStep] = React.useState<OnboardingModalProps['activeStep']>(initialStep)
  const [prefs, setPrefs] = React.useState<OnboardingPrefs>({ ...DEFAULT_ONBOARDING_PREFS })
  return (
    <OnboardingModal
      isOpen
      onClose={vi.fn()}
      systemInfo={systemInfo}
      repos={[repo]}
      tokens={[]}
      {...overrides}
      prefs={prefs}
      activeStep={activeStep}
      onChangeStep={(s) => { setActiveStep(s); overrides.onChangeStep?.(s) }}
      onUpdatePrefs={(patch) => { setPrefs((p) => ({ ...p, ...patch })); overrides.onUpdatePrefs?.(patch) }}
    />
  )
}

type OnboardingModalProps = React.ComponentProps<typeof OnboardingModal>

function renderModal(overrides: Partial<OnboardingModalProps> & { initialStep?: OnboardingModalProps['activeStep'] } = {}) {
  const onChangeStep = vi.fn()
  const onUpdatePrefs = vi.fn()
  const onClose = vi.fn()
  const { initialStep, ...rest } = overrides
  const utils = render(<StatefulModal initialStep={initialStep} {...rest} onChangeStep={onChangeStep} onUpdatePrefs={onUpdatePrefs} onClose={onClose} />)
  return { ...utils, props: { onClose }, onChangeStep, onUpdatePrefs }
}

describe('OnboardingModal', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    vi.clearAllMocks()
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } })
  })

  it('shows only real bootstrap commands derived from live system info', () => {
    renderModal({ initialStep: 'bootstrap' })
    expect(screen.getByRole('dialog', { name: 'Set up your forge' })).toBeInTheDocument()
    expect(screen.getByText(/REFWEIR_LISTEN_ADDR=127\.0\.0\.1:19090 refweird bootstrap/)).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /^Copy/ }).length).toBe(3)
  })

  it('creates a real token and injects it into the MCP config for the selected client', async () => {
    renderModal({ initialStep: 'token' })
    fireEvent.click(screen.getByRole('button', { name: /Create token for this agent/i }))
    await waitFor(() => {
      expect(api.createUserToken).toHaveBeenCalledWith('onboarding-agent', ['*'])
      expect(document.body.textContent).toContain('Token ready')
    })

    // Jump to connect step via the step tab
    fireEvent.click(screen.getByRole('tab', { name: /3 Connect/i }))
    expect(screen.getByText(/"url": "http:\/\/127\.0\.0\.1:19090\/mcp"/)).toBeInTheDocument()
    expect(screen.getByText(/"Authorization": "Bearer key_7a9B1234567890"/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('tab', { name: 'Codex' }))
    expect(screen.getByText(/\[mcp\.servers\.refweir\]/)).toBeInTheDocument()

    fireEvent.click(screen.getByLabelText(/Use sandboxed/i))
    expect(screen.getByText(/http:\/\/127\.0\.0\.1:19090\/mcp\/readonly/)).toBeInTheDocument()
  })

  it('builds first-loop commands from the actual repo and uses T for Tour', () => {
    renderModal({ initialStep: 'first-loop' })
    expect(screen.getByText(/http:\/\/127\.0\.0\.1:19090\/mcp/)).toBeInTheDocument()
    expect(screen.getByText(/http:\/\/lease:\$REFWEIR_LEASE_TOKEN@127\.0\.0\.1:19090\/acme\/demo\.git/)).toBeInTheDocument()
    expect(screen.getByText(/agent\/first-run/)).toBeInTheDocument()
    expect(screen.getByText(/Code Tour/)).toBeInTheDocument()
  })

  it('persists dismissal without claiming completion and preserves the active step', () => {
    const { onUpdatePrefs, props } = renderModal({ initialStep: 'connect' })
    fireEvent.click(screen.getByRole('button', { name: /Skip for now/i }))
    expect(onUpdatePrefs).toHaveBeenCalledWith(expect.objectContaining({
      dismissed: true,
      activeStep: 'connect',
    }))
    expect(props.onClose).toHaveBeenCalled()
  })

  it('shows authentic sandbox notice in demo mode and never creates real credentials', async () => {
    vi.mocked(api.isDemoModeActive).mockReturnValue(true)
    renderModal({ initialStep: 'token', systemInfo: { ...systemInfo, demoMode: true } })
    expect(screen.getByText(/Offline sandbox demo/i)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Create token for this agent/i }))
    expect(await screen.findByText(/does not issue real credentials/i)).toBeInTheDocument()
    expect(api.createUserToken).not.toHaveBeenCalled()
  })
})

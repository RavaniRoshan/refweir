import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import React from 'react'
import { AgentConsoleView } from '../AgentConsoleView'
import * as api from '@/lib/api'
import * as events from '@/lib/events'

vi.mock('@/lib/api', async () => {
  const actual = await vi.importActual<typeof api>('@/lib/api')
  return {
    ...actual,
    getAgentActivities: vi.fn().mockResolvedValue([
      {
        id: 'act-1',
        agentName: 'refweir-agent',
        agentType: 'refweir-mcp',
        toolName: 'list_pull_requests',
        status: 'success',
        latencyMs: 24,
        timestamp: '11:20:00 AM',
        requestPayload: { resource: 'acme/rocket', action: 'query' },
        responseSummary: 'Fetched 3 open pull requests',
      },
    ]),
    queryLocalMcpTools: vi.fn().mockResolvedValue([
      { name: 'list_pull_requests', description: 'List pull requests in repository' },
      { name: 'search_symbols', description: 'Semantic code symbol search across AST' },
    ]),
    issueAgentLease: vi.fn().mockResolvedValue({
      id: 'lease-test-1',
      token: 'agl_demo_token_0001',
      agentId: 'agent:refweir-worker',
      repoId: 'acme/rocket',
      refPrefixes: ['refs/heads/agent/'],
      expiresAt: '2026-10-15T12:00:00Z',
    }),
    isDemoModeActive: vi.fn().mockReturnValue(false),
  }
})

describe('AgentConsoleView Component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(api.isDemoModeActive).mockReturnValue(false)
  })

  it('renders hero title and tabs', async () => {
    render(<AgentConsoleView />)

    expect(screen.getByText('AI Agent Telemetry & Capability Leases')).toBeInTheDocument()
    expect(screen.getByText('Live Protocol')).toBeInTheDocument()
    expect(screen.getByText('Real-time Activity')).toBeInTheDocument()
    expect(screen.getByText('Live MCP Tool Runner')).toBeInTheDocument()
    expect(screen.getByText('Capability Leases')).toBeInTheDocument()
    expect(screen.getByText('Tool Catalog')).toBeInTheDocument()
  })

  it('renders agent activity item when activities exist', async () => {
    render(<AgentConsoleView />)

    await waitFor(() => {
      expect(screen.getByText('refweir-agent')).toBeInTheDocument()
    })

    expect(screen.getByText('list_pull_requests')).toBeInTheDocument()
    expect(screen.getAllByText('24ms').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('Fetched 3 open pull requests')).toBeInTheDocument()
  })

  it('switches to Live MCP Tool Runner tab and selects a tool', async () => {
    render(<AgentConsoleView />)

    const testerTab = screen.getByText('Live MCP Tool Runner')
    fireEvent.click(testerTab)

    expect(screen.getByText('Select MCP Tool')).toBeInTheDocument()
    expect(screen.getByText('Run Tool')).toBeInTheDocument()
  })

  it('switches to Capability Leases tab and generates a lease token', async () => {
    render(<AgentConsoleView />)

    const leasesTab = screen.getByText('Capability Leases')
    fireEvent.click(leasesTab)

    expect(screen.getByText('Issue Agent Capability Lease')).toBeInTheDocument()

    const generateBtn = screen.getByRole('button', { name: /sign & issue capability lease/i })
    fireEvent.click(generateBtn)

    await waitFor(() => {
      expect(screen.getByText('Active Lease Credential')).toBeInTheDocument()
    })

    expect(screen.getByText('agl_demo_token_0001')).toBeInTheDocument()
  })

  it('switches to Tool Catalog tab and lists MCP primitives', async () => {
    render(<AgentConsoleView />)

    const catalogTab = screen.getByText('Tool Catalog')
    fireEvent.click(catalogTab)

    expect(screen.getByText(/Model Context Protocol Tools/i)).toBeInTheDocument()
  })

  it('subscribes to live SSE agent activity and prepends incoming events', async () => {
    let capturedHandler: ((act: any) => void) | undefined
    const spy = vi.spyOn(events, 'subscribeAgentActivity').mockImplementation((opts: any) => {
      capturedHandler = opts.onActivity
      opts.onSnapshot?.([
        {
          id: 'seed-1',
          agentName: 'seed-agent',
          toolName: 'list_pull_requests',
          status: 'success',
          timestamp: '11:00:00 AM',
          responseSummary: 'Initial snapshot item',
        },
      ])
      return vi.fn()
    })

    render(<AgentConsoleView />)

    await waitFor(() => {
      expect(screen.getByText('seed-agent')).toBeInTheDocument()
    })

    // Now trigger a live event through the SSE subscription handler
    capturedHandler?.({
      id: 'live-streamed-1',
      agentName: 'live-agent',
      toolName: 'search_symbols',
      status: 'success',
      timestamp: '11:05:00 AM',
      responseSummary: 'Found 12 symbols in AST',
    })

    await waitFor(() => {
      expect(screen.getByText('live-agent')).toBeInTheDocument()
      expect(screen.getByText('Found 12 symbols in AST')).toBeInTheDocument()
    })

    spy.mockRestore()
  })

  it('filters operational timeline by keyword search and category buttons', async () => {
    render(<AgentConsoleView />)

    await waitFor(() => {
      expect(screen.getByText('refweir-agent')).toBeInTheDocument()
    })

    const searchInput = screen.getByPlaceholderText(/Filter events.../i)
    fireEvent.change(searchInput, { target: { value: 'nonexistent-tool' } })

    expect(screen.getByText(/No events match your filter criteria/i)).toBeInTheDocument()

    // Reset filters
    const resetBtn = screen.getByRole('button', { name: /Reset Filters/i })
    fireEvent.click(resetBtn)

    await waitFor(() => {
      expect(screen.getByText('refweir-agent')).toBeInTheDocument()
    })
  })

  it('filters capability leases table by search and status filter in demo mode', async () => {
    vi.mocked(api.isDemoModeActive).mockReturnValue(true)
    render(<AgentConsoleView />)

    const leasesTab = screen.getByText('Capability Leases')
    fireEvent.click(leasesTab)

    expect(screen.getByText('Issued Agent Capability Leases & Audited State')).toBeInTheDocument()
    expect(screen.getByText('agent:refweir-autonomous-worker')).toBeInTheDocument()

    const searchInput = screen.getByPlaceholderText(/Search by agent or repo.../i)
    fireEvent.change(searchInput, { target: { value: 'reviewer-bot' } })

    expect(screen.getByText('agent:security-reviewer-bot')).toBeInTheDocument()
    expect(screen.queryByText('agent:refweir-autonomous-worker')).not.toBeInTheDocument()
  })

  it('starts with 0 mock leases and honest empty KPIs in live idle mode, uses active repo prop, and reports lease errors without alert()', async () => {
    vi.mocked(api.getAgentActivities).mockResolvedValueOnce([])
    vi.mocked(api.issueAgentLease).mockRejectedValueOnce(new Error('401 Unauthorized'))
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {})

    render(
      <AgentConsoleView
        repo={{
          ownerSlug: 'acme',
          name: 'demo',
          description: '',
          defaultBranch: 'main',
          isPrivate: false,
          starsCount: 0,
          forksCount: 0,
          updatedAt: 'Now',
          cloneUrlHttp: 'http://127.0.0.1:8080/acme/demo.git',
          cloneUrlSsh: 'git@127.0.0.1:2222/acme/demo.git',
        }}
      />
    )

    await waitFor(() => {
      expect(screen.queryByText('refweir-agent')).not.toBeInTheDocument()
    })

    // No fabricated 100% / ~12ms / Active Fleet 1 on zero activities
    expect(screen.queryByText('~12ms')).not.toBeInTheDocument()
    expect(screen.queryByText('100%')).not.toBeInTheDocument()
    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(2)

    // Capability Leases starts empty (0) and defaults target repo to acme/demo
    fireEvent.click(screen.getByText('Capability Leases'))
    expect(screen.queryByText('agent:refweir-autonomous-worker')).not.toBeInTheDocument()
    expect(screen.getByDisplayValue('acme/demo')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /sign & issue capability lease/i }))
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/401 Unauthorized/i)
    })
    expect(alertSpy).not.toHaveBeenCalled()
    alertSpy.mockRestore()
  })

  it('switches to Workflow Topology tab and displays interactive containment graph', async () => {
    render(<AgentConsoleView />)

    const topologyTab = screen.getByText('Workflow Topology')
    fireEvent.click(topologyTab)

    expect(screen.getByText(/Interactive Capability & Governance Topology/i)).toBeInTheDocument()
    expect(screen.getByText('1. Agent Fleet')).toBeInTheDocument()
    expect(screen.getByText('2. Capability Weir')).toBeInTheDocument()
    expect(screen.getByText('3. Policy Gates')).toBeInTheDocument()
    expect(screen.getByText('4. Mainline Branch')).toBeInTheDocument()
    expect(screen.getByText('0 Allowed')).toBeInTheDocument()
    expect(screen.getByText('Direct Pushes Blocked')).toBeInTheDocument()
  })

  it('toggles expansion of activity event for detailed payload inspection', async () => {
    render(<AgentConsoleView />)

    await waitFor(() => {
      expect(screen.getByText('refweir-agent')).toBeInTheDocument()
    })

    const inspectBtn = screen.getByRole('button', { name: /inspect/i })
    fireEvent.click(inspectBtn)

    expect(screen.getByText(/Full Request Payload/i)).toBeInTheDocument()
    expect(screen.getByText(/Detailed Response/i)).toBeInTheDocument()
  })

  it('displays TTL progress and countdown in capability leases table', async () => {
    render(<AgentConsoleView />)

    const leasesTab = screen.getByText('Capability Leases')
    fireEvent.click(leasesTab)

    expect(screen.getByText('TTL Progress & Expiry')).toBeInTheDocument()
  })
})

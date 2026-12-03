import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import React from 'react'
import App, { ViewFallback } from '../App'
import * as api from '@/lib/api'
import { useUIStore } from '@/lib/store'

vi.mock('@/lib/api', async () => {
  const actual = await vi.importActual<typeof api>('@/lib/api')
  return {
    ...actual,
    checkActiveSession: vi.fn().mockResolvedValue({
      authenticated: true,
      user: {
        id: 'u-admin-1',
        name: 'Roshan Ravani',
        login: 'shiva',
        email: 'roshan@refweir.dev',
        role: 'admin',
        status: 'active',
        createdAt: '2026-01-01T00:00:00Z',
      },
    }),
    getRepoInfo: vi.fn().mockResolvedValue({
      ownerSlug: 'shiva',
      name: 'refweir.dev',
      description: 'Sovereign Git forge for agents and teams with MCP',
      defaultBranch: 'main',
      isPrivate: false,
      starsCount: 284,
      forksCount: 36,
      updatedAt: 'Just now',
      cloneUrlHttp: 'http://localhost:8080/shiva/refweir.dev.git',
      cloneUrlSsh: 'git@localhost:shiva/refweir.dev.git',
    }),
    getFiles: vi.fn().mockResolvedValue([
      { name: 'cmd', path: 'cmd', type: 'tree', size: 0, lastCommitMessage: 'refactor cmd', lastCommitDate: '2 hours ago' },
      { name: 'README.md', path: 'README.md', type: 'blob', size: 1024, lastCommitMessage: 'update docs', lastCommitDate: '1 hour ago' },
    ]),
    getFileContent: vi.fn().mockResolvedValue('# refweir.dev\nSovereign Git forge for agents.'),
    getCommits: vi.fn().mockResolvedValue([
      {
        sha: '5c92f551234567890abcdef',
        shortSha: '5c92f55',
        message: 'feat: add enterprise auth',
        author: { name: 'Roshan Ravani', email: 'roshan@refweir.dev', isAgent: false },
        timestamp: '2026-10-15T08:00:00Z',
        verified: true,
      },
    ]),
    getPullRequests: vi.fn().mockResolvedValue([
      {
        id: 'pr-4',
        number: 4,
        title: 'feat: add SAML/OIDC SSO enterprise authentication',
        state: 'open',
        author: { name: 'Roshan Ravani', isAgent: false },
        sourceBranch: 'feat/enterprise-auth',
        targetBranch: 'main',
        createdAt: '2026-10-15T07:00:00Z',
        description: 'Implements SAML 2.0 and OIDC identity federation',
        commitsCount: 3,
        changedFilesCount: 8,
      },
    ]),
    fetchUserSSHKeys: vi.fn().mockResolvedValue([]),
    fetchUserTokens: vi.fn().mockResolvedValue([]),
  }
})

describe('App End-to-End Navigation', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.history.replaceState({}, '', '/')
  })

  it('renders repository overview with Code tab active by default', async () => {
    render(<App />)

    await waitFor(() => {
      expect(screen.getAllByText('refweir.dev').length).toBeGreaterThan(0)
    })
    expect(screen.getByRole('tab', { name: /code/i })).toHaveAttribute('aria-selected', 'true')
  })

  it('navigates to Issues view when clicking Issues tab', async () => {
    render(<App />)

    const issuesTab = screen.getByRole('tab', { name: /issues/i })
    fireEvent.click(issuesTab)

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/is:issue/i)).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /new issue/i })).toBeInTheDocument()
    })
  })

  it('navigates to Pull Requests view when clicking PRs tab', async () => {
    render(<App />)

    const prTab = screen.getByRole('tab', { name: /pull requests/i })
    fireEvent.click(prTab)

    await waitFor(() => {
      expect(screen.getByText('feat: add SAML/OIDC SSO enterprise authentication')).toBeInTheDocument()
    })
  })

  it('navigates to Commits view when clicking Commits tab', async () => {
    render(<App />)

    const commitsTab = screen.getByRole('tab', { name: /commits/i })
    fireEvent.click(commitsTab)

    await waitFor(() => {
      expect(screen.getByText('feat: add enterprise auth')).toBeInTheDocument()
    })
  })

  it('navigates to Releases view when clicking Releases tab', async () => {
    render(<App />)

    const releasesTab = screen.getByRole('tab', { name: /releases/i })
    fireEvent.click(releasesTab)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /draft a new release/i })).toBeInTheDocument()
    })
  })

  it('navigates to Repository Settings view when clicking Settings tab', async () => {
    render(<App />)

    const settingsTab = screen.getByRole('tab', { name: /settings/i })
    fireEvent.click(settingsTab)

    await waitFor(() => {
      expect(screen.getByText('Repository Settings')).toBeInTheDocument()
      expect(screen.getByText('General Repository Configuration')).toBeInTheDocument()
      expect(screen.getByText('Pull Request Merge Buttons')).toBeInTheDocument()
    }, { timeout: 3000 })
  })

  it('navigates to Enterprise Settings view via the user avatar menu', async () => {
    render(<App />)

    await waitFor(() => {
      expect(screen.getByTitle(/signed in as @shiva/i)).toBeInTheDocument()
    })

    const avatarBtn = screen.getByTitle(/signed in as @shiva/i)
    fireEvent.click(avatarBtn)

    const adminItem = screen.getByText('Enterprise Settings')
    fireEvent.click(adminItem)

    await waitFor(() => {
      expect(screen.getByText('Cluster Health & Metrics')).toBeInTheDocument()
      expect(screen.getByText('Audit Log & Security')).toBeInTheDocument()
      expect(screen.queryByText('Single Sign-On (SAML/OIDC)')).not.toBeInTheDocument()
      expect(screen.queryByText('User Directory & SCIM')).not.toBeInTheDocument()
    })
  })

  it('navigates to User Profile view via the user avatar menu', async () => {
    render(<App />)

    await waitFor(() => {
      expect(screen.getByTitle(/signed in as @shiva/i)).toBeInTheDocument()
    })

    // Click user avatar to open dropdown
    const avatarBtn = screen.getByTitle(/signed in as @shiva/i)
    fireEvent.click(avatarBtn)

    // Click "Your profile"
    const profileItem = screen.getByText('Your profile')
    fireEvent.click(profileItem)

    await waitFor(() => {
      expect(screen.getByText('Roshan Ravani')).toBeInTheDocument()
      expect(screen.getByText('@shiva')).toBeInTheDocument()
      expect(screen.getByText(/contributions in the last year/i)).toBeInTheDocument()
    })
  })

  it('navigates to Global Enterprise Feed when clicking the refweir.dev brand logo', async () => {
    render(<App />)

    const brandBtn = screen.getByTitle('Go to Enterprise Home Feed')
    fireEvent.click(brandBtn)

    await waitFor(() => {
      expect(screen.getByText('Activity')).toBeInTheDocument()
      expect(screen.getByText('Cluster Telemetry')).toBeInTheDocument()
    })
  })

  it('renders inside AppShell when newShell is active in store, and maps rail navigation to views', async () => {
    useUIStore.setState({ newShell: true })
    try {
      render(<App />)

      await waitFor(() => {
        expect(screen.getByRole('tablist', { name: /global navigation/i })).toBeInTheDocument()
      })

      expect(screen.getByRole('tab', { name: /repos/i })).toHaveAttribute('aria-selected', 'true')

      const runsTab = screen.getByRole('tab', { name: /runs/i })
      fireEvent.click(runsTab)

      await waitFor(() => {
        expect(screen.getByRole('tab', { name: /runs/i })).toHaveAttribute('aria-selected', 'true')
        expect(screen.getByText(/AI Agent Telemetry/i)).toBeInTheDocument()
      })
    } finally {
      useUIStore.setState({ newShell: false })
    }
  })

  it('shows onboarding checklist exactly once on fresh localStorage, and skip persists', async () => {
    localStorage.clear()
    const { unmount } = render(<App />)

    await waitFor(() => {
      expect(screen.getByRole('dialog', { name: /refweir quickstart checklist/i })).toBeInTheDocument()
    })
    expect(screen.getByText('Create Personal Access Token')).toBeInTheDocument()

    const skipBtn = screen.getByRole('button', { name: /skip/i })
    fireEvent.click(skipBtn)

    expect(localStorage.getItem('refweir_onboarding_tour_completed')).toBe('true')
    unmount()

    render(<App />)
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: /refweir quickstart checklist/i })).not.toBeInTheDocument()
    })
  })

  it('renders ViewFallback with accessible status role, polite live region, and CLS min-height', () => {
    const { container } = render(<ViewFallback />)
    const fallback = container.querySelector('[role="status"]')
    expect(fallback).toBeInTheDocument()
    expect(fallback).toHaveAttribute('aria-live', 'polite')
    expect(fallback?.className).toContain('min-h-[450px]')
    expect(fallback?.className).toContain('animate-pulse')
    const loader = fallback?.querySelector('svg')
    expect(loader).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByText('Loading view...')).toBeInTheDocument()
  })

  it('synchronizes active tab changes to URL query parameter', async () => {
    window.history.replaceState({}, '', '/?notour=1')
    render(<App />)

    fireEvent.click(screen.getByRole('tab', { name: /issues/i }))
    await waitFor(() => {
      expect(new URLSearchParams(window.location.search).get('tab')).toBe('issues')
    })
  })
})

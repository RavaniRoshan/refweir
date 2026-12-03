import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { RepoOverview } from '../RepoOverview'
import * as api from '@/lib/api'

vi.mock('@/lib/api', async () => {
  const actual = await vi.importActual<any>('@/lib/api')
  return {
    ...actual,
    getFiles: vi.fn(),
    getFileContent: vi.fn(),
    getBranches: vi.fn().mockResolvedValue([]),
    getCommits: vi.fn().mockResolvedValue([]),
    commitFile: vi.fn(),
    searchRepoSymbols: vi.fn(),
    isDemoModeActive: vi.fn(() => false),
  }
})

describe('RepoOverview Component', () => {
  const mockRepo = {
    ownerSlug: 'shiva',
    name: 'refweir.dev',
    description: '',
    defaultBranch: 'main',
    isPrivate: false,
    starsCount: 12,
    forksCount: 3,
    updatedAt: 'Just now',
    cloneUrlHttp: 'http://127.0.0.1:8080/shiva/refweir.dev.git',
    cloneUrlSsh: 'git@127.0.0.1:2222/shiva/refweir.dev.git',
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders canonical Refweir Quick Setup screen when repository is empty', async () => {
    vi.mocked(api.getFiles).mockResolvedValueOnce([])

    render(
      <RepoOverview
        repo={mockRepo}
        onSelectCommits={vi.fn()}
        onSelectAgentConsole={vi.fn()}
      />
    )

    await waitFor(() => {
      expect(
        screen.getByText(/quick setup — if you've done this kind of thing before/i)
      ).toBeDefined()
    })

    expect(screen.getByText(/…or create a new repository on the command line/i)).toBeDefined()
    expect(screen.getByText(/…or push an existing repository from the command line/i)).toBeDefined()
    expect(screen.getByText(/…or initialize with an autonomous ai coding agent/i)).toBeDefined()
  })

  it('renders files table and README when repository has files', async () => {
    vi.mocked(api.getFiles).mockResolvedValueOnce([
      {
        name: 'README.md',
        path: 'README.md',
        type: 'blob',
        size: 128,
        lastCommitMessage: 'Initial commit: create README.md',
        lastCommitDate: 'Just now',
      },
      {
        name: 'main.go',
        path: 'main.go',
        type: 'blob',
        size: 256,
        lastCommitMessage: 'feat: bootstrap server',
        lastCommitDate: 'Just now',
      },
    ])
    vi.mocked(api.getFileContent).mockResolvedValueOnce('# refweir.dev\n\nPure Go Git Forge')

    render(
      <RepoOverview
        repo={mockRepo}
        onSelectCommits={vi.fn()}
        onSelectAgentConsole={vi.fn()}
      />
    )

    await waitFor(() => {
      expect(screen.getAllByText('README.md').length).toBeGreaterThanOrEqual(1)
      expect(screen.getByText('main.go')).toBeDefined()
    })

    expect(screen.getAllByText('Initial commit: create README.md').length).toBeGreaterThanOrEqual(1)
  })

  it('opens CreateFileModal when clicking Add file button', async () => {
    vi.mocked(api.getFiles).mockResolvedValueOnce([])

    render(
      <RepoOverview
        repo={mockRepo}
        onSelectCommits={vi.fn()}
        onSelectAgentConsole={vi.fn()}
      />
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /add file/i })).toBeDefined()
    })

    fireEvent.click(screen.getByRole('button', { name: /add file/i }))

    expect(screen.getByRole('heading', { name: /create new file/i })).toBeDefined()
  })

  it('browses subdirectories on click, renders breadcrumbs, live branches, latest commit, and formatted Markdown README', async () => {
    vi.mocked(api.getFiles)
      .mockResolvedValueOnce([
        {
          name: 'cmd',
          path: 'cmd',
          type: 'tree',
          size: 0,
          lastCommitMessage: 'Commit update',
          lastCommitDate: 'Recently',
        },
        {
          name: 'README.md',
          path: 'README.md',
          type: 'blob',
          size: 64,
          lastCommitMessage: 'Commit update',
          lastCommitDate: 'Recently',
        },
      ])
      .mockResolvedValueOnce([
        {
          name: 'server.go',
          path: 'cmd/server.go',
          type: 'blob',
          size: 512,
          lastCommitMessage: 'Commit update',
          lastCommitDate: 'Recently',
        },
      ])

    vi.mocked(api.getFileContent).mockResolvedValueOnce('# Demo Heading\n\nWelcome with `inline-code`.')
    vi.mocked(api.getBranches).mockResolvedValueOnce([
      { name: 'main', sha: '1111111', isDefault: true },
      { name: 'agent/fix-1', sha: '2222222', isDefault: false },
    ])
    vi.mocked(api.getCommits).mockResolvedValueOnce([
      {
        sha: 'abcdef1234567890',
        shortSha: 'abcdef1',
        message: 'feat: real initial commit',
        author: { name: 'acme', email: 'admin@refweir.dev', isAgent: false },
        timestamp: '2026-12-03T00:00:00Z',
        verified: false,
      },
    ])

    render(
      <RepoOverview
        repo={mockRepo}
        onSelectCommits={vi.fn()}
        onSelectAgentConsole={vi.fn()}
      />
    )

    // Markdown heading rendered cleanly (not raw "# Demo Heading")
    const mdHeading = await screen.findByRole('heading', { name: 'Demo Heading' })
    expect(mdHeading.tagName).toBe('H1')
    expect(screen.getByText('inline-code')).toBeInTheDocument()

    // Live branch switcher & latest commit message shown
    expect(screen.getByRole('option', { name: 'agent/fix-1' })).toBeInTheDocument()
    expect(screen.getByText('feat: real initial commit')).toBeInTheDocument()
    expect(screen.getByText('abcdef1')).toBeInTheDocument()

    // Click directory "cmd" -> loads nested tree & breadcrumb
    fireEvent.click(screen.getByText('cmd'))

    await waitFor(() => {
      expect(api.getFiles).toHaveBeenCalledWith('shiva', 'refweir.dev', 'main', 'cmd')
    })
    expect(await screen.findByText('server.go')).toBeInTheDocument()
  })
})

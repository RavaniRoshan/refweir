import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { PullRequestsView } from '../PullRequestsView'
import * as api from '@/lib/api'

vi.mock('@/lib/api', async () => {
  const actual = await vi.importActual<typeof api>('@/lib/api')
  return {
    ...actual,
    getPullRequests: vi.fn(),
    mergePullRequest: vi.fn(),
    triggerAgentReview: vi.fn(),
    fetchRulesets: vi.fn().mockResolvedValue([]),
  }
})

describe('PullRequestsView Component', () => {
  const mockPRs = [
    {
      number: 104,
      title: 'feat: add capability lease protocol',
      body: 'Implements scoped HMAC branch capability leases.',
      state: 'open' as const,
      author: 'roshan',
      headRef: 'feature/agent-leases',
      baseRef: 'main',
      createdAt: '2 hours ago',
      comments: [
        { id: 'c1', author: 'roshan', isAgent: false, createdAt: '1 hour ago', body: 'Initial implementation.' },
      ],
      checks: [
        { id: 'chk1', name: 'Go Build & Test Matrix', status: 'completed' as const, conclusion: 'success' as const, duration: '4.2s' },
      ],
      labels: [{ name: 'enhancement', color: '#0284c7' }],
      diffHunks: [
        { oldPath: 'pkg/agentlease/lease.go', newPath: 'pkg/agentlease/lease.go', additions: 14, deletions: 2, hunk: '@@ -1,4 +1,16 @@\n+func New()' },
      ],
    },
    {
      number: 103,
      title: 'fix: handle sqlite wal sync edge-case',
      state: 'merged' as const,
      author: 'alex',
      headRef: 'bugfix/sqlite-wal',
      baseRef: 'main',
      createdAt: '1 day ago',
      comments: [],
      checks: [],
      labels: [{ name: 'bug', color: '#e11d48' }],
      diffHunks: [],
    },
  ]

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(api.getPullRequests).mockResolvedValue(mockPRs)
  })

  it('loads and renders list of pull requests with filter badges', async () => {
    render(<PullRequestsView />)

    expect(await screen.findByText('feat: add capability lease protocol')).toBeInTheDocument()
    expect(screen.getByText(/1 Open/i)).toBeInTheDocument()
    expect(screen.getByText(/1 Closed/i)).toBeInTheDocument()
  })

  it('filters pull requests when clicking Closed tab', async () => {
    render(<PullRequestsView />)

    expect(await screen.findByText('feat: add capability lease protocol')).toBeInTheDocument()

    // Click on Closed filter
    fireEvent.click(screen.getByText(/1 Closed/i))

    // Closed PR should appear in filtered list
    expect(await screen.findByText('fix: handle sqlite wal sync edge-case')).toBeInTheDocument()
  })

  it('displays PR details with canonical two-column layout and UnderlineNav', async () => {
    render(<PullRequestsView />)

    const prRow = await screen.findByText('feat: add capability lease protocol')
    fireEvent.click(prRow)

    // Details header assertions
    expect(await screen.findByRole('heading', { level: 1, name: /feat: add capability lease protocol/i })).toBeInTheDocument()
    expect(screen.getByText(/#104/i)).toBeInTheDocument()
    expect(screen.getByText(/wants to merge 1 commit into/i)).toBeInTheDocument()

    // UnderlineNav tabs inside PR
    expect(screen.getByRole('button', { name: /conversation/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /checks/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /files changed/i })).toBeInTheDocument()

    // Right sidebar assertions
    expect(screen.getByText('Reviewers')).toBeInTheDocument()
    expect(screen.getByText('Assignees')).toBeInTheDocument()
    expect(screen.getByText('Ruleset Protection')).toBeInTheDocument()
  })

  it('allows filtering pull requests by search query and clearing the search', async () => {
    render(<PullRequestsView />)

    expect(await screen.findByText('feat: add capability lease protocol')).toBeInTheDocument()

    const searchInput = screen.getByPlaceholderText(/filter pull requests/i)
    fireEvent.change(searchInput, { target: { value: 'nonexistent-pr-xyz' } })

    expect(screen.getByText('No pull requests match your search')).toBeInTheDocument()

    const clearBtn = screen.getByRole('button', { name: 'Clear search query' })
    fireEvent.click(clearBtn)

    expect(await screen.findByText('feat: add capability lease protocol')).toBeInTheDocument()
  })

  it('renders actual PR body markdown, closed unmerged PRs, functional Author/Sort controls, and live rulesets', async () => {
    vi.mocked(api.fetchRulesets).mockResolvedValueOnce([
      {
        id: 'rs-1',
        name: 'Mainline Policy',
        enforcement: 'active',
        kind: 'branch',
        includedRefNames: ['refs/heads/main'],
        rules: [
          { type: 'pull_request', parameters: { required_approving_review_count: 2 } },
          { type: 'required_signatures', parameters: {} },
          { type: 'non_fast_forward', parameters: {} },
        ],
      },
    ])
    vi.mocked(api.getPullRequests).mockResolvedValueOnce([
      ...mockPRs,
      {
        number: 102,
        title: 'chore: closed draft experiment',
        state: 'closed',
        author: 'bob',
        headRef: 'exp/test',
        baseRef: 'main',
        createdAt: '2 days ago',
        comments: [],
        checks: [],
        labels: [],
        diffHunks: [],
      },
    ])

    render(<PullRequestsView />)

    expect(await screen.findByText('feat: add capability lease protocol')).toBeInTheDocument()
    expect(screen.getByText(/2 Closed/i)).toBeInTheDocument()

    // Author filter control filters rows cleanly
    const authorSelect = screen.getByLabelText(/filter by author/i)
    fireEvent.change(authorSelect, { target: { value: 'roshan' } })
    expect(screen.getByText('feat: add capability lease protocol')).toBeInTheDocument()

    // Open PR detail & verify body + live ruleset rendered instead of boilerplate
    fireEvent.click(screen.getByText('feat: add capability lease protocol'))
    expect(await screen.findByText('Implements scoped HMAC branch capability leases.')).toBeInTheDocument()
    expect(await screen.findByText(/2 approving review/i)).toBeInTheDocument()
  })
})

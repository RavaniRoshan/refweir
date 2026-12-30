import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/react'
import React from 'react'
import { CodebaseHome } from '../CodebaseHome'
import { RepoHeaderBar } from '../RepoHeaderBar'
import { CodeTour, type TourSection } from '../CodeTour'
import { PRReviewLayout } from '../PRReviewLayout'
import type { RepositoryRecord } from '@/lib/types'

const makeRepo = (n: number): RepositoryRecord => ({
  id: `repo-${n}`,
  name: `repo-${n}`,
  full_name: `acme/repo-${n}`,
  default_branch: 'main',
  visibility: n % 2 ? 'private' : 'public',
  is_private: Boolean(n % 2),
  clone_url: `http://localhost:8080/acme/repo-${n}.git`,
  web_url: `http://localhost:8080/acme/repo-${n}`,
  updated_at: `${n} days ago`,
})

const sections: TourSection[] = [
  {
    id: 'overview',
    title: 'Overview',
    files: ['src/hooks/deliver.ts'],
    summary: 'Deliveries move onto a queue with a capability lease.',
    glossary: { lease: 'A short-lived, cryptographically scoped capability token.' },
  },
  { id: 'tests', title: 'Tests', files: ['src/hooks/deliver.test.ts'] },
]

describe('Origin-inspired CodebaseHome', () => {
  it('renders codebase header, recently viewed cards, and all repos table', () => {
    const onSelectRepo = vi.fn()
    const repos = Array.from({ length: 12 }, (_, i) => makeRepo(i + 1))
    render(
      <CodebaseHome
        repos={repos}
        codebaseName="acme"
        onSelectRepo={onSelectRepo}
        onCreateRepo={vi.fn()}
        onSyncRepo={vi.fn()}
        onOpenSettings={vi.fn()}
      />
    )

    expect(screen.getByRole('heading', { name: 'acme' })).toBeInTheDocument()
    expect(screen.getByText('Create and browse your Refweir repositories.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Recently Viewed' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'All Repos' })).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Find repo...')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Sync from GitHub/i })).toBeInTheDocument()
    expect(screen.getByText('Showing 1–10 of 12')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByText('Showing 11–12 of 12')).toBeInTheDocument()

    fireEvent.change(screen.getByPlaceholderText('Find repo...'), { target: { value: 'repo-3' } })
    expect(screen.getByText('Showing 1–1 of 1')).toBeInTheDocument()
  })

  it('selects a repo from the table and shows authentic empty state', () => {
    const onSelectRepo = vi.fn()
    const { rerender } = render(<CodebaseHome repos={[makeRepo(1)]} onSelectRepo={onSelectRepo} />)
    const table = screen.getByRole('table', { name: 'All repositories' })
    fireEvent.click(within(table).getByRole('button', { name: 'repo-1' }))
    expect(onSelectRepo).toHaveBeenCalledWith(makeRepo(1))

    rerender(<CodebaseHome repos={[]} />)
    expect(screen.getByText(/No repositories yet/i)).toBeInTheDocument()
  })
})

describe('Origin-inspired RepoHeaderBar', () => {
  const props = {
    owner: 'acme',
    repo: 'demo',
    activeTab: 'code' as const,
    onTabChange: vi.fn(),
    cloneUrlHttp: 'http://localhost:8080/acme/demo.git',
    cloneUrlSsh: 'git@localhost:2222/acme/demo.git',
    branches: ['main', 'agent/qa-1'],
  }

  beforeEach(() => {
    vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('renders breadcrumb, tabs, T shortcut, and clone dropdown', () => {
    render(<RepoHeaderBar {...props} openPrCount={3} />)
    expect(screen.getByText('Codebase')).toBeInTheDocument()
    expect(screen.getByText('acme')).toBeInTheDocument()
    expect(screen.getByText('demo')).toBeInTheDocument()
    const prTab = screen.getByRole('tab', { name: /Pull Requests/i })
    expect(prTab).toBeInTheDocument()
    expect(within(prTab).getByText('3')).toBeInTheDocument()

    fireEvent.keyDown(window, { key: 't' })
    expect(document.activeElement?.id).toBe('origin-repo-search')

    fireEvent.click(screen.getByRole('button', { name: /Code/i }))
    const dialog = screen.getByRole('dialog', { name: 'Clone repository' })
    expect(within(dialog).getByText('git clone http://localhost:8080/acme/demo.git')).toBeInTheDocument()
    fireEvent.click(within(dialog).getByRole('tab', { name: /ssh/i }))
    expect(within(dialog).getByText('git clone git@localhost:2222/acme/demo.git')).toBeInTheDocument()
    fireEvent.click(within(dialog).getByRole('tab', { name: /cli/i }))
    expect(within(dialog).getByText(/refweird bootstrap/i)).toBeInTheDocument()
  })
})

describe('Origin-inspired CodeTour', () => {
  it('toggles Diff/Tour with T and syncs section viewed checkboxes', () => {
    const onModeChange = vi.fn()
    const onViewedFilesChange = vi.fn()
    const onAddToChat = vi.fn()
    const { rerender } = render(
      <CodeTour
        sections={sections}
        mode="diff"
        onModeChange={onModeChange}
        viewedFiles={[]}
        onViewedFilesChange={onViewedFilesChange}
        onAddToChat={onAddToChat}
        onAskAgent={vi.fn()}
      >
        <div>Diff content</div>
      </CodeTour>
    )

    expect(screen.getByText('Diff content')).toBeInTheDocument()
    fireEvent.keyDown(window, { key: 't' })
    expect(onModeChange).toHaveBeenCalledWith('tour')

    rerender(
      <CodeTour
        sections={sections}
        mode="tour"
        onModeChange={onModeChange}
        viewedFiles={[]}
        onViewedFilesChange={onViewedFilesChange}
        onAddToChat={onAddToChat}
        onAskAgent={vi.fn()}
      >
        <div>Diff content</div>
      </CodeTour>
    )
    expect(screen.getAllByText('Overview').length).toBeGreaterThan(0)
    expect(screen.getByText('lease').getAttribute('title')).toMatch(/cryptographically scoped capability token/i)

    fireEvent.click(screen.getByLabelText('Mark Overview viewed'))
    expect(onViewedFilesChange).toHaveBeenCalledWith(['src/hooks/deliver.ts'])

    fireEvent.click(screen.getByLabelText('Add Overview to chat'))
    expect(onAddToChat).toHaveBeenCalledWith(sections[0])
    expect(screen.getByRole('button', { name: /Ask Refweir/i })).toBeInTheDocument()
  })
})

describe('Origin-inspired PRReviewLayout', () => {
  it('renders status, tabs, ready callout, and sidebar empty states', () => {
    const onMerge = vi.fn()
    render(
      <PRReviewLayout
        number={212}
        title="Move webhook retries onto a queue"
        state="open"
        author="agent-qa"
        owner="acme"
        repo="checkout"
        baseBranch="main"
        headBranch="agent/retries"
        activeTab="changes"
        onTabChange={vi.fn()}
        checksPassing={11}
        checksTotal={11}
        readyToMerge
        onMerge={onMerge}
      >
        <div>Diff body</div>
      </PRReviewLayout>
    )

    expect(screen.getByText(/Move webhook retries onto a queue/i)).toBeInTheDocument()
    expect(screen.getByText('#212')).toBeInTheDocument()
    expect(screen.getByText('Ready to merge')).toBeInTheDocument()
    expect(screen.getByText('11 / 11 Passing Checks')).toBeInTheDocument()
    expect(screen.getByText('No reviewers assigned')).toBeInTheDocument()
    expect(screen.getByText('Diff body')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Merge/i }))
    expect(onMerge).toHaveBeenCalled()
  })
})

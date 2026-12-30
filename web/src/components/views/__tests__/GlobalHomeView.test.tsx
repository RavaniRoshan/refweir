import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/react'
import React from 'react'
import { GlobalHomeView } from '../GlobalHomeView'
import { useUIStore } from '@/lib/store'
import * as api from '@/lib/api'

vi.mock('@/lib/api', async () => {
  const actual = await vi.importActual<typeof api>('@/lib/api')
  return {
    ...actual,
    isDemoModeActive: vi.fn().mockReturnValue(true),
  }
})

describe('GlobalHomeView (Origin-inspired codebase home)', () => {
  beforeEach(() => {
    useUIStore.setState({ newShell: true })
  })

  it('renders Recently Viewed cards, All Repos table, and filters by Find repo', () => {
    const onSelectRepo = vi.fn()
    render(<GlobalHomeView onSelectRepo={onSelectRepo} onSelectTab={vi.fn()} />)

    expect(screen.getByRole('heading', { name: 'Recently Viewed' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'All Repos' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Sync from GitHub/i })).toBeInTheDocument()
    const table = screen.getByRole('table', { name: 'All repositories' })
    expect(within(table).getByRole('button', { name: 'refweir.dev' })).toBeInTheDocument()

    fireEvent.change(screen.getByPlaceholderText('Find repo...'), { target: { value: 'terraform' } })
    expect(within(table).getByRole('button', { name: 'iac-terraform-enterprise' })).toBeInTheDocument()
    expect(within(table).queryByRole('button', { name: 'sqlite-git-wal' })).not.toBeInTheDocument()
  })

  it('calls onSelectRepo with full name when clicking a repository', () => {
    const onSelectRepo = vi.fn()
    render(<GlobalHomeView onSelectRepo={onSelectRepo} onSelectTab={vi.fn()} />)

    const table = screen.getByRole('table', { name: 'All repositories' })
    fireEvent.click(within(table).getByRole('button', { name: 'refweir.dev' }))
    expect(onSelectRepo).toHaveBeenCalledWith('shiva/refweir.dev')
  })

  it('opens the Sync from GitHub modal with explicit source-of-truth copy', () => {
    render(<GlobalHomeView onSelectRepo={vi.fn()} onSelectTab={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: /Sync from GitHub/i }))
    expect(screen.getByText(/Refweir keeps a mirror; GitHub stays the source/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument()
  })

  it('exposes Ask Refweir and Settings callbacks', () => {
    const onSelectTab = vi.fn()
    render(<GlobalHomeView onSelectRepo={vi.fn()} onSelectTab={onSelectTab} />)
    fireEvent.click(screen.getByRole('button', { name: /Ask Refweir/i }))
    expect(onSelectTab).toHaveBeenCalledWith('agents')
    fireEvent.click(screen.getByRole('button', { name: /Settings/i }))
    expect(onSelectTab).toHaveBeenCalledWith('settings')
  })
})

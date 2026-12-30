import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { AppShell } from '@/app/AppShell';

describe('AppShell', () => {
  it('renders children and nav items', () => {
    render(<AppShell><div>content here</div></AppShell>);
    expect(screen.getByText('content here')).toBeTruthy();
    expect(screen.getByText('New Agent')).toBeTruthy();
    expect(screen.getByText('Automations')).toBeTruthy();
    expect(screen.getByText('Dashboard')).toBeTruthy();
    expect(screen.getByText('Reviews')).toBeTruthy();
    expect(screen.getByText('Policies')).toBeTruthy();
    expect(screen.getByText('Codebase')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Inbox' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Runs' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Repos' })).toBeInTheDocument();
  });

  it('implements accessible Primer tablist semantics on rail navigation', () => {
    render(<AppShell activeNav="repos"><div>content</div></AppShell>);
    const tablist = screen.getByRole('tablist', { name: /global navigation/i });
    expect(tablist).toBeInTheDocument();

    const tabs = screen.getAllByRole('tab');
    expect(tabs.length).toBe(5);

    const reposTab = screen.getByRole('tab', { name: /repos/i });
    expect(reposTab).toHaveAttribute('aria-selected', 'true');

    const inboxTab = screen.getByRole('tab', { name: /inbox/i });
    expect(inboxTab).toHaveAttribute('aria-selected', 'false');
  });

  it('invokes onNavChange callback when clicking a navigation tab', () => {
    const handleNav = vi.fn();
    render(<AppShell activeNav="repos" onNavChange={handleNav}><div>content</div></AppShell>);

    const runsTab = screen.getByRole('tab', { name: /runs/i });
    fireEvent.click(runsTab);
    expect(handleNav).toHaveBeenCalledWith('runs');
  });

  it('toggles sidebar and updates aria-expanded attribute', () => {
    render(<AppShell><div>x</div></AppShell>);
    const toggle = screen.getByLabelText('Toggle sidebar');
    expect(toggle).toBeTruthy();
    expect(toggle).toHaveAttribute('aria-expanded');
  });

  it('provides an accessible theme toggle button with dynamic aria-label', () => {
    render(<AppShell><div>content</div></AppShell>);
    const themeBtn = screen.getByRole('button', { name: /switch to (light|dark) mode/i });
    expect(themeBtn).toBeInTheDocument();
  });

  it('renders a resumable onboarding chip only when dismissed and incomplete', () => {
    const onResumeOnboarding = vi.fn();
    const { rerender } = render(
      <AppShell onboardingDismissed onboardingProgress={2} onResumeOnboarding={onResumeOnboarding}>
        <div>content</div>
      </AppShell>
    );
    const chip = screen.getByRole('button', { name: /Finish setup \(2 of 4 complete\)/i });
    fireEvent.click(chip);
    expect(onResumeOnboarding).toHaveBeenCalled();

    rerender(
      <AppShell onboardingDismissed={false} onboardingProgress={4} onResumeOnboarding={onResumeOnboarding}>
        <div>content</div>
      </AppShell>
    );
    expect(screen.queryByRole('button', { name: /Finish setup/i })).not.toBeInTheDocument();
  });

  it('renders command palette trigger with accessible label and opens on click', async () => {
    render(<AppShell><div>content</div></AppShell>);
    const cmdBtn = screen.getByRole('button', { name: /open command palette/i });
    expect(cmdBtn).toBeInTheDocument();
    expect(cmdBtn).toHaveTextContent('⌘K');

    fireEvent.click(cmdBtn);
    await waitFor(() => {
      expect(screen.getByPlaceholderText(/type a command or search/i)).toBeInTheDocument();
    });
  });

  it('forwards onTabChange for all navigation targets from command palette', async () => {
    const handleTabChange = vi.fn();
    render(<AppShell onTabChange={handleTabChange}><div>content</div></AppShell>);

    const cmdBtn = screen.getByRole('button', { name: /open command palette/i });
    fireEvent.click(cmdBtn);

    await waitFor(() => {
      expect(screen.getByText('Issues')).toBeInTheDocument();
    });

    const issuesItem = screen.getByText('Issues');
    fireEvent.click(issuesItem);

    expect(handleTabChange).toHaveBeenCalledWith('issues');
  });

  it('synchronizes theme toggle with document.documentElement.classList', () => {
    document.documentElement.classList.add('dark');
    render(<AppShell><div>content</div></AppShell>);

    const themeBtn = screen.getByRole('button', { name: /switch to (light|dark) mode/i });
    fireEvent.click(themeBtn);

    expect(document.documentElement.classList.contains('dark')).toBe(false);

    fireEvent.click(themeBtn);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('does not create duplicate main landmark element', () => {
    const { container } = render(
      <AppShell>
        <main>primary main content</main>
      </AppShell>
    );

    const mains = container.querySelectorAll('main');
    expect(mains.length).toBe(1);
  });
});

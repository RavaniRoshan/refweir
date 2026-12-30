import React, { useState, useEffect } from 'react';
import {
  Inbox,
  Play,
  CheckSquare,
  CircleHelp,
  Shield,
  FolderGit2,

  Sun,
  Moon,
  Send,
  Bot,
  LayoutDashboard,
  Box,
  Search,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { useUIStore } from '@/lib/store';
import { CommandPalette } from '@/components/CommandPalette';
import { cn } from '@/lib/utils';

export interface AppShellProps {
  children: React.ReactNode;
  activeNav?: string;
  onNavChange?: (nav: string) => void;
  onTabChange?: (tab: string) => void;
  /** Persistent resume affordance when onboarding was skipped but not completed. */
  onboardingDismissed?: boolean;
  onboardingProgress?: number;
  onResumeOnboarding?: () => void;
}

const NAV_ITEMS = [
  { id: 'inbox', label: 'Inbox', icon: Inbox, short: 'Dashboard', shortIcon: LayoutDashboard },
  { id: 'runs', label: 'Runs', icon: Play, short: 'Automations', shortIcon: Bot },
  { id: 'reviews', label: 'Reviews', icon: CheckSquare, short: 'Reviews', shortIcon: CheckSquare },
  { id: 'policies', label: 'Policies', icon: Shield, short: 'Policies', shortIcon: Shield },
  { id: 'repos', label: 'Repos', icon: FolderGit2, short: 'Codebase', shortIcon: Box },
] as const;

export function AppShell({
  children,
  activeNav,
  onNavChange,
  onTabChange,
  onboardingDismissed = false,
  onboardingProgress = 0,
  onResumeOnboarding,
}: AppShellProps) {
  const { sidebarOpen, setSidebarOpen, theme, setTheme } = useUIStore();
  const [internalNav, setInternalNav] = useState<string>('repos');
  const [paletteOpen, setPaletteOpen] = useState(false);

  const currentNav = activeNav ?? internalNav;

  // Determine current active dark mode status
  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      (typeof document !== 'undefined'
        ? document.documentElement.classList.contains('dark')
        : typeof window !== 'undefined'
        ? window.matchMedia('(prefers-color-scheme: dark)').matches
        : false));

  // Sync document root class when theme state updates
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const applyTheme = () => {
      if (theme === 'system') {
        const matches = mediaQuery.matches;
        document.documentElement.classList.toggle('dark', matches);
        try {
          localStorage.removeItem('refweir_theme');
          localStorage.removeItem('refweir-theme');
        } catch (e) {}
      } else {
        document.documentElement.classList.toggle('dark', theme === 'dark');
        try {
          localStorage.setItem('refweir_theme', theme);
          localStorage.setItem('refweir-theme', theme);
        } catch (e) {}
      }
    };

    applyTheme();

    const handler = () => {
      if (theme === 'system') {
        applyTheme();
      }
    };

    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(isDark ? 'light' : 'dark');
  };

  const handleNav = (id: string) => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setSidebarOpen(false);
    }
    if (onNavChange) {
      onNavChange(id);
    } else {
      setInternalNav(id);
    }

    if (onTabChange) {
      if (id === 'runs') onTabChange('agents');
      else if (id === 'reviews') onTabChange('prs');
      else if (id === 'policies') onTabChange('rulesets');
      else if (id === 'inbox') onTabChange('home');
      else if (id === 'repos') onTabChange('code');
    }
  };

  const handleCommandPaletteTab = (tab: string) => {
    if (onTabChange) {
      onTabChange(tab);
    }
    if (tab === 'agents') handleNav('runs');
    else if (tab === 'prs') handleNav('reviews');
    else if (tab === 'rulesets') handleNav('policies');
    else if (tab === 'home') handleNav('inbox');
    else handleNav('repos');
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]')) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="flex h-screen w-full overflow-hidden overflow-x-clip bg-background text-foreground font-sans">
      {/* Mobile Backdrop Overlay */}
      <div
        className={cn(
          'fixed inset-0 z-30 bg-black/50 backdrop-blur-xs transition-opacity duration-200 md:hidden',
          sidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        )}
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />

      {/* Global rail — Origin-inspired filled pills, top actions, and agent entry */}
      <aside
        className={cn(
          'origin-rail flex flex-col transition-all duration-200 shrink-0 select-none z-40',
          sidebarOpen ? 'max-md:fixed max-md:inset-y-0 max-md:left-0 max-md:w-56 max-md:shadow-2xl md:w-60' : 'w-14'
        )}
      >
        <div className="flex h-12 items-center justify-between px-3 border-b border-hairline">
          <div className="flex items-center gap-2 min-w-0">
            <Box className="w-4 h-4 text-text-1 shrink-0" aria-hidden="true" />
            {sidebarOpen && <span className="font-semibold text-sm text-text-1 tracking-tight">Refweir</span>}
          </div>
          <div className="flex items-center gap-0.5">
            {sidebarOpen && (
              <button
                onClick={() => setPaletteOpen(true)}
                className="text-text-2 hover:text-text-1 cursor-pointer p-1 rounded-md hover:bg-raised transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-primary"
                aria-label="Search navigation"
              >
                <Search className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="text-text-2 hover:text-text-1 cursor-pointer p-1 rounded-md hover:bg-raised transition-colors flex items-center justify-center focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-primary"
              aria-label="Toggle sidebar"
              aria-expanded={sidebarOpen}
            >
              {sidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="px-2 pt-2.5 space-y-1">
          <button
            onClick={() => { if (onTabChange) onTabChange('agents'); else handleNav('runs') }}
            className="origin-nav-pill"
            data-active={currentNav === 'runs'}
            aria-label="New Agent"
            title={!sidebarOpen ? 'New Agent' : undefined}
          >
            <Send className="w-4 h-4 shrink-0" />
            {sidebarOpen && <span>New Agent</span>}
          </button>
        </div>

        <nav
          className="flex-1 overflow-y-auto py-2 space-y-0.5 px-2"
          role="tablist"
          aria-label="Global navigation"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.shortIcon;
            const isActive = currentNav === item.id;
            return (
              <button
                key={item.id}
                role="tab"
                aria-selected={isActive}
                aria-label={item.label}
                onClick={() => handleNav(item.id)}
                title={!sidebarOpen ? item.label : undefined}
                data-active={isActive}
                className={cn('origin-nav-pill', !sidebarOpen && 'justify-center px-0')}
              >
                <Icon className={cn('w-4 h-4 shrink-0', isActive ? 'text-text-1' : 'text-text-2')} />
                {sidebarOpen && <span>{item.short}</span>}
              </button>
            );
          })}
        </nav>

        {onboardingDismissed && onboardingProgress < 4 && onResumeOnboarding && (
          <div className="border-t border-hairline px-2 pt-2">
            <button
              type="button"
              onClick={onResumeOnboarding}
              className="origin-nav-pill"
              aria-label={`Finish setup (${onboardingProgress} of 4 complete)`}
              title={!sidebarOpen ? `Finish setup (${onboardingProgress}/4)` : undefined}
            >
              <CircleHelp className="w-4 h-4 shrink-0 text-signal" />
              {sidebarOpen && <span className="truncate">Finish setup ({onboardingProgress}/4)</span>}
            </button>
          </div>
        )}

        <div className="border-t border-hairline p-2">
          <button
            onClick={toggleTheme}
            className={cn(
              'origin-nav-pill',
              !sidebarOpen && 'justify-center px-0'
            )}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={!sidebarOpen ? (isDark ? 'Switch to light mode' : 'Switch to dark mode') : undefined}
          >
            {isDark ? (
              <Sun className="w-4 h-4 shrink-0 text-signal" />
            ) : (
              <Moon className="w-4 h-4 shrink-0 text-text-2" />
            )}
            {sidebarOpen && <span>{isDark ? 'Light' : 'Dark'}</span>}
          </button>
        </div>
      </aside>

      {/* Main content container (div rather than nested main to preserve single main landmark) */}
      <div className="flex-1 overflow-y-auto flex flex-col min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-10 flex h-12 shrink-0 items-center justify-between border-b border-border bg-canvas/80 px-4 backdrop-blur">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-text-1 capitalize">{currentNav}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPaletteOpen(true)}
              className="flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs text-text-3 hover:text-text-1 hover:border-hairline cursor-pointer transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-primary"
              aria-label="Open command palette"
            >
              <kbd className="font-mono text-xs">⌘K</kbd>
            </button>
          </div>
        </header>

        <div className="flex-1 min-h-0">{children}</div>
      </div>

      {/* Integrated Command Palette */}
      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        onTabChange={handleCommandPaletteTab}
      />
    </div>
  );
}

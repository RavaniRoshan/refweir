import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { GitMerge, CheckCircle2, ChevronDown, Check, AlertCircle } from 'lucide-react'
import { Button } from './Button'
import { cn } from '@/lib/utils'

export interface MergeBoxProps {
  onMerge: (method: 'merge' | 'squash' | 'rebase', commitTitle?: string, commitMessage?: string) => void
  disabled?: boolean
  defaultMethod?: 'merge' | 'squash' | 'rebase'
  defaultTitle?: string
  defaultMessage?: string
  className?: string
  checksPassed?: boolean
  isMerged?: boolean
  autoMergeEnabled?: boolean
  autoMergeMethod?: 'merge' | 'squash' | 'rebase'
  onToggleAutoMerge?: (enabled: boolean, method: 'merge' | 'squash' | 'rebase') => Promise<void> | void
  agentReviewBlocker?: {
    blocked: boolean
    summary?: string
    violationsCount?: number
  }
}

/**
 * Refweir Canonical Pull Request Merge Box.
 * Replaces gimmicky touch-sliders with the authentic developer workflow:
 * Status summary, merge strategy selection, commit title/message editing, and confirmation.
 */
export const MergeBox: React.FC<MergeBoxProps> = ({
  onMerge,
  disabled = false,
  defaultMethod = 'merge',
  defaultTitle = 'Merge pull request',
  defaultMessage = '',
  className,
  checksPassed = true,
  isMerged = false,
  autoMergeEnabled = false,
  autoMergeMethod,
  onToggleAutoMerge,
  agentReviewBlocker,
}) => {
  const [method, setMethod] = useState<'merge' | 'squash' | 'rebase'>(defaultMethod)
  const [isConfirming, setIsConfirming] = useState(false)
  const [showDropdown, setShowDropdown] = useState(false)
  const [commitTitle, setCommitTitle] = useState(defaultTitle)
  const [commitMessage, setCommitMessage] = useState(defaultMessage)

  useEffect(() => {
    setCommitTitle(defaultTitle)
    setCommitMessage(defaultMessage)
    setIsConfirming(false)
  }, [defaultTitle, defaultMessage])

  const isBlocked = disabled || Boolean(agentReviewBlocker?.blocked)

  const methodLabels = {
    merge: 'Create a merge commit',
    squash: 'Squash and merge',
    rebase: 'Rebase and merge',
  }

  const methodDescriptions = {
    merge: 'All commits from this branch will be added to the base branch via a merge commit.',
    squash: 'The commits will be combined into one commit in the base branch.',
    rebase: 'The commits will be rebased and added to the base branch.',
  }

  // Close confirmation or dropdown on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showDropdown) setShowDropdown(false)
        else if (isConfirming) setIsConfirming(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [showDropdown, isConfirming])

  if (isMerged) {
    return (
      <div className={cn('rounded-md border border-chart-4/40 bg-chart-4/15 p-4 flex items-center gap-3', className)}>
        <div className="w-8 h-8 rounded-full bg-chart-4 text-zinc-950 flex items-center justify-center shrink-0">
          <GitMerge className="w-4 h-4" />
        </div>
        <div className="space-y-0.5 text-xs">
          <span className="font-semibold text-foreground">Pull request successfully merged and closed</span>
          <p className="text-muted-foreground">Changes have been incorporated into the target mainline branch.</p>
        </div>
      </div>
    )
  }

  return (
    <div className={cn('rounded-md border border-border bg-card overflow-hidden text-xs', className)}>
      {/* Status Header */}
      <div className="px-4 py-3 bg-secondary/30 border-b border-border flex items-start gap-3">
        <div className={cn('w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5', agentReviewBlocker?.blocked ? 'text-destructive bg-destructive/10' : checksPassed ? 'text-success bg-success/10' : 'text-warn bg-warn/10')}>
          {agentReviewBlocker?.blocked ? <AlertCircle className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
        </div>
        <div className="space-y-0.5 flex-1">
          <span className="font-semibold text-foreground block">
            {agentReviewBlocker?.blocked
              ? 'Blocked by Agent Policy Review'
              : checksPassed
              ? 'This branch has no conflicts with the base branch'
              : 'Checks or policy gates in progress'}
          </span>
          <p className="text-muted-foreground">
            {agentReviewBlocker?.blocked
              ? (agentReviewBlocker.summary || 'Unresolved security violations or review changes are required before merging.')
              : checksPassed
              ? 'Merging can be performed automatically. All ruleset conditions satisfied.'
              : 'Review checks and required approval policies before proceeding.'}
          </p>
        </div>
      </div>

      {agentReviewBlocker?.blocked && (
        <div className="px-4 py-2 bg-destructive/10 border-b border-destructive/20 text-xs text-destructive flex items-center gap-2">
          <span className="font-medium">Direct merge disabled until agent review criteria are resolved.</span>
        </div>
      )}

      {/* Main Action Area */}
      <div className="p-4 space-y-3">
        <AnimatePresence initial={false}>
          {!isConfirming ? (
            <motion.div
              key="action-controls"
              initial={{ opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -3 }}
              transition={{ duration: 0.15 }}
              className="relative inline-flex items-center"
            >
              {/* Primary Action Button */}
              <Button
                variant="primary"
                disabled={isBlocked}
                onClick={() => setIsConfirming(true)}
                className="rounded-r-none border-r-0 font-semibold gap-1.5 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
              >
                <GitMerge className="w-3.5 h-3.5" />
                <span>{methodLabels[method]}</span>
              </Button>

              {/* Strategy Selector Dropdown Button */}
              <Button
                variant="primary"
                disabled={isBlocked}
                onClick={() => setShowDropdown(!showDropdown)}
                className="rounded-l-none px-2 border-l border-primary-foreground/20 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                title="Select merge strategy"
                aria-expanded={showDropdown}
                aria-haspopup="menu"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </Button>

              {/* Dropdown Menu */}
              <AnimatePresence>
                {showDropdown && (
                  <motion.div
                    initial={{ opacity: 0, y: -4, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4, scale: 0.98 }}
                    transition={{ duration: 0.12 }}
                    className="absolute top-full left-0 mt-1 z-30 w-72 rounded-md border border-border bg-card shadow-xl p-1 space-y-1"
                    role="menu"
                  >
                    {(['merge', 'squash', 'rebase'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMethod(m)
                          setShowDropdown(false)
                        }}
                        className={cn(
                          'w-full text-left p-2 rounded-md transition-colors flex items-start gap-2 cursor-pointer focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none',
                          method === m ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:bg-secondary/50 hover:text-foreground'
                        )}
                      >
                        <span className="mt-0.5 w-3.5 h-3.5 shrink-0 flex items-center justify-center">
                          {method === m && <Check className="w-3.5 h-3.5 text-primary" />}
                        </span>
                        <div className="space-y-0.5">
                          <span className="font-semibold block text-xs">{methodLabels[m]}</span>
                          <p className="text-[11px] leading-tight text-muted-foreground">{methodDescriptions[m]}</p>
                        </div>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ) : (
            /* Confirmation Box with Commit Message inputs */
            <motion.div
              key="confirmation-editor"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ type: 'spring', stiffness: 450, damping: 30 }}
              className="space-y-3 p-3 bg-secondary/20 rounded-md border border-border overflow-hidden"
            >
              <div className="space-y-1">
                <label className="font-semibold text-foreground block text-[11px]">Commit Title</label>
                <input
                  type="text"
                  value={commitTitle}
                  onChange={(e) => setCommitTitle(e.target.value)}
                  className="w-full h-8 bg-input text-foreground border border-border rounded-md px-2.5 text-xs font-mono outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-foreground block text-[11px]">Commit Description (Optional)</label>
                <textarea
                  rows={3}
                  value={commitMessage}
                  onChange={(e) => setCommitMessage(e.target.value)}
                  placeholder="Add an optional extended description..."
                  className="w-full bg-input text-foreground border border-border rounded-md p-2 text-xs font-mono outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary resize-none"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <Button
                  variant="primary"
                  onClick={() => {
                    onMerge(method, commitTitle, commitMessage)
                    setIsConfirming(false)
                  }}
                  className="gap-1.5 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                >
                  <GitMerge className="w-3.5 h-3.5" />
                  <span>Confirm {methodLabels[method].toLowerCase()}</span>
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => setIsConfirming(false)}
                  className="focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                >
                  Cancel
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {onToggleAutoMerge && (
          <div className="pt-3 border-t border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'w-2 h-2 rounded-full shrink-0',
                  autoMergeEnabled ? 'bg-success animate-pulse' : 'bg-muted-foreground'
                )}
              />
              <span className="text-muted-foreground">
                {autoMergeEnabled
                  ? `Auto-merge is enabled (will ${autoMergeMethod || method} automatically once required checks pass).`
                  : 'Automatically merge when all requirements and status checks are met.'}
              </span>
            </div>
            <Button
              type="button"
              variant={autoMergeEnabled ? 'outline' : 'secondary'}
              size="xs"
              onClick={() => onToggleAutoMerge(!autoMergeEnabled, method)}
              className="text-xs shrink-0"
            >
              {autoMergeEnabled ? 'Disable auto-merge' : 'Enable auto-merge'}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

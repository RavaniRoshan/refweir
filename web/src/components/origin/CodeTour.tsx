import React, { useEffect, useState } from 'react'
import { ChevronDown, Link2, MessageSquarePlus, Sparkles, Split } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface TourSection {
  id: string
  title: string
  /** Real file paths changed in this group. */
  files: string[]
  /** Optional factual summary derived from commit messages or agent review output. */
  summary?: string
  /** Optional caution derived from a real check or rule finding. */
  caution?: string
  /** Optional glossary terms with short definitions shown on hover/focus. */
  glossary?: Record<string, string>
}

export interface CodeTourProps {
  sections: TourSection[]
  mode: 'diff' | 'tour'
  onModeChange: (mode: 'diff' | 'tour') => void
  viewedFiles?: string[]
  onViewedFilesChange?: (files: string[]) => void
  onAddToChat?: (section: TourSection) => void
  onAskAgent?: () => void
  onCopySectionLink?: (section: TourSection) => void
  updating?: boolean
  enableShortcut?: boolean
  children?: React.ReactNode
}

/** Origin-inspired Diff / Tour review control with ordered, checkable sections. */
export function CodeTour({
  sections,
  mode,
  onModeChange,
  viewedFiles,
  onViewedFilesChange,
  onAddToChat,
  onAskAgent,
  onCopySectionLink,
  updating = false,
  enableShortcut = true,
  children,
}: CodeTourProps) {
  const [activeSection, setActiveSection] = useState(0)
  const [sectionListOpen, setSectionListOpen] = useState(false)
  const [internalViewed, setInternalViewed] = useState<string[]>([])
  const [feedback, setFeedback] = useState<'up' | 'down' | null>(null)

  const viewed = viewedFiles ?? internalViewed

  useEffect(() => {
    if (!enableShortcut) return
    const onKey = (e: KeyboardEvent) => {
      const target = e.target
      if (target instanceof HTMLElement && target.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]')) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const key = e.key.toLowerCase()
      if (key === 't') {
        e.preventDefault()
        onModeChange(mode === 'tour' ? 'diff' : 'tour')
      } else if (mode === 'tour' && key === 'arrowright') {
        setActiveSection((i) => Math.min(sections.length - 1, i + 1))
      } else if (mode === 'tour' && key === 'arrowleft') {
        setActiveSection((i) => Math.max(0, i - 1))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [enableShortcut, mode, onModeChange, sections.length])

  const toggleSectionViewed = (section: TourSection) => {
    const allViewed = section.files.every((f) => viewed.includes(f))
    const next = allViewed
      ? viewed.filter((f) => !section.files.includes(f))
      : Array.from(new Set([...viewed, ...section.files]))
    if (onViewedFilesChange) onViewedFilesChange(next)
    else setInternalViewed(next)
  }

  const renderGlossaryText = (text: string, glossary?: Record<string, string>) => {
    if (!glossary) return text
    const terms = Object.keys(glossary)
    if (!terms.length) return text
    const pattern = new RegExp(`\\b(${terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b`, 'g')
    return text.split(pattern).map((part, idx) =>
      glossary[part] ? (
        <span key={idx} className="origin-term" tabIndex={0} title={glossary[part]} aria-label={`${part}: ${glossary[part]}`}>
          {part}
        </span>
      ) : (
        <React.Fragment key={idx}>{part}</React.Fragment>
      )
    )
  }

  return (
    <div className="origin-root space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 rounded-md border border-hairline bg-slab p-0.5" role="group" aria-label="Review mode">
          <button
            type="button"
            aria-pressed={mode === 'diff'}
            data-active={mode === 'diff'}
            onClick={() => onModeChange('diff')}
            className="origin-pill-tab inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Split className="w-3.5 h-3.5" />
            <span>Diff</span>
          </button>
          <button
            type="button"
            aria-pressed={mode === 'tour'}
            data-active={mode === 'tour'}
            onClick={() => onModeChange('tour')}
            className="origin-pill-tab inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Tour</span>
          </button>
          <kbd className="origin-kbd ml-1 mr-1">T</kbd>
        </div>
        {updating && <span className="text-[11px] text-text-3" role="status">Updating…</span>}
      </div>

      {mode === 'tour' ? (
        sections.length ? (
          <div className="space-y-4">
            <div className="relative flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => setSectionListOpen((v) => !v)}
                aria-expanded={sectionListOpen}
                aria-label="Jump to section"
                className="origin-tour-step cursor-pointer"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              {sectionListOpen ? (
                <div className="origin-modal absolute left-0 top-full mt-1 z-20 w-56 p-1">
                  {sections.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => { setActiveSection(idx); setSectionListOpen(false) }}
                      className="origin-nav-pill text-xs"
                    >
                      <span className="font-mono text-text-3">{idx + 1}</span>
                      <span className="truncate">{s.title}</span>
                    </button>
                  ))}
                </div>
              ) : (
                sections.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActiveSection(idx)}
                    data-active={activeSection === idx}
                    className="origin-tour-step cursor-pointer"
                  >
                    <span className="font-mono">{idx + 1}</span>
                    <span>{s.title}</span>
                  </button>
                ))
              )}
            </div>

            {sections.map((section, idx) => {
              const allViewed = section.files.every((f) => viewed.includes(f))
              return (
                <section
                  key={section.id}
                  id={section.id}
                  aria-label={section.title}
                  className={cn('origin-card p-4 space-y-2.5', activeSection === idx && 'border-signal/40')}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={allViewed}
                          onChange={() => toggleSectionViewed(section)}
                          aria-label={`Mark ${section.title} viewed`}
                          className="accent-[var(--signal)]"
                        />
                        <span className="text-xs font-semibold text-text-1">{section.title}</span>
                      </label>
                    </div>
                    <div className="flex items-center gap-1">
                      {onCopySectionLink && (
                        <button
                          type="button"
                          onClick={() => onCopySectionLink(section)}
                          aria-label={`Copy link to ${section.title}`}
                          className="p-1 rounded text-text-3 hover:text-text-1 hover:bg-raised cursor-pointer"
                        >
                          <Link2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {onAddToChat && (
                        <button
                          type="button"
                          onClick={() => onAddToChat(section)}
                          aria-label={`Add ${section.title} to chat`}
                          className="p-1 rounded text-text-3 hover:text-text-1 hover:bg-raised cursor-pointer"
                        >
                          <MessageSquarePlus className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  {section.summary && (
                    <p className="text-xs leading-relaxed text-text-2">
                      {renderGlossaryText(section.summary, section.glossary)}
                    </p>
                  )}
                  {section.caution && (
                    <p className="text-xs leading-relaxed rounded-md border border-warn/30 bg-warn-soft px-2.5 py-1.5 text-text-2">
                      {section.caution}
                    </p>
                  )}
                  <ul className="space-y-1 font-mono text-[11px] text-text-2">
                    {section.files.map((file) => (
                      <li key={file} className="flex items-center gap-1.5">
                        <span className={viewed.includes(file) ? 'text-success' : 'text-text-3'} aria-hidden="true">
                          {viewed.includes(file) ? '✓' : '•'}
                        </span>
                        <span className="truncate">{file}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )
            })}

            {sections.length > 3 && (
              <div className="origin-card p-3 flex items-center justify-between gap-3 text-xs text-text-2">
                <span>Is this tour helpful?</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFeedback('up')}
                    aria-pressed={feedback === 'up'}
                    className={cn('origin-btn-outline px-2 py-0.5', feedback === 'up' && 'border-success text-success')}
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    onClick={() => setFeedback('down')}
                    aria-pressed={feedback === 'down'}
                    className={cn('origin-btn-outline px-2 py-0.5', feedback === 'down' && 'border-danger text-danger')}
                  >
                    No
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="origin-card p-6 text-center text-xs text-text-2">
            No changed files to tour yet.
          </div>
        )
      ) : (
        children
      )}

      {onAskAgent && (
        <div className="flex justify-center pt-1">
          <button type="button" onClick={onAskAgent} className="origin-ask-chip cursor-pointer">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Ask Refweir</span>
            <kbd className="origin-kbd">⌘ I</kbd>
          </button>
        </div>
      )}
    </div>
  )
}

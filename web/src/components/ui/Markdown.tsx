import React from 'react'
import { cn } from '@/lib/utils'

function renderInline(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = []
  const tokenRegex = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index))
    }
    const token = match[0]
    if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={match.index}
          className="px-1.5 py-0.5 rounded bg-raised border border-hairline font-mono text-[0.85em] text-text-1"
        >
          {token.slice(1, -1)}
        </code>
      )
    } else if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={match.index} className="font-semibold text-text-1">
          {token.slice(2, -2)}
        </strong>
      )
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
      if (linkMatch) {
        const [, label, href] = linkMatch
        const safeHref = /^(https?:\/\/|\/|#)/i.test(href.trim()) ? href.trim() : null
        if (safeHref) {
          parts.push(
            <a
              key={match.index}
              href={safeHref}
              target={safeHref.startsWith('http') ? '_blank' : undefined}
              rel={safeHref.startsWith('http') ? 'noreferrer' : undefined}
              className="text-signal hover:underline"
            >
              {label}
            </a>
          )
        } else {
          parts.push(label)
        }
      }
    }
    lastIndex = tokenRegex.lastIndex
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex))
  }
  return parts
}

export interface MarkdownProps {
  content: string
  className?: string
}

/**
 * Lightweight, XSS-safe Markdown renderer using Forge typography and color tokens.
 */
export const Markdown: React.FC<MarkdownProps> = ({ content, className }) => {
  const lines = content.replace(/\r\n/g, '\n').split('\n')
  const blocks: React.ReactNode[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]

    // Fenced code blocks
    if (line.trimStart().startsWith('```')) {
      const fenceLines: string[] = []
      i++
      while (i < lines.length && !lines[i].trimStart().startsWith('```')) {
        fenceLines.push(lines[i])
        i++
      }
      i++
      blocks.push(
        <pre
          key={`code-${blocks.length}`}
          className="p-3 rounded-md bg-raised border border-hairline font-mono text-xs text-text-1 overflow-x-auto leading-relaxed"
        >
          <code>{fenceLines.join('\n')}</code>
        </pre>
      )
      continue
    }

    // Headings
    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/)
    if (headingMatch) {
      const level = headingMatch[1].length
      const text = headingMatch[2].trim()
      if (level === 1) {
        blocks.push(
          <h1
            key={`h1-${blocks.length}`}
            className="text-title-1 text-text-1 border-b border-hairline pb-2 pt-1"
          >
            {renderInline(text)}
          </h1>
        )
      } else if (level === 2) {
        blocks.push(
          <h2
            key={`h2-${blocks.length}`}
            className="text-title-2 text-text-1 border-b border-hairline pb-1.5 pt-2"
          >
            {renderInline(text)}
          </h2>
        )
      } else if (level === 3) {
        blocks.push(
          <h3 key={`h3-${blocks.length}`} className="text-title-3 text-text-1 pt-2">
            {renderInline(text)}
          </h3>
        )
      } else {
        blocks.push(
          <h4 key={`h4-${blocks.length}`} className="text-body-medium text-text-1 pt-1">
            {renderInline(text)}
          </h4>
        )
      }
      i++
      continue
    }

    // Horizontal rule
    if (/^---+$/.test(line.trim())) {
      blocks.push(<hr key={`hr-${blocks.length}`} className="border-hairline my-3" />)
      i++
      continue
    }

    // Blockquote
    if (line.trimStart().startsWith('> ')) {
      const quoteLines: string[] = []
      while (i < lines.length && lines[i].trimStart().startsWith('> ')) {
        quoteLines.push(lines[i].replace(/^\s*>\s?/, ''))
        i++
      }
      blocks.push(
        <blockquote
          key={`quote-${blocks.length}`}
          className="px-3 py-2 rounded-md border border-hairline bg-raised/60 text-text-2 text-body"
        >
          {renderInline(quoteLines.join(' '))}
        </blockquote>
      )
      continue
    }

    // Unordered list
    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ''))
        i++
      }
      blocks.push(
        <ul key={`ul-${blocks.length}`} className="list-disc pl-5 space-y-1 text-body text-text-2">
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>
      )
      continue
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ''))
        i++
      }
      blocks.push(
        <ol key={`ol-${blocks.length}`} className="list-decimal pl-5 space-y-1 text-body text-text-2">
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ol>
      )
      continue
    }

    // Blank line
    if (line.trim() === '') {
      i++
      continue
    }

    // Paragraph (gather contiguous non-special lines)
    const paraLines: string[] = []
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trimStart().startsWith('```') &&
      !/^(#{1,4})\s+/.test(lines[i]) &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !lines[i].trimStart().startsWith('> ')
    ) {
      paraLines.push(lines[i])
      i++
    }
    blocks.push(
      <p key={`p-${blocks.length}`} className="text-body text-text-2 leading-relaxed">
        {renderInline(paraLines.join(' '))}
      </p>
    )
  }

  return <div className={cn('space-y-3 max-w-[75ch]', className)}>{blocks}</div>
}

'use client';

import { useEffect, useRef, useState } from 'react';
import { IconCheck, IconCopy } from '@/components/icons';

type CopyState = 'idle' | 'copied' | 'failed';

interface CopyCommandProps {
  command: string;
  /** Accessible name for the button, e.g. "Copy install command". */
  label: string;
  /** Optional shell/platform tag shown beside the command, e.g. "Bash (Linux, macOS, WSL)". */
  shell?: string;
}

/**
 * Command block on a dark terminal surface with an explicit clipboard fallback:
 * if the clipboard API is blocked, selects the exact command text.
 */
export function CopyCommand({ command, label, shell }: CopyCommandProps) {
  const [state, setState] = useState<CopyState>('idle');
  const commandRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (state === 'idle') return;
    const timer = setTimeout(() => setState('idle'), 2400);
    return () => clearTimeout(timer);
  }, [state]);

  const selectCommand = () => {
    const node = commandRef.current;
    if (!node) return;
    const range = document.createRange();
    range.selectNodeContents(node);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
  };

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setState('copied');
    } catch {
      selectCommand();
      setState('failed');
    }
  };

  return (
    <div className="rw-copy" data-state={state}>
      {shell ? <span className="rw-copy__shell">{shell}</span> : null}
      <div className="rw-copy__row">
        <code className="rw-copy__command">
          <span className="rw-copy__prompt" aria-hidden="true">
            $
          </span>
          <span ref={commandRef} className="rw-copy__text">
            {command}
          </span>
        </code>
        <button type="button" onClick={onCopy} aria-label={label} className="rw-copy__button">
          {state === 'copied' ? (
            <>
              <IconCheck className="rw-copy__icon rw-copy__icon--done" />
              <span>Copied</span>
            </>
          ) : state === 'failed' ? (
            <>
              <IconCopy className="rw-copy__icon" />
              <span>Select</span>
            </>
          ) : (
            <>
              <IconCopy className="rw-copy__icon" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <p className="rw-copy__hint" role="status" aria-live="polite">
        {state === 'copied'
          ? 'Copied to clipboard.'
          : state === 'failed'
            ? 'Clipboard blocked. The command is selected: copy it with Ctrl or Command + C.'
            : ''}
      </p>
    </div>
  );
}

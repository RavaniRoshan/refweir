'use client';

import { useEffect, useRef, useState } from 'react';


type CopyState = 'idle' | 'copied' | 'failed';

interface CopyCommandProps {
  command: string;
  /** Accessible name for the button, e.g. "Copy install command". */
  label: string;
}

/**
 * Command block with an explicit failure path: if the clipboard API is blocked
 * or unavailable, the command itself is selected so the reader can copy it by
 * hand, and the button says so instead of silently doing nothing.
 */
export function CopyCommand({ command, label }: CopyCommandProps) {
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
    <div className="bp-cmd" data-state={state}>
      <code className="bp-cmd__line">
        <span ref={commandRef}>{command}</span>
      </code>
      <button type="button" onClick={onCopy} aria-label={label} className="bp-copy bp-focus">
        {state === 'copied' ? 'Copied' : state === 'failed' ? 'Select' : 'Copy'}
      </button>
      <p className="bp-terminal__note" role="status" aria-live="polite" style={{ border: 0, padding: 0 }}>
        {state === 'copied'
          ? 'Copied to clipboard.'
          : state === 'failed'
            ? 'Clipboard blocked. The command is selected: copy it with Ctrl or Command + C.'
            : ''}
      </p>
    </div>
  );
}

'use client';

import { useEffect, useRef, useState } from 'react';

type CopyState = 'idle' | 'copied' | 'failed';

interface CopyCommandProps {
  command: string;
  /** Accessible name for the button, e.g. "Copy install command". */
  label: string;
}

/**
 * Monospaced install snippet with an explicit failure path: if the clipboard
 * API is blocked, the command is selected for manual copy and the status says so.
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
    <div className="mp-snippet-wrap">
      <div className="mp-snippet" data-state={state}>
        <code>
          <span ref={commandRef}>{command}</span>
        </code>
        <button type="button" onClick={onCopy} aria-label={label} className="mp-copy mp-focus">
          {state === 'copied' ? '[x]' : state === 'failed' ? '[+]' : '[copy]'}
        </button>
      </div>
      <p className="mp-copy__status" role="status" aria-live="polite">
        {state === 'copied'
          ? 'Copied to clipboard.'
          : state === 'failed'
            ? 'Clipboard blocked. Command selected: press Ctrl/Cmd+C.'
            : ''}
      </p>
    </div>
  );
}

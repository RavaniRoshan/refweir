'use client';

import { useCallback, useEffect, useState } from 'react';

interface RailProps {
  /** id of the scroll container this rail controls */
  trackId: string;
  /** accessible name for each item, one per slide */
  labels: string[];
  dots?: boolean;
  /** accessible name for the track, mirrored onto the controls */
  trackLabel: string;
}

/**
 * Arrows and dots for a CSS scroll-snap track. The track itself is a plain
 * overflow container, so it scrolls by swipe, wheel and keyboard without this
 * component; the buttons are an enhancement, never the only way to reach a
 * slide.
 */
export function Rail({ trackId, labels, dots = true, trackLabel }: RailProps) {
  const [active, setActive] = useState(0);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const step = useCallback((track: HTMLElement) => {
    const first = track.children[0] as HTMLElement | undefined;
    const second = track.children[1] as HTMLElement | undefined;
    if (first && second) {
      const distance = second.offsetLeft - first.offsetLeft;
      if (distance > 0) return distance;
    }
    return track.clientWidth;
  }, []);

  useEffect(() => {
    const track = document.getElementById(trackId);
    if (!track) return;

    const sync = () => {
      const size = step(track);
      const index = size > 0 ? Math.round(track.scrollLeft / size) : 0;
      setActive(Math.max(0, Math.min(labels.length - 1, index)));
      setAtStart(track.scrollLeft <= 2);
      setAtEnd(track.scrollLeft + track.clientWidth >= track.scrollWidth - 2);
    };

    sync();
    track.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    return () => {
      track.removeEventListener('scroll', sync);
      window.removeEventListener('resize', sync);
    };
  }, [labels.length, step, trackId]);

  const goTo = (index: number) => {
    const track = document.getElementById(trackId);
    if (!track) return;
    const clamped = Math.max(0, Math.min(labels.length - 1, index));
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.scrollTo({
      left: clamped * step(track),
      behavior: reduced ? 'auto' : 'smooth',
    });
  };

  return (
    <div className="rw-carousel__bar">
      {dots ? (
        <div className="rw-dots" role="group" aria-label={`${trackLabel} slides`}>
          {labels.map((label, index) => (
            <button
              key={label}
              type="button"
              className="rw-dots__dot"
              aria-label={`Show ${label}`}
              aria-current={index === active ? 'true' : undefined}
              onClick={() => goTo(index)}
            />
          ))}
        </div>
      ) : (
        <span />
      )}

      <div className="rw-rail__arrows">
        <button
          type="button"
          className="rw-arrow"
          aria-label={`Previous ${trackLabel}`}
          aria-disabled={atStart}
          onClick={() => goTo(active - 1)}
        >
          <Chevron direction="left" />
        </button>
        <button
          type="button"
          className="rw-arrow"
          aria-label={`Next ${trackLabel}`}
          aria-disabled={atEnd}
          onClick={() => goTo(active + 1)}
        >
          <Chevron direction="right" />
        </button>
      </div>
    </div>
  );
}

function Chevron({ direction }: { direction: 'left' | 'right' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={direction === 'left' ? 'M14.5 6L8.5 12l6 6' : 'M9.5 6l6 6-6 6'} />
    </svg>
  );
}

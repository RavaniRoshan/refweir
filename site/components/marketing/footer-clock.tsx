'use client';

import { useEffect, useState } from 'react';

const PLACEHOLDER_TIME = '--:--:--';
const PLACEHOLDER_DATE = 'Reading your clock…';

/**
 * The visitor's own local time, shown in the footer bar.
 *
 * Rendered as a placeholder on the server so the first client paint matches;
 * the real value arrives in an effect. It ticks once a second but is not a
 * live region, so a screen reader is never interrupted by it.
 */
export function FooterClock() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  let time = PLACEHOLDER_TIME;
  let date = PLACEHOLDER_DATE;

  if (now) {
    time = new Intl.DateTimeFormat(undefined, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(now);

    const day = new Intl.DateTimeFormat(undefined, {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(now);

    const zone =
      new Intl.DateTimeFormat(undefined, { timeZoneName: 'shortOffset' })
        .formatToParts(now)
        .find((part) => part.type === 'timeZoneName')?.value ?? 'local';

    date = `${day} (${zone})`;
  }

  return (
    <p className="rw-footer__clock">
      <span>Your local time</span>
      <b>{time}</b>
      <span>{date}</span>
    </p>
  );
}

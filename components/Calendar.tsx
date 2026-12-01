'use client';

import type { CSSProperties } from 'react';

/**
 * Live calendar — follows `day` (scroll-linked in the plan section).
 * Tiles before `day` are Done, `day` is Today, the rest Next. State changes use CSS
 * transitions (not keyframes), so scrolling back and forth retargets smoothly.
 * For decorative one-shot intros use CalendarStatic (server-rendered, CSS-only).
 */
type Props = { day: number; cols?: number; label?: string };

const TOTAL = 100;

export default function Calendar({ day, cols = 10, label }: Props) {
  const todayIdx = Math.min(Math.max(day, 0), TOTAL) - 1;
  const ti = Math.max(todayIdx, 0);
  return (
    <div
      className="cal"
      data-ready="true"
      data-empty={todayIdx < 0}
      style={{ '--cols': cols, '--rows': Math.ceil(TOTAL / cols), '--ti': ti, '--gx': ti % cols, '--gy': Math.floor(ti / cols) } as CSSProperties}
      role="img"
      aria-label={label ?? `Project calendar: day ${day} of ${TOTAL}`}
    >
      <span className="cal__glow" aria-hidden="true" />
      <span className="cal__ring" aria-hidden="true" />
      {Array.from({ length: TOTAL }, (_, i) => (
        <span key={i} className="cal__d" data-s={i < todayIdx ? 'done' : i === todayIdx ? 'today' : 'next'} aria-hidden="true" />
      ))}
    </div>
  );
}

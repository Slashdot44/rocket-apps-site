import type { CSSProperties } from 'react';

/**
 * Server-rendered calendar with a CSS-only intro (no hydration cost).
 * The comet plays when the shared observer adds `.is-in` (see Motion.tsx, [data-once]).
 * Without JS, or with reduced motion, the final state is simply shown.
 */
type Props = { day: number; cols?: number; duration?: number; delay?: number; interactive?: boolean; label: string; intro?: boolean };

const TOTAL = 100;
/** comet position follows ease-in-out cubic; each tile's delay is the inverse of that curve */
/** small seeded PRNG so server and client render the same jitter */
const rand = (n: number) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); };
const arrival = (x: number) => (x < 0.5 ? Math.cbrt(x / 4) : 1 - Math.cbrt(2 * (1 - x)) / 2);

export default function CalendarStatic({ day, cols = 10, duration = 1500, delay = 0, interactive = false, label, intro = true }: Props) {
  const todayIdx = Math.min(Math.max(day, 0), TOTAL) - 1;
  const steps = Math.max(todayIdx, 1);
  const rows = Math.ceil(TOTAL / cols);
  const ti = Math.max(todayIdx, 0);
  // 100 decorative tiles as one HTML string: no per-node hydration, one entry in the RSC payload
  let html = '<span class="cal__glow" aria-hidden="true"></span><span class="cal__ring" aria-hidden="true"></span>';
  for (let i = 0; i < TOTAL; i++) {
    const st = i < todayIdx ? 'done' : i === todayIdx ? 'today' : 'next';
    // deterministic jitter: neighbours land a few frames apart and settle at slightly different speeds
    const r1 = rand(i * 2 + 1), r2 = rand(i * 2 + 7);
    const base = arrival(Math.min(i, steps) / steps) * duration;
    const jitter = st === 'today' ? 0 : (r1 - 0.5) * Math.min(140, duration * 0.08);
    const t = intro && st !== 'next'
      ? ` style="--t:${Math.max(0, Math.round(base + jitter))};--td:${Math.round(560 + r2 * 240)}"`
      : '';
    html += `<span class="cal__d" data-s="${st}"${st === 'done' ? ' data-pass' : ''}${t}></span>`;
  }
  return (
    <div
      className={`cal cal--css ${intro ? 'cal--intro' : ''} ${interactive ? 'cal--interactive' : ''}`}
      data-once={intro ? '' : undefined}
      data-empty={todayIdx < 0}
      style={{ '--cols': cols, '--rows': rows, '--ti': ti, '--gx': ti % cols, '--gy': Math.floor(ti / cols), '--dur': duration, '--delay': delay } as CSSProperties}
      role="img"
      aria-label={label}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

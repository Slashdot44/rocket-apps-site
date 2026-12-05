'use client';

import { useEffect, useRef } from 'react';

/**
 * Hero background: the 3D day calendar (three.js), loaded after first paint.
 * It renders behind the hero copy and centres the calendar on the calendar box inside `.hero__visual`, where the
 * static 2D calendar sits — that one stays as the fallback (no WebGL, reduced motion, still loading).
 */
export default function Hero3D() {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const host = hostRef.current!;
    const canvas = canvasRef.current!;
    const hero = host.closest('.hero') as HTMLElement | null;
    const slot = (hero?.querySelector('.hero__visual .cal') ?? hero?.querySelector('.hero__visual')) as HTMLElement | null;
    if (!hero || !slot) return;

    let dispose: (() => void) | null = null;
    let cancelled = false;
    const region = () => {
      const h = host.getBoundingClientRect(), s = slot.getBoundingClientRect();
      return { x0: s.left - h.left, x1: s.right - h.left, y0: s.top - h.top, y1: s.bottom - h.top };
    };
    const boot = () => {
      import('./calendar3d')
        .then(({ mountCalendar3D }) => {
          if (cancelled) return;
          dispose = mountCalendar3D(host, canvas, region).dispose;
          hero.classList.add('is-3d');
        })
        .catch(() => { /* no WebGL: keep the 2D calendar */ });
    };
    const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    const id = ric ? ric(boot, { timeout: 1200 }) : window.setTimeout(boot, 300);
    return () => {
      cancelled = true;
      if (!ric) window.clearTimeout(id);
      dispose?.();
      hero.classList.remove('is-3d');
    };
  }, []);

  return (
    <div ref={hostRef} className="hero__gl" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}

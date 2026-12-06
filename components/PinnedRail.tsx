'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/**
 * Pinned horizontal rail: while the section is on screen it sticks to the viewport and the
 * page's vertical scroll moves the photo rail sideways (start → last card fully in view).
 * Touch screens, short viewports and reduced motion keep the plain swipe/scroll rail.
 */
export default function PinnedRail({ children, labelledBy }: { children: ReactNode; labelledBy: string }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const sec = ref.current!;
    const rail = sec.querySelector<HTMLElement>('.photo-board__rail')!;
    const mq = window.matchMedia('(hover: hover) and (pointer: fine) and (min-height: 600px) and (prefers-reduced-motion: no-preference)');
    let travel = 0, raf = 0, on = false;

    const measure = () => {
      on = mq.matches;
      sec.classList.toggle('is-pinned', on);
      rail.style.transform = '';
      if (!on) { sec.style.removeProperty('--travel'); return; }
      const last = rail.lastElementChild!.getBoundingClientRect().right;
      const end = rail.getBoundingClientRect().right - parseFloat(getComputedStyle(rail).paddingRight);
      travel = Math.max(0, Math.round(last - end)); // last card ends at the container's right edge
      sec.style.setProperty('--travel', `${travel}px`);
      update();
    };
    const update = () => {
      raf = 0;
      if (!on) return;
      const r = sec.getBoundingClientRect();
      const p = travel ? Math.min(1, Math.max(0, -r.top / travel)) : 0;
      rail.style.transform = `translate3d(${(-p * travel).toFixed(1)}px, 0, 0)`;
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };

    const ro = new ResizeObserver(measure);
    ro.observe(rail);
    mq.addEventListener('change', measure);
    window.addEventListener('scroll', onScroll, { passive: true });
    measure();
    return () => { ro.disconnect(); mq.removeEventListener('change', measure); window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, []);

  return (
    <section ref={ref} className="photo-board theme-dark" data-header-theme="dark" aria-labelledby={labelledBy}>
      <div className="photo-board__pin">{children}</div>
    </section>
  );
}

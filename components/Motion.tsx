'use client';

import { useEffect } from 'react';

/**
 * One observer for the whole page:
 * - [data-reveal]  → adds .is-in once (fade + 12px rise + 2px blur melt)
 * - [data-once]    → adds .is-in once, no styling of its own (CSS-only calendar intros)
 * - [data-inview]  → toggles .is-in while visible (used to pause loops off-screen)
 */
export default function Motion() {
  useEffect(() => {
    const once = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('is-in');
            once.unobserve(e.target);
          }
        }
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.05 },
    );
    document.querySelectorAll('[data-reveal], [data-once]').forEach((el) => once.observe(el));

    const live = new IntersectionObserver((entries) => {
      for (const e of entries) e.target.classList.toggle('is-in', e.isIntersecting);
    });
    document.querySelectorAll('[data-inview]').forEach((el) => live.observe(el));

    // gentle parallax for full-bleed photos (transform only, off for reduced motion)
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const px = Array.from(document.querySelectorAll<HTMLElement>('[data-parallax]'));
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const vh = window.innerHeight;
        for (const el of px) {
          const r = el.parentElement!.getBoundingClientRect();
          if (r.bottom < 0 || r.top > vh) continue;
          const t = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2); // -1..1
          el.style.transform = `translate3d(0, ${(t * -4).toFixed(3)}%, 0)`;
        }
      });
    };
    if (!reduce && px.length) { onScroll(); window.addEventListener('scroll', onScroll, { passive: true }); }

    // key art: fit a whole number of ~58 px tiles across the strip, so no thin partial tile shows at the edges
    const art = document.querySelector<HTMLElement>('.keyart');
    const fitArt = () => {
      if (!art) return;
      const w = art.clientWidth, n = Math.max(2, Math.round(w / 58));
      art.style.setProperty('--tw', `${w / n}px`);
      art.style.setProperty('--ti', String(Math.floor(n / 2) - 1));
    };
    const artRO = new ResizeObserver(fitArt);
    if (art) { fitArt(); artRO.observe(art); }

    return () => { once.disconnect(); live.disconnect(); artRO.disconnect(); window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, []);
  return null;
}

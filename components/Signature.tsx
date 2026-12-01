'use client';

import { useEffect, useRef } from 'react';
import { LOGO_VIEWBOX, MARK_PATH, WORD_PATH } from '@/lib/logo';

/**
 * Signature lockup: the wordmark engraved into the canvas, lit from inside by a Nebula glow.
 * The glow (Figma: 500 × 519, sat on the mark) follows the pointer with a damped spring (decorative, so it may lag a little —
 * that lag is what makes it feel physical). Touch / idle: a slow drift. Reduced motion: static.
 */
export default function Signature() {
  const sectionRef = useRef<HTMLElement>(null);
  const glowRef = useRef<SVGEllipseElement>(null);

  useEffect(() => {
    const section = sectionRef.current!;
    const glow = glowRef.current!;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    const svg = section.querySelector('svg')!;
    let x = 33, y = 12, tx = 33, ty = 12, pointer = false, visible = false, raf = 0, last = 0, t0 = performance.now() - (Math.asin(-53 / 66) / 0.42) * 1000;

    const tick = (now: number) => {
      const dt = last ? Math.min(now - last, 64) : 16;
      last = now;
      if (!pointer) {
        const t = (now - t0) / 1000;
        // touch / idle: a calm left ↔ right sweep across the whole lockup
        tx = 86 + Math.sin(t * 0.42) * 66;
        ty = 12;
      }
      const k = 1 - Math.exp(-dt / 140);
      x += (tx - x) * k;
      y += (ty - y) * k;
      glow.setAttribute('cx', x.toFixed(2));
      glow.setAttribute('cy', y.toFixed(2));
      raf = visible ? requestAnimationFrame(tick) : 0;
    };
    const start = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const r = svg.getBoundingClientRect();
      pointer = true;
      tx = ((e.clientX - r.left) / r.width) * 171;
      ty = ((e.clientY - r.top) / r.height) * 24;
    };
    const onLeave = () => { pointer = false; t0 = performance.now() - (Math.asin(Math.max(-1, Math.min(1, (x - 86) / 66))) / 0.42) * 1000; };
    section.addEventListener('pointermove', onMove);
    section.addEventListener('pointerleave', onLeave);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); });
    io.observe(section);
    return () => { cancelAnimationFrame(raf); io.disconnect(); section.removeEventListener('pointermove', onMove); section.removeEventListener('pointerleave', onLeave); };
  }, []);

  return (
    <section ref={sectionRef} className="signature theme-dark" aria-label="Rocket.app" data-header-theme="dark">
      <div className="container">
        <svg viewBox={LOGO_VIEWBOX} role="img" aria-label="Rocket.app">
          <defs>
            {/* two inner shadows, as in Figma (y4 b4 100% + x4 y4 b24 25%), converted to lockup units */}
            <filter id="engrave" x="-5%" y="-20%" width="110%" height="140%">
              <feComponentTransfer in="SourceAlpha" result="inv"><feFuncA type="table" tableValues="1 0" /></feComponentTransfer>
              <feOffset in="inv" dy="0.52" result="o1" />
              <feGaussianBlur in="o1" stdDeviation="0.26" result="b1" />
              <feFlood floodColor="#000" floodOpacity="1" />
              <feComposite in2="b1" operator="in" />
              <feComposite in2="SourceAlpha" operator="in" result="s1" />
              <feOffset in="inv" dx="0.52" dy="0.52" result="o2" />
              <feGaussianBlur in="o2" stdDeviation="1.56" result="b2" />
              <feFlood floodColor="#000" floodOpacity="0.25" />
              <feComposite in2="b2" operator="in" />
              <feComposite in2="SourceAlpha" operator="in" result="s2" />
              <feMerge><feMergeNode in="SourceGraphic" /><feMergeNode in="s2" /><feMergeNode in="s1" /></feMerge>
            </filter>
            <radialGradient id="glow-grad">
              <stop offset="0" stopColor="#c797e5" stopOpacity="1" />
              <stop offset="0.45" stopColor="#c797e5" stopOpacity="0.55" />
              <stop offset="1" stopColor="#c797e5" stopOpacity="0" />
            </radialGradient>
            <clipPath id="lockup-clip">
              <path d={MARK_PATH} />
              <path d={WORD_PATH} />
            </clipPath>
          </defs>
          <g filter="url(#engrave)">
            <path d={MARK_PATH} fill="#24123f" />
            <path d={WORD_PATH} fill="#24123f" />
            <g clipPath="url(#lockup-clip)">
              <ellipse ref={glowRef} cx="33" cy="12" rx="33" ry="34" fill="url(#glow-grad)" />
            </g>
          </g>
        </svg>
      </div>
    </section>
  );
}

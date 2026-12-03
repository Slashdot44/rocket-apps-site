'use client';

import { useEffect, useRef } from 'react';
import { LOGO_VIEWBOX, MARK_PATH, WORD_PATH } from '@/lib/logo';

/** Beam from Figma (500 × 519 ellipse, radial Plasma, rotated −33°, blur 120) in lockup units (171 × 24). */
const RX = 41;
const RY = 68;
const TILT = 33; // degrees, clockwise
/** Gradient Nebula (centre) → Plasma (edge): a Plasma beam plus a smaller Nebula core. */
const CORE = 0.55;

/**
 * A flashlight beam as a mask texture: soft bright core, long falloff, and a grainy
 * (dithered) edge — the light breaks up into specks before it disappears.
 * Painted once on a canvas; moving it is just changing x/y of an <image>.
 */
function beam(size = 384): string {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const h = size / 2;
  const smooth = (a: number, b: number, x: number) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const r = Math.hypot(x - h + 0.5, y - h + 0.5) / h; // 0 centre → 1 edge
      let a = Math.pow(1 - smooth(0.05, 1, r), 1.6); // long, soft falloff
      const grain = smooth(0.3, 0.75, r) * (1 - smooth(0.92, 1, r)); // grain lives in the outer ring
      a += (Math.random() - 0.5) * 0.9 * grain * (0.35 + a);
      a = Math.min(Math.max(a, 0), 1);
      const i = (y * size + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
      img.data[i + 3] = Math.round(a * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL('image/png');
}

/**
 * Signature lockup: the wordmark engraved into the page, lit by a tilted flashlight (Nebula core → Plasma edge).
 * Desktop: follows the pointer with a damped spring. Touch / idle: a calm left ↔ right sweep.
 * Reduced motion: the beam rests on the mark (as in Figma).
 */
export default function Signature() {
  const sectionRef = useRef<HTMLElement>(null);
  const spotRef = useRef<SVGImageElement>(null);
  const coreRef = useRef<SVGImageElement>(null);

  useEffect(() => {
    const section = sectionRef.current!;
    const spot = spotRef.current!;
    const core = coreRef.current!;
    const tex = beam();
    spot.setAttribute('href', tex);
    core.setAttribute('href', tex);
    const place = (x: number, y: number) => {
      const rot = `rotate(${TILT} ${x.toFixed(2)} ${y.toFixed(2)})`;
      spot.setAttribute('x', (x - RX).toFixed(2));
      spot.setAttribute('y', (y - RY).toFixed(2));
      spot.setAttribute('transform', rot);
      core.setAttribute('x', (x - RX * CORE).toFixed(2));
      core.setAttribute('y', (y - RY * CORE).toFixed(2));
      core.setAttribute('transform', rot);
    };
    place(33, 12);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const svg = section.querySelector('svg')!;
    const phase = (x: number) => Math.asin(Math.max(-1, Math.min(1, (x - 86) / 66))) / 0.42;
    let x = 33, y = 12, tx = 33, ty = 12, pointer = false, visible = false, raf = 0, last = 0;
    let t0 = performance.now() - phase(33) * 1000;

    const tick = (now: number) => {
      const dt = last ? Math.min(now - last, 64) : 16;
      last = now;
      if (!pointer) {
        const t = (now - t0) / 1000;
        tx = 86 + Math.sin(t * 0.42) * 66; // sweep across the whole lockup
        ty = 12;
      }
      const k = 1 - Math.exp(-dt / 160);
      x += (tx - x) * k;
      y += (ty - y) * k;
      place(x, y);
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
    const onLeave = () => { pointer = false; t0 = performance.now() - phase(x) * 1000; };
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
            <filter id="engrave" x="-5%" y="-20%" width="110%" height="140%" colorInterpolationFilters="sRGB">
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
            <mask id="beam" maskUnits="userSpaceOnUse" x="-90" y="-90" width="351" height="204">
              <image ref={spotRef} width={RX * 2} height={RY * 2} x={33 - RX} y={12 - RY} transform={`rotate(${TILT} 33 12)`} preserveAspectRatio="none" />
            </mask>
            <mask id="beam-core" maskUnits="userSpaceOnUse" x="-90" y="-90" width="351" height="204">
              <image ref={coreRef} width={RX * 2 * CORE} height={RY * 2 * CORE} x={33 - RX * CORE} y={12 - RY * CORE} transform={`rotate(${TILT} 33 12)`} preserveAspectRatio="none" />
            </mask>
          </defs>
          <g filter="url(#engrave)">
            {/* unlit engraving */}
            <path d={MARK_PATH} fill="#24123f" />
            <path d={WORD_PATH} fill="#24123f" />
            {/* the same geometry in Plasma, revealed only where the beam falls — no clip edges, no fringes */}
            <g mask="url(#beam)">
              <path d={MARK_PATH} fill="#5b2bb5" />
              <path d={WORD_PATH} fill="#5b2bb5" />
            </g>
            <g mask="url(#beam-core)">
              <path d={MARK_PATH} fill="#c797e5" />
              <path d={WORD_PATH} fill="#c797e5" />
            </g>
          </g>
        </svg>
      </div>
    </section>
  );
}

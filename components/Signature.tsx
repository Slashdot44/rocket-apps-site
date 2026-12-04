'use client';

import { useEffect, useRef } from 'react';
import { LOGO_VIEWBOX, MARK_PATH, WORD_PATH } from '@/lib/logo';

/** Glow from Figma "08b Signature lockup": a 500 × 519 ellipse with a radial Nebula fill
 *  (100% → 0%, gradient radii 0.45 × 0.84 of the ellipse), rotated −33°, layer blur 120,
 *  masked by the lockup. Converted to lockup units (1312 px = 171 units). */
const U = 171 / 1312;
const ELL = { rx: 250 * U, ry: 259.5 * U }; // ellipse that clips the gradient
const GRAD = { rx: 225 * U, ry: 434 * U }; // radial gradient radii
const SIGMA = 60 * U; // Figma blur 120 ≈ Gaussian σ 60
const EX = ELL.rx + SIGMA * 3; // texture half-extent (unrotated)
const EY = ELL.ry + SIGMA * 3;
const TILT = 33; // degrees, clockwise (Figma −33°)
const REST = { x: 250 * U, y: 92 * U }; // ellipse centre in Figma → over the mark

/** The glow as an alpha texture: clipped radial gradient + separable Gaussian blur, computed once. */
function glow(size = 256): string {
  const sx = (2 * EX) / size, sy = (2 * EY) / size;
  const a = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + 0.5) * sx - EX, v = (y + 0.5) * sy - EY;
    if ((u / ELL.rx) ** 2 + (v / ELL.ry) ** 2 > 1) continue;
    a[y * size + x] = Math.max(0, 1 - Math.hypot(u / GRAD.rx, v / GRAD.ry));
  }
  const blur = (src: Float32Array, sigma: number, horiz: boolean) => {
    const r = Math.ceil(sigma * 3), k: number[] = [];
    let sum = 0;
    for (let i = -r; i <= r; i++) { const w = Math.exp(-(i * i) / (2 * sigma * sigma)); k.push(w); sum += w; }
    const out = new Float32Array(src.length);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      let acc = 0;
      for (let i = -r; i <= r; i++) {
        const xx = horiz ? x + i : x, yy = horiz ? y : y + i;
        if (xx < 0 || yy < 0 || xx >= size || yy >= size) continue;
        acc += src[yy * size + xx] * k[i + r];
      }
      out[y * size + x] = acc / sum;
    }
    return out;
  };
  const b = blur(blur(a, SIGMA / sx, true), SIGMA / sy, false);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < b.length; i++) { img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = 255; img.data[i * 4 + 3] = Math.round(Math.min(1, b[i]) * 255); }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL('image/png');
}

/**
 * Signature lockup: the wordmark engraved into the page, lit by a soft tilted Nebula glow (Figma 08b).
 * Desktop: follows the pointer with a damped spring. Touch / idle: a calm left ↔ right sweep.
 * Reduced motion: the glow rests on the mark (as in Figma).
 */
export default function Signature() {
  const sectionRef = useRef<HTMLElement>(null);
  const spotRef = useRef<SVGImageElement>(null);

  useEffect(() => {
    const section = sectionRef.current!;
    const spot = spotRef.current!;
    spot.setAttribute('href', glow());
    const place = (x: number, y: number) => {
      spot.setAttribute('x', (x - EX).toFixed(2));
      spot.setAttribute('y', (y - EY).toFixed(2));
      spot.setAttribute('transform', `rotate(${TILT} ${x.toFixed(2)} ${y.toFixed(2)})`);
    };
    place(REST.x, REST.y);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const svg = section.querySelector('svg')!;
    const phase = (x: number) => Math.asin(Math.max(-1, Math.min(1, (x - 86) / 66))) / 0.42;
    let x = REST.x, y = REST.y, tx = REST.x, ty = REST.y, pointer = false, visible = false, raf = 0, last = 0;
    let t0 = performance.now() - phase(REST.x) * 1000;

    const tick = (now: number) => {
      const dt = last ? Math.min(now - last, 64) : 16;
      last = now;
      if (!pointer) {
        const t = (now - t0) / 1000;
        tx = 86 + Math.sin(t * 0.42) * 66; // sweep across the whole lockup
        ty = REST.y;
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
              <image ref={spotRef} width={EX * 2} height={EY * 2} x={REST.x - EX} y={REST.y - EY} transform={`rotate(${TILT} ${REST.x} ${REST.y})`} preserveAspectRatio="none" />
            </mask>
          </defs>
          <g filter="url(#engrave)">
            {/* unlit engraving */}
            <path d={MARK_PATH} fill="#24123f" />
            <path d={WORD_PATH} fill="#24123f" />
            {/* the same geometry in Nebula, revealed only where the glow falls — no clip edges, no fringes */}
            <g mask="url(#beam)">
              <path d={MARK_PATH} fill="#c797e5" />
              <path d={WORD_PATH} fill="#c797e5" />
            </g>
          </g>
        </svg>
      </div>
    </section>
  );
}

'use client';

import { useEffect, useRef, useState } from 'react';
import { textToColumns } from './dotfont';
import { milestones, rail } from '@/lib/content';

/* Figma "Led matrix":
   - "Ticker track · 6 milestones web/mobile" is the physical display: a fixed grid of dots.
   - "… - content" is the message: 6 boards × 154 columns that pass THROUGH the grid.
   13 rows, dot 14 on a 16 pitch, glyphs on rows 4–10, label at column 6, status at column 108. */
const ROWS = 13;
const TEXT_ROW = 3;
const DOT = 7.552 / 8.63;

/** Speed of the message through the fixed grid. */
const COLS_PER_SECOND = 11;
/** Each LED fades in/out over this share of a column step (PWM-style dimming):
 *  dots never move, but the hand-over between neighbours is soft, so the text flows. */
const FADE = 0.32;

/** LED colours per milestone tone (Figma: done Nebula + glow, now Ion + glow, next Starlight). */
const TONES = {
  done: { fill: '#c797e5', glow: 'rgba(199, 151, 229, 0.9)' },
  now: { fill: '#7fe3f0', glow: 'rgba(127, 227, 240, 0.9)' },
  next: { fill: '#faf9f6', glow: '' },
} as const;
type Tone = keyof typeof TONES;
const TONE_KEYS = Object.keys(TONES) as Tone[];

const C_BG = '#140726';
const C_OFF = '#24123f';

const pad = (n: number) => String(n).padStart(3, '0');

/** The message strip, as in Figma "… - content": each phase is
 *  [5 blank] label [13 blank] status [18 blank] — boards are as wide as their text. */
const LEAD = 5;
const TRAIL = 18;
function buildStrip() {
  const bits: number[] = [];
  const tone: number[] = [];
  milestones.forEach((m) => {
    const t = TONE_KEYS.indexOf(m.tone);
    const cols = [...new Array(LEAD).fill(0), ...textToColumns(`${pad(m.day)} ${m.label}  ${m.status}`), ...new Array(TRAIL).fill(0)];
    cols.forEach((c) => { bits.push(c); tone.push(t); });
  });
  return { bits: Uint8Array.from(bits), tone: Uint8Array.from(tone), n: bits.length };
}

/** One dot = the brand module: a square with two 45° cuts (same as the KV Day tile). */
function dot(p: Path2D | CanvasRenderingContext2D, x: number, y: number, s: number) {
  const k = 0.412 * s;
  p.moveTo(x + k, y); p.lineTo(x + s, y); p.lineTo(x + s, y + s - k);
  p.lineTo(x + s - k, y + s); p.lineTo(x, y + s); p.lineTo(x, y + k); p.closePath();
}

/**
 * Dot-matrix LED ticker. The dots never move — the grid is the physical board.
 * The message slides through it at a constant, calm speed; each LED is dimmed up/down
 * (PWM-style) as the text passes, so letters flow smoothly while every dot stays in place.
 */
export default function DotMatrix() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const pausedRef = useRef(false);
  const hoverRef = useRef(false);
  const nextRef = useRef<() => void>(() => {});

  useEffect(() => { pausedRef.current = paused; }, [paused]);

  useEffect(() => {
    const wrap = wrapRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    const strip = buildStrip();
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let isReduced = mq.matches;
    setReduced(isReduced);

    let P = 8.63, dpr = 1, cols = 0, halo = 0;
    let grid: HTMLCanvasElement | null = null;
    let sprites: HTMLCanvasElement[] = [];
    let clock = 0; // ms of "running" time
    let visible = false, raf = 0, last = 0;

    const layout = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      // whole device pixels per socket: grid and lit LEDs share exact pixel positions,
      // and the canvas is shown 1:1 (never resampled) — so no dot ever shimmers or drifts
      const stepPx = Math.max(4, Math.round((wrap.clientHeight / ROWS) * dpr));
      P = stepPx / dpr;
      const w = wrap.clientWidth;
      cols = Math.ceil(w / P);
      canvas.width = Math.round(w * dpr);
      canvas.height = ROWS * stepPx;
      canvas.style.width = `${canvas.width / dpr}px`;
      canvas.style.height = `${canvas.height / dpr}px`;
      canvas.style.top = `${Math.round(((wrap.clientHeight - canvas.height / dpr) / 2) * dpr) / dpr}px`;
      canvas.style.bottom = 'auto';
      const s = DOT * stepPx;

      // the physical board: every socket, unlit
      grid = document.createElement('canvas');
      grid.width = canvas.width; grid.height = canvas.height;
      const g = grid.getContext('2d')!;
      g.fillStyle = C_BG; g.fillRect(0, 0, grid.width, grid.height);
      const off = new Path2D();
      for (let c = 0; c < cols; c++) for (let r = 0; r < ROWS; r++) dot(off, c * stepPx, r * stepPx, s);
      g.fillStyle = C_OFF; g.fill(off);

      // one lit LED per tone; glow = Figma drop shadow (blur 1.6 at 7.55 dot) scaled to this pitch
      halo = Math.ceil(P * dpr * 0.5);
      sprites = TONE_KEYS.map((k) => {
        const c = document.createElement('canvas');
        c.width = c.height = Math.ceil(s) + halo * 2;
        const x = c.getContext('2d')!;
        if (TONES[k].glow) { x.shadowColor = TONES[k].glow; x.shadowBlur = s * 0.21 * 2; }
        x.fillStyle = TONES[k].fill;
        x.beginPath(); dot(x, halo, halo, s); x.fill();
        return c;
      });
      lastFrame.i = -1;
    };

    const ease = (x: number) => { const t = Math.min(Math.max((x - (1 - FADE) / 2) / FADE, 0), 1); return t * t * (3 - 2 * t); };
    const lastFrame = { i: -1, f: -1 };

    const render = (pos: number) => {
      if (!grid) return;
      const i0 = Math.floor(pos);
      const f = ease(pos - i0);
      if (i0 === lastFrame.i && Math.abs(f - lastFrame.f) < 0.004) return; // nothing visibly changed
      lastFrame.i = i0; lastFrame.f = f;
      ctx.globalAlpha = 1;
      ctx.drawImage(grid, 0, 0);
      const step = Math.round(P * dpr);
      const N = strip.n;
      for (let c = 0; c < cols; c++) {
        const a = (i0 + c) % N, b = (i0 + c + 1) % N;
        const A = strip.bits[a], B = strip.bits[b];
        if (!A && !B) continue;
        const sa = sprites[strip.tone[a]], sb = sprites[strip.tone[b]];
        const x = c * step - halo;
        for (let r = 0; r < 7; r++) {
          const on1 = (A >> r) & 1, on2 = (B >> r) & 1;
          if (!on1 && !on2) continue;
          const y = (r + TEXT_ROW) * step - halo;
          if (on1 && on2) { ctx.globalAlpha = 1; ctx.drawImage(f < 0.5 ? sa : sb, x, y); }
          else if (on1) { ctx.globalAlpha = 1 - f; ctx.drawImage(sa, x, y); }
          else { ctx.globalAlpha = f; ctx.drawImage(sb, x, y); }
        }
      }
      ctx.globalAlpha = 1;
    };

    const frame = (now: number) => {
      const dt = last ? Math.min(now - last, 64) : 0;
      last = now;
      if (!isReduced && !pausedRef.current && !hoverRef.current) clock += dt;
      render(((clock / 1000) * COLS_PER_SECOND) % strip.n);
      raf = visible && !document.hidden ? requestAnimationFrame(frame) : 0;
    };
    const start = () => { if (!raf) { last = 0; lastFrame.i = -1; raf = requestAnimationFrame(frame); } };

    const starts: number[] = [];
    { let x = 0; milestones.forEach((m) => { starts.push(x); x += LEAD + textToColumns(`${pad(m.day)} ${m.label}  ${m.status}`).length + TRAIL; }); }
    nextRef.current = () => {
      const pos = ((clock / 1000) * COLS_PER_SECOND) % strip.n;
      const next = starts.find((x) => x > pos + 0.5) ?? 0;
      clock = (next / COLS_PER_SECOND) * 1000;
      lastFrame.i = -1;
      start();
    };

    layout();
    const ro = new ResizeObserver(() => { layout(); start(); });
    ro.observe(wrap);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); });
    io.observe(wrap);
    const onVis = () => { if (!document.hidden && visible) start(); };
    document.addEventListener('visibilitychange', onVis);
    const onMq = () => { isReduced = mq.matches; setReduced(isReduced); start(); };
    mq.addEventListener('change', onMq);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      document.removeEventListener('visibilitychange', onVis); mq.removeEventListener('change', onMq);
    };
  }, []);

  return (
    <section className="board theme-dark" aria-labelledby="board-title" data-header-theme="dark">
      <h2 id="board-title" className="sr-only">Project board</h2>
      <div className="container board__rail">
        <p className="t-label">{rail}</p>
        <button
          className="board__toggle t-label"
          onClick={() => (reduced ? nextRef.current() : setPaused((v) => !v))}
          aria-pressed={reduced ? undefined : paused}
        >
          {reduced ? 'Next milestone →' : paused ? '▶ Play' : '❚❚ Pause'}
        </button>
      </div>
      <div
        ref={wrapRef}
        className="board__display"
        onPointerEnter={(e) => { if (e.pointerType === 'mouse') hoverRef.current = true; }}
        onPointerLeave={() => { hoverRef.current = false; }}
      >
        <canvas ref={canvasRef} aria-hidden="true" />
      </div>
      <ol className="sr-only">
        {milestones.map((m) => (
          <li key={m.day}>Day {m.day}: {m.label.toLowerCase()} — {m.status.toLowerCase()}</li>
        ))}
      </ol>
    </section>
  );
}

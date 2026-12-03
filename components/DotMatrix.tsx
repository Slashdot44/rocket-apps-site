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
const BOARD_COLS = 154;
const LABEL_COL = 5;
const STATUS_COL = 107;
const DOT = 7.552 / 8.63;

/** Shift the message one column every 1/30 s: exactly 2 frames at 60 Hz (4 at 120 Hz),
 *  fast enough that discrete on/off steps read as fluid motion — like a real LED ticker. */
const STEP_MS = 1000 / 30;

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

/** The message strip: one 7-bit column per display column + the tone of that column. */
function buildStrip() {
  const n = BOARD_COLS * milestones.length;
  const bits = new Uint8Array(n);
  const tone = new Uint8Array(n);
  milestones.forEach((m, b) => {
    const base = b * BOARD_COLS;
    const t = TONE_KEYS.indexOf(m.tone);
    for (let i = 0; i < BOARD_COLS; i++) tone[base + i] = t;
    textToColumns(`${pad(m.day)} ${m.label}`).forEach((c, i) => { bits[base + LABEL_COL + i] = c; });
    textToColumns(m.status).forEach((c, i) => { bits[base + STATUS_COL + i] = c; });
  });
  return { bits, tone, n };
}

/** One dot = the brand module: a square with two 45° cuts (same as the KV Day tile). */
function dot(p: Path2D | CanvasRenderingContext2D, x: number, y: number, s: number) {
  const k = 0.412 * s;
  p.moveTo(x + k, y); p.lineTo(x + s, y); p.lineTo(x + s, y + s - k);
  p.lineTo(x + s - k, y + s); p.lineTo(x, y + s); p.lineTo(x, y + k); p.closePath();
}

/**
 * Classic dot-matrix LED ticker. The dots never move: each one is only ever ON or OFF.
 * A frame buffer window slides along the message strip one column per step, and because
 * the steps are fast and perfectly regular the lettering appears to flow across the board.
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

    let P = 8.63, dpr = 1, cols = 0, pad = 0;
    let grid: HTMLCanvasElement | null = null;
    let sprites: HTMLCanvasElement[] = [];
    let clock = 0; // ms of "running" time
    let drawnCol = -1;
    let visible = false, raf = 0, last = 0;

    const layout = () => {
      P = wrap.clientHeight / ROWS;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = wrap.clientWidth;
      cols = Math.ceil(w / P);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(ROWS * P * dpr);
      const s = DOT * P * dpr;

      // the physical board: every socket, unlit
      grid = document.createElement('canvas');
      grid.width = canvas.width; grid.height = canvas.height;
      const g = grid.getContext('2d')!;
      g.fillStyle = C_BG; g.fillRect(0, 0, grid.width, grid.height);
      const off = new Path2D();
      for (let c = 0; c < cols; c++) for (let r = 0; r < ROWS; r++) dot(off, c * P * dpr, r * P * dpr, s);
      g.fillStyle = C_OFF; g.fill(off);

      // one lit LED per tone; glow = Figma drop shadow (blur 1.6 at 7.55 dot) scaled to this pitch
      pad = Math.ceil(P * dpr * 0.5);
      sprites = TONE_KEYS.map((k) => {
        const c = document.createElement('canvas');
        c.width = c.height = Math.ceil(s) + pad * 2;
        const x = c.getContext('2d')!;
        if (TONES[k].glow) { x.shadowColor = TONES[k].glow; x.shadowBlur = s * 0.21 * 2; }
        x.fillStyle = TONES[k].fill;
        x.beginPath(); dot(x, pad, pad, s); x.fill();
        return c;
      });
      drawnCol = -1;
    };

    const render = (col: number) => {
      if (!grid) return;
      ctx.drawImage(grid, 0, 0);
      const step = P * dpr;
      for (let c = 0; c < cols; c++) {
        const src = (((col + c) % strip.n) + strip.n) % strip.n;
        const bits = strip.bits[src];
        if (!bits) continue;
        const sprite = sprites[strip.tone[src]];
        for (let r = 0; r < 7; r++) if ((bits >> r) & 1) ctx.drawImage(sprite, c * step - pad, (r + TEXT_ROW) * step - pad);
      }
      drawnCol = col;
    };

    const frame = (now: number) => {
      const dt = last ? Math.min(now - last, 64) : 0;
      last = now;
      if (!isReduced && !pausedRef.current && !hoverRef.current) clock += dt;
      const col = Math.floor(clock / STEP_MS) % strip.n;
      if (col !== drawnCol) render(col); // only repaint when the frame buffer actually changes
      raf = visible && !document.hidden ? requestAnimationFrame(frame) : 0;
    };
    const start = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };

    nextRef.current = () => {
      const col = Math.floor(clock / STEP_MS);
      clock = ((Math.floor(col / BOARD_COLS) + 1) * BOARD_COLS % strip.n) * STEP_MS;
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

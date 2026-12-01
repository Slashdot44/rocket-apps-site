'use client';

import { useEffect, useRef, useState } from 'react';
import { textToColumns } from './dotfont';
import { milestones, rail } from '@/lib/content';

/* Geometry from Figma: KV/Project Board · Dot Grid — 13 rows, 154 columns per board,
   dot 14 on a 16 pitch (scaled to 7.55 on 8.63 at 1440), glyphs on rows 4–10. */
const ROWS = 13;
const TEXT_ROW = 3;
const BOARD_COLS = 154;
const LABEL_COL = 5;
const STATUS_COL = 107;
const P_MAX = 8.63;
const P_MIN = 2.53;
const DOT = 7.552 / 8.63;

/* motion */
const STEP_MS = 48; // one column per step — a real board moves in whole dots, never sub-pixel
const HOLD_MS = 2600; // each milestone holds long enough to be read
const TAU_ON = 18; // LED rise
const TAU_OFF = 48; // short afterglow — reads as a real board, never smears
const BLINK_MS = 560;

const C_BG = '#140726';
const C_OFF = '#24123f';
const C_ON = '#c797e5';

const pad = (n: number) => String(n).padStart(3, '0');

type Track = { cols: Uint8Array; blink: Uint8Array; length: number };

function buildTrack(): Track {
  const length = BOARD_COLS * milestones.length;
  const cols = new Uint8Array(length);
  const blink = new Uint8Array(length);
  milestones.forEach((m, b) => {
    const base = b * BOARD_COLS;
    textToColumns(`${pad(m.day)} ${m.label}`).forEach((c, i) => { cols[base + LABEL_COL + i] = c; });
    const s = textToColumns(m.status);
    s.forEach((c, i) => {
      cols[base + STATUS_COL + i] = c;
      if (m.status === 'NOW') blink[base + STATUS_COL + i] = 1;
    });
  });
  return { cols, blink, length };
}

/** The dot is the brand module: a square with two 45° cuts (same as the KV Day tile). */
function dotPath(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  const k = 0.412 * s;
  ctx.moveTo(x + k, y);
  ctx.lineTo(x + s, y);
  ctx.lineTo(x + s, y + s - k);
  ctx.lineTo(x + s - k, y + s);
  ctx.lineTo(x, y + s);
  ctx.lineTo(x, y + k);
  ctx.closePath();
}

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
    const track = buildTrack();
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let isReduced = mq.matches;
    setReduced(isReduced);

    let P = P_MAX, cols = 0, dpr = 1;
    let level = new Float32Array(0);
    let power = new Float32Array(0); // boot: per-dot power-on time
    let bg: HTMLCanvasElement | null = null;
    let on: HTMLCanvasElement | null = null;
    let offset = 0;
    let lastStep = 0;
    let holdUntil = 0;
    let booted = 0;
    let visible = false;
    let raf = 0;
    let last = 0;

    const layout = () => {
      const w = wrap.clientWidth;
      P = wrap.clientHeight / ROWS || Math.min(P_MAX, Math.max(P_MIN, w / BOARD_COLS)); // CSS owns the height (no layout shift)
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cols = Math.ceil(w / P) + 1;
      const h = ROWS * P;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const prev = level;
      level = new Float32Array(cols * ROWS);
      level.set(prev.subarray(0, Math.min(prev.length, level.length)));
      power = new Float32Array(cols * ROWS).map(() => Math.random());

      const s = DOT * P * dpr;
      // sprite: lit dot with a soft LED bloom
      const padPx = Math.ceil(P * dpr);
      on = document.createElement('canvas');
      on.width = on.height = Math.ceil(s + padPx * 2);
      const o = on.getContext('2d')!;
      o.shadowColor = 'rgba(199,151,229,0.75)';
      o.shadowBlur = Math.max(2, P * dpr * 0.55);
      o.fillStyle = C_ON;
      o.beginPath(); dotPath(o, padPx, padPx, s); o.fill();
      // static layer: the unlit grid
      bg = document.createElement('canvas');
      bg.width = canvas.width; bg.height = canvas.height;
      const b = bg.getContext('2d')!;
      b.fillStyle = C_BG; b.fillRect(0, 0, bg.width, bg.height);
      b.fillStyle = C_OFF;
      b.beginPath();
      for (let c = 0; c < cols; c++) for (let r = 0; r < ROWS; r++) dotPath(b, c * P * dpr, r * P * dpr, s);
      b.fill();
    };

    const target = (c: number, r: number, now: number) => {
      if (r < TEXT_ROW || r >= TEXT_ROW + 7) return 0;
      const i = (offset + c) % track.length;
      const bit = (track.cols[i] >> (r - TEXT_ROW)) & 1;
      if (!bit) return 0;
      if (track.blink[i] && !isReduced && Math.floor(now / BLINK_MS) % 2 === 1) return 0.18;
      if (booted && now < booted + 300 + power[c * ROWS + r] * 900) return 0; // boot sparkle
      return 1;
    };

    const draw = (now: number) => {
      const dt = last ? Math.min(now - last, 64) : 16;
      last = now;
      const playing = !isReduced && !pausedRef.current && !hoverRef.current;
      if (playing && now >= holdUntil && now - lastStep >= STEP_MS) {
        offset = (offset + 1) % track.length;
        lastStep = now;
        if (offset % BOARD_COLS === 0) holdUntil = now + HOLD_MS;
      }
      const kOn = 1 - Math.exp(-dt / TAU_ON);
      const kOff = 1 - Math.exp(-dt / TAU_OFF);
      const padPx = Math.ceil(P * dpr);
      const bootA = booted ? Math.min((now - booted) / 400, 1) : 1;

      ctx.globalAlpha = 1;
      ctx.fillStyle = C_BG;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = bootA;
      if (bg) ctx.drawImage(bg, 0, 0);
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < ROWS; r++) {
          const idx = c * ROWS + r;
          const t = target(c, r, now);
          const v = level[idx] + (t - level[idx]) * (t > level[idx] ? kOn : kOff);
          level[idx] = v;
          if (v > 0.015 && on) {
            ctx.globalAlpha = v;
            ctx.drawImage(on, c * P * dpr - padPx, r * P * dpr - padPx);
          }
        }
      }
      raf = visible ? requestAnimationFrame(draw) : 0;
    };

    const start = () => {
      if (raf) return;
      last = 0;
      raf = requestAnimationFrame(draw);
    };

    nextRef.current = () => {
      offset = (Math.floor(offset / BOARD_COLS) + 1) * BOARD_COLS % track.length;
      holdUntil = performance.now() + HOLD_MS;
      start();
    };

    layout();
    const ro = new ResizeObserver(() => { layout(); start(); });
    ro.observe(wrap);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) {
        if (!booted && !isReduced) { booted = performance.now(); holdUntil = booted + 1200 + HOLD_MS; }
        start();
      }
    });
    io.observe(wrap);
    const onVis = () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (visible) start(); };
    document.addEventListener('visibilitychange', onVis);
    const onMq = () => { isReduced = mq.matches; setReduced(isReduced); start(); };
    mq.addEventListener('change', onMq);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      mq.removeEventListener('change', onMq);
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

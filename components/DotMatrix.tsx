'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { textToColumns } from './dotfont';
import { milestones, rail } from '@/lib/content';

/* Geometry from Figma: KV/Project Board · Dot Grid — 13 rows, 154 columns per board,
   dot 14 on a 16 pitch (7.55 on 8.63 at 1440), glyphs on rows 4–10.
   The "Ticker track · 6 milestones" is one long strip of boards — that is what moves. */
const ROWS = 13;
const TEXT_ROW = 3;
const BOARD_COLS = 154;
const LABEL_COL = 5;
const STATUS_COL = 107;
const DOT = 7.552 / 8.63;
const DOTS_PER_SECOND = 8; // ≈ 69 px/s at desktop pitch — calm, readable, constant

const C_BG = '#140726';
const C_OFF = '#24123f';
const C_ON = '#c797e5';

const pad = (n: number) => String(n).padStart(3, '0');

function buildTrack(): Uint8Array {
  const cols = new Uint8Array(BOARD_COLS * milestones.length);
  milestones.forEach((m, b) => {
    const base = b * BOARD_COLS;
    textToColumns(`${pad(m.day)} ${m.label}`).forEach((c, i) => { cols[base + LABEL_COL + i] = c; });
    textToColumns(m.status).forEach((c, i) => { cols[base + STATUS_COL + i] = c; });
  });
  return cols;
}

/** Draw the whole track once. Each dot is the brand module (square, two 45° cuts). Movement is then a pure compositor transform — perfectly smooth. */
function paint(canvas: HTMLCanvasElement, track: Uint8Array, P: number, dpr: number) {
  const W = track.length * P;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(ROWS * P * dpr);
  canvas.style.width = `${W}px`;
  const ctx = canvas.getContext('2d')!;
  const s = DOT * P * dpr;
  ctx.fillStyle = C_BG;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const off = new Path2D();
  const on = new Path2D();
  for (let c = 0; c < track.length; c++) {
    for (let r = 0; r < ROWS; r++) {
      const lit = r >= TEXT_ROW && r < TEXT_ROW + 7 && (track[c] >> (r - TEXT_ROW)) & 1;
      const x = c * P * dpr, y = r * P * dpr, k = 0.412 * s;
      const p = lit ? on : off;
      p.moveTo(x + k, y); p.lineTo(x + s, y); p.lineTo(x + s, y + s - k); p.lineTo(x + s - k, y + s); p.lineTo(x, y + s); p.lineTo(x, y + k); p.closePath();
    }
  }
  ctx.fillStyle = C_OFF; ctx.fill(off);
  ctx.fillStyle = C_ON; ctx.fill(on);
  return W;
}

export default function DotMatrix() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const aRef = useRef<HTMLCanvasElement>(null);
  const bRef = useRef<HTMLCanvasElement>(null);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [geo, setGeo] = useState<{ w: number; p: number } | null>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const wrap = wrapRef.current!;
    const track = buildTrack();
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    let lastKey = '';
    const draw = () => {
      const P = wrap.clientHeight / ROWS;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const key = `${P.toFixed(3)}@${dpr}`;
      if (key === lastKey) return;
      lastKey = key;
      const w = paint(aRef.current!, track, P, dpr);
      paint(bRef.current!, track, P, dpr);
      setGeo({ w, p: P });
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(wrap);
    const onMq = () => setReduced(mq.matches);
    mq.addEventListener('change', onMq);
    return () => { ro.disconnect(); mq.removeEventListener('change', onMq); };
  }, []);

  const style = geo
    ? ({
        '--track-w': `${geo.w}px`,
        '--loop': `${(geo.w / (geo.p * DOTS_PER_SECOND)).toFixed(1)}s`,
        '--step-x': `${-((step % milestones.length) * BOARD_COLS * geo.p)}px`,
      } as CSSProperties)
    : undefined;

  return (
    <section className="board theme-dark" aria-labelledby="board-title" data-header-theme="dark">
      <h2 id="board-title" className="sr-only">Project board</h2>
      <div className="container board__rail">
        <p className="t-label">{rail}</p>
        <button
          className="board__toggle t-label"
          onClick={() => (reduced ? setStep((v) => v + 1) : setPaused((v) => !v))}
          aria-pressed={reduced ? undefined : paused}
        >
          {reduced ? 'Next milestone →' : paused ? '▶ Play' : '❚❚ Pause'}
        </button>
      </div>
      <div ref={wrapRef} className="board__display" data-inview data-paused={paused} data-ready={!!geo} style={style}>
        <div className="board__track" aria-hidden="true">
          <canvas ref={aRef} />
          <canvas ref={bRef} />
        </div>
      </div>
      <ol className="sr-only">
        {milestones.map((m) => (
          <li key={m.day}>Day {m.day}: {m.label.toLowerCase()} — {m.status.toLowerCase()}</li>
        ))}
      </ol>
    </section>
  );
}

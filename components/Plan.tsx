'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import Calendar from './Calendar';
import { stages, plan } from '@/lib/content';

const pad = (n: number) => String(n).padStart(3, '0');

/**
 * Scroll-linked plan: the sticky calendar follows the reader through the four stages.
 * Each stage row maps its own scroll span onto its day range, so the calendar
 * is always showing the day the reader is reading about.
 */
export default function Plan() {
  const listRef = useRef<HTMLOListElement>(null);
  const [day, setDay] = useState(14);
  const [progress, setProgress] = useState<number[]>(() => stages.map(() => 0));

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const rows = Array.from(list.querySelectorAll<HTMLElement>('[data-stage]'));
    let raf = 0;
    const update = () => {
      raf = 0;
      const anchor = window.innerHeight * 0.45;
      let d = 1;
      const p: number[] = [];
      rows.forEach((row, i) => {
        const r = row.getBoundingClientRect();
        const t = Math.min(Math.max((anchor - r.top) / Math.max(r.height, 1), 0), 1);
        p.push(t);
        if (anchor >= r.top) {
          const s = stages[i];
          d = Math.round(s.from + (s.to - s.from) * t);
        }
      });
      setDay((prev) => (prev === d ? prev : d));
      setProgress((prev) => (prev.every((v, i) => Math.abs(v - p[i]) < 0.01) ? prev : p));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(raf); };
  }, []);

  const activeIdx = Math.max(0, stages.findIndex((s) => day >= s.from && day <= s.to));
  const active = stages[activeIdx];

  return (
    <div className="plan__row">
      <div className="plan__cal">
        <Calendar day={day} label={`Day ${day} of 100, ${active.name} stage`} />
        <p className="t-label plan__caption" aria-live="polite" aria-atomic="true">
          Day {pad(day)} / 100 · {active.name}
        </p>
      </div>
      <div>
        <ol ref={listRef} aria-label="The four stages">
          {stages.map((s, i) => (
            <li
              key={s.name}
              data-stage
              className="stage"
              data-active={i === activeIdx}
              data-done={i < activeIdx}
              style={{ '--p': progress[i] } as CSSProperties}
            >
              <p className="t-label stage__days">Days {s.from}–{s.to}</p>
              <div className="stage__copy">
                <h3 className="t-h3">{s.name}</h3>
                <p className="stage__body">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="plan__note">
          <p className="t-small muted">{plan.note}</p>
          <a className="btn btn--text" href="#one-team">
            {plan.link} <span className="btn__arrow" aria-hidden="true">→</span>
          </a>
        </div>
      </div>
    </div>
  );
}

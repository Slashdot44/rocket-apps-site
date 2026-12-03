import type { Metadata } from 'next';
import CalendarStatic from '@/components/CalendarStatic';
import Logo from '@/components/Logo';

export const metadata: Metadata = {
  title: 'Rocket.app — Design system',
  robots: { index: false, follow: false },
};

const colors = [
  ['brand/void', '#140726', 'Dark canvas, text on Flame'],
  ['brand/orbit', '#24123F', 'kv/module/next (dark), dot off'],
  ['brand/plasma', '#5B2BB5', 'kv/module/done, cards'],
  ['brand/nebula', '#C797E5', 'Logo mark, dot on, tags'],
  ['accent/ion', '#7FE3F0', 'kv/module/today, active stage'],
  ['accent/flame', '#FF8A3D', 'Primary CTA only — one per view'],
  ['brand/stardust', '#F6F2FC', 'Light canvas'],
  ['brand/starlight', '#FAF9F6', 'Text on dark'],
];

const type = [
  ['Display', 't-display', '112 / 0.96 / −4% · mobile 52 / 1 / −3%', '100 days.'],
  ['H2', 't-h2', '48 / 1.1 / −2% · mobile 32 / 1.12', 'Three ways to start.'],
  ['H3', 't-h3', '28 / 1.25 / −1%', 'Discovery'],
  ['Lead', 't-lead', '22 / 1.5 · mobile 18', 'One team for discovery, design and engineering.'],
  ['Body', 't-body', '18 / 1.6 · mobile 16', 'Engineering, integration and testing.'],
  ['Small', 't-small', '15 / 1.5 · mobile 14', 'The numbers are a starting plan.'],
  ['Label', 't-label', 'Geist Mono 13 / 1.3 / +6% caps', 'Day 014 / 100 · Discovery'],
];

const motion = [
  ['--ease-out', 'cubic-bezier(.23,1,.32,1)', 'Enters, reveals, hover returns'],
  ['--ease-in-out', 'cubic-bezier(.77,0,.175,1)', 'On-screen movement (key-art drift)'],
  ['--ease-drawer', 'cubic-bezier(.32,.72,0,1)', 'Header hide/show, sheets'],
  ['press', '140ms', 'scale(.97) on :active'],
  ['hover', '180ms', 'Colour, border, arrow nudge 4px'],
  ['reveal', '700ms + 70–90ms stagger', 'Opacity, 12px rise, 2px blur melt'],
  ['calendar fill', '1.7s, delays = inverse ease-in-out ± seeded jitter; 560–800ms per day', 'Each passed day warms through Ion → Done; today: tile-shaped glow + outline ripple (3.2s)'],
  ['dot matrix', 'ON/OFF only, 1 column per 1/30 s (2 frames @60 Hz)', 'Fixed grid, message strip flows through; done Nebula, now Ion, next Starlight'],
  ['scroll calendar', 'scroll-linked, 260ms colour transition', 'Interruptible: scrolling back reverses smoothly'],
];

export default function System() {
  return (
    <main className="theme-dark" style={{ minHeight: '100vh' }}>
      <div className="container spec">
        <div style={{ width: 171, height: 24 }}><Logo /></div>
        <h1 className="t-h2" style={{ marginTop: 40 }}>Design system</h1>
        <p className="t-lead" style={{ maxWidth: 640, marginTop: 16 }}>
          Tokens mirror the Figma variables 1:1 (collection “color / space / radius / Web”). Everything on the landing page is built from what is on this page.
        </p>

        <h2 className="t-h3">Colour</h2>
        <div className="spec__grid">
          {colors.map(([n, h, u]) => (
            <div key={n} className="spec__item">
              <div className="swatch" style={{ background: h }} />
              <p className="t-label">{n}</p>
              <p className="t-small muted">{h} · {u}</p>
            </div>
          ))}
        </div>

        <h2 className="t-h3">Type — Geist / Geist Mono</h2>
        <table>
          <tbody>
            {type.map(([n, c, spec, sample]) => (
              <tr key={n}><th style={{ width: 160 }}>{n}<br /><span className="t-small">{spec}</span></th><td><p className={c} style={c === 't-display' ? { fontSize: 72 } : undefined}>{sample}</p></td></tr>
            ))}
          </tbody>
        </table>

        <h2 className="t-h3">Space, radius, layout</h2>
        <table>
          <tbody>
            <tr><th>layout/margin</th><td>64 desktop · 40 tablet · 20 mobile</td></tr>
            <tr><th>space/section</th><td>160 · 120 · 88</td></tr>
            <tr><th>space/stack-xl / l / s</th><td>96 / 64 / 16 · mobile 48 / 40 / 16</td></tr>
            <tr><th>radius/button · card</th><td>999 · 24 (mobile 20)</td></tr>
            <tr><th>module</th><td>34 × 34 tile in a 40 × 40 cell, inset 3, two 45° cuts — used for tiles, dots, cards and photo frames</td></tr>
          </tbody>
        </table>

        <h2 className="t-h3">Motion</h2>
        <table>
          <tbody>{motion.map(([n, v, u]) => <tr key={n}><th style={{ width: 200 }}>{n}</th><td><code>{v}</code></td><td className="muted">{u}</td></tr>)}</tbody>
        </table>

        <h2 className="t-h3">Button — states</h2>
        <div className="spec__panel stack-24">
          {(['primary', 'secondary'] as const).map((k) => (
            <div key={k} className="spec__row">
              <span className="t-label muted" style={{ width: 110 }}>{k}</span>
              {['default', 'hover', 'focus', 'active', 'loading', 'disabled'].map((s) => (
                <div key={s} className="spec__item">
                  <span
                    className={`btn btn--${k} ${s === 'hover' ? 'is-hover' : ''} ${s === 'focus' ? 'is-focus' : ''} ${s === 'active' ? 'is-active' : ''}`}
                    data-loading={s === 'loading' ? 'true' : undefined}
                    aria-disabled={s === 'disabled' ? 'true' : undefined}
                    style={k === 'secondary' && s === 'loading' ? { color: 'transparent' } : undefined}
                  >
                    Book an intro call {k === 'secondary' && <span className="btn__arrow">→</span>}
                  </span>
                  <span className="t-label muted">{s}</span>
                </div>
              ))}
            </div>
          ))}
        </div>

        <h2 className="t-h3">Calendar — Done / Today / Next, empty and complete</h2>
        <div className="spec__row" style={{ alignItems: 'flex-start' }}>
          {[[0, 'empty · day 0'], [1, 'day 1'], [14, 'day 14'], [62, 'day 62'], [100, 'complete · day 100']].map(([dd, l]) => (
            <div key={String(l)} className="spec__item" style={{ width: 180 }}>
              <CalendarStatic day={Number(dd)} label={String(l)} intro={false} />
              <span className="t-label muted">{l}</span>
            </div>
          ))}
        </div>

        <h2 className="t-h3">Field — default, hover, focus, error, disabled</h2>
        <div className="spec__panel spec__row" style={{ alignItems: 'flex-start' }}>
          <label className="field"><span className="field__label">Work email</span><input className="field__input" placeholder="you@company.com" /></label>
          <label className="field"><span className="field__label">Hover</span><input className="field__input is-hover" placeholder="you@company.com" /></label>
          <label className="field"><span className="field__label">Focus</span><input className="field__input is-focus" defaultValue="anna@" /></label>
          <label className="field" data-invalid="true">
            <span className="field__label">Error</span>
            <input className="field__input" defaultValue="anna@company" aria-invalid="true" aria-describedby="err1" />
            <span id="err1" className="field__msg">Add the domain ending, e.g. company.com</span>
          </label>
          <label className="field"><span className="field__label">Disabled</span><input className="field__input" disabled placeholder="you@company.com" /></label>
        </div>

        <h2 className="t-h3">Headset (VR) translation</h2>
        <p className="t-body muted" style={{ maxWidth: 760 }}>
          In a headset the page becomes a curved panel ~1.5 m away. Targets grow to ≥ 60 mm (≈ 2.3° visual angle, ~2× the 44 px web minimum);
          gaze highlights (the hover state already lifts the tile / nudges the arrow), pinch commits (the :active scale .97 becomes the pinch feedback);
          the sticky calendar stays at eye height while stages scroll past; no motion is tied to head movement, and the dot-matrix board pauses on gaze.
        </p>
      </div>
    </main>
  );
}

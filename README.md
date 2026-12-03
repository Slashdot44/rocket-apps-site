# Rocket.app — landing page

From idea to working product in 100 days. A one-page site for a product studio, built from the Figma file *Rocket Brand Guidelines (Home · Desktop 1440 / Mobile 390)*.

## Problem & hypothesis

**For whom:** founders and product leads at startups and scale-ups who have a validated problem but not enough people to build the product.
**Problem:** studios all sound the same ("we design and build"), so the buyer can't tell what they actually get, by when, or how the work is organised. That uncertainty is what stops the first call.
**Hypothesis:** if the page makes the *plan itself* tangible (100 days you can watch fill up, four stages you can scroll through, milestones on a project board), visitors will understand the offer faster and trust it more than they would from copy alone.
**How we'd know it works:** intro-call CTA click-through ≥ 3% of sessions (`cta_click` events), ≥ 50% of visitors reach the "4 stages" section (scroll depth), and median time in that section ≥ 20 s. Compare against a static variant (no scroll-linked calendar) in an A/B test for two weeks.

## What's on the page

| Section | Motion / interaction |
| --- | --- |
| Header | Sticky, translucent. Hides on scroll down and returns on scroll up (320 ms drawer curve). Switches light/dark with the section underneath. Services popover scales from its trigger. Mobile: full-screen menu with staggered links. |
| Hero calendar | 100 Day Tiles. On load the days fill up to day 62: each passed day warms through Ion and settles to Done, with seeded per-tile jitter and duration so it reads organic, not like a progress bar. Pace follows ease-in-out. Today gets a glow in the module's own shape plus an outline that ripples out of it. Pure CSS, no hydration. |
| 100 days in 4 stages | Scroll-linked. The sticky calendar shows the day you are reading about, the active stage's Ion rule fills as you read through it, and the caption updates `Day 029 / 100 · Design`. On mobile the calendar collapses to the 4 × 25 banner grid from the design system and sticks under the header. |
| Project board | Classic dot-matrix LED ticker, 5 × 7 Dot Font (slashed zero). As in Figma “Led matrix”: the display is a fixed grid, the message strip (6 boards × 154 columns) passes through it. Dots only switch ON/OFF; the window shifts one column every 1/30 s (2 frames at 60 Hz), so the lettering flows. Colours by status: done Nebula + glow, now Ion + glow, next Starlight (“ON TIME”). Repaints only when the frame buffer changes. Pauses off-screen, on hover and with a Pause button (WCAG 2.2.2). |
| Key art strip | Full-bleed tile texture (anchored to the centre, half-tile offset as in Figma) with drifting multiply glows (only while visible). |
| Signature lockup | Engraved wordmark lit from inside. The Nebula glow follows the pointer with a damped spring; on touch it sweeps left ↔ right. |
| Everything else | Staggered reveal on scroll (opacity + 12 px rise), button press `scale(.97)`, arrow nudge on hover, photo settle, gentle parallax on the crossing photo. |

All motion has a `prefers-reduced-motion` path: no movement, final states shown, and the board becomes a "Next milestone" control.

## Design system

`/system` shows the tokens (colour, type, space, radius, motion) and the components with their states: button default/hover/focus/active/loading/disabled, calendar empty/day 1/14/62/complete, and field default/hover/focus/error/disabled. Tokens are CSS custom properties in `app/globals.css` and mirror the Figma variables 1:1. Light and dark are semantic scopes (`.theme-light` / `.theme-dark`).

**Headset translation (VR):** treat the page as a curved panel about 1.5 m away. Targets ≥ 60 mm (≈ 2.3°). Gaze = hover state, pinch = the `:active` press. The sticky calendar stays at eye height. No motion is tied to head movement.

## Run

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # static export → ./out
```

**Deploy (Vercel):** import the repo; framework preset "Next.js" is detected and needs no settings. Netlify: build `npm run build`, publish `out`.
**Analytics:** set `NEXT_PUBLIC_GTM_ID` to load GTM (GA4 inside it). Elements with `data-track` push `cta_click` to `dataLayer`. Add consent mode before enabling in the EU.

## Quality (production build)

* Lighthouse desktop: Performance 99 · Accessibility 100 · Best Practices 100 · SEO 100.
* Lighthouse mobile (simulated slow 4G, gzip): Performance 89–95 · 100 · 100 · 100. CLS 0.
* Zero console errors or warnings; tested at 390, 768 and 1440 px and with reduced motion.

## Structure

```
app/            layout (fonts, metadata, JSON-LD), page, /system, robots, sitemap, globals.css (tokens + styles)
components/     Header, Calendar (live), CalendarStatic (CSS intro), Plan, DotMatrix + dotfont, Signature, Motion, Analytics
lib/content.ts  all copy, kept separate from presentation
public/img      AVIF/WebP photos at 3 widths
```

## Placeholders to replace

Footer links for Careers, LinkedIn, Founder on LinkedIn, Privacy policy, Cookies and Company details point to `#…` anchors (titled "Placeholder"). CTAs open `mailto:hello@rocket.app` until there is a booking link. The milestone statuses on the board follow the hero calendar (today = day 62).

# Process notes

## Decisions and why

| Decision | Considered | Why this |
| --- | --- | --- |
| One motif, the 100-day calendar, carries all motion | Generic scroll effects, 3D, Lottie | The brand's module *is* a day. Animating days explains the offer ("100 days, planned") instead of decorating it. |
| Hero comet: delays = **inverse** of ease-in-out | Linear stagger; ease-in-out on the delays directly | Applying the curve to the delays bunched the first row into one flash. Inverting it makes the *position* of the comet follow ease-in-out: slow first days, fast middle, soft landing on "today". |
| Hero/services calendars are server-rendered, CSS-only | A React component with state | 300 decorative tiles hydrated by React cost about 300 ms TBT on mobile. One HTML string plus CSS keyframes costs nothing and works without JS. |
| Plan calendar is scroll-linked with **transitions** | Keyframes, autoplay | The reader controls the time. Transitions retarget, so scrolling back reverses smoothly. |
| Mobile plan: calendar becomes a sticky 4 × 25 strip | Keep the 10 × 10 grid above the stages (as in the mock) | A 350 px grid scrolls away before the stages, which breaks cause and effect. 4 × 25 is the banner grid from the same design system, so this is not new UI. |
| Dot matrix: a real LED ticker | v1 stepped + afterglow (smeared), v2 gliding strip (dots moved), v3 brightness interpolation (letters doubled mid-step), v4 hold + wipe/dissolve program (read as static) | A real ticker only switches LEDs on/off; what makes it look fluid is a fast, perfectly regular shift. One column per 1/30 s = exactly 2 frames at 60 Hz, crisp in every frame. Matches Figma “Led matrix”: fixed grid, content strip flowing through, colours by status. |
| Board has a Pause button | Hover-pause only | Moving content longer than 5 s needs a pause control (WCAG 2.2.2), and touch has no hover. |
| Headline: line-mask rise, no fade | Fade + blur per line | A heading at opacity 0 is not a valid LCP (Lighthouse returned NO_LCP). A masked rise is visible from frame one. |
| No animation library, no Tailwind | Motion, Tailwind | Everything is CSS transitions/keyframes plus requestAnimationFrame for the canvas board and the spring glow. First-load JS is 113 kB, mostly React itself. |
| Header inherits light/dark from the section underneath | Fixed dark header | That is the component's spec in Figma. |

## AI vs me

*(Filip: fill in your part honestly — the design file, art direction, the choice of the 100-day calendar as the motif, what you reviewed and changed.)*

**AI (Claude):** read the Figma file through the MCP (frames, variables, component descriptions, dot-font geometry, SVG paths); looked up motion references (Mobbin, UI8 animation guide, Emil Kowalski's design-engineering principles); wrote all the code, copy plumbing, the 5 × 7 font bitmaps, the `/system` page, README and these notes; ran the production build, screenshots at 390/1440, frame-by-frame checks of the animations, and Lighthouse. Fixed what those checks found: LCP, TBT, comet timing, LED smear, CTA width, glow position on the 25-column grid.
**Me (Filip):** _…_

## Time

AI implementation and verification took about 1.5 h of wall time in one session.
Your own time (design, review, deploy): _… h_. Count it honestly; that's what the 2–6 h scope is measured against.

## Next steps, given more time

1. A real booking flow (Cal.com embed) instead of `mailto:`, with the field states from `/system`.
2. Tie the board to real project data (CMS or Notion) so milestones and "today" are live.
3. Test the motion on low-end Android and in Safari, and tune the blur/backdrop cost there.
4. Run the A/B test from the README hypothesis: static calendar vs scroll-linked.
5. Add OG images per section and a proper cookie consent before analytics.

---
id: 5
title: Ship the 3D bottle behind the gate
status: blocked
blocks: []
---
# Ship the 3D bottle behind the gate

**Why.** Implements ADR-0005 and the ready half of spec `0002-3d-bottle.md`: the desktop
hero stops being a flat poster, without spending a WebGL context on phones, reduced-motion
users, or machines that cannot hold the frame rate.

**Does.** The `xl` hero slot renders a three.js bottle — profile from the spike ticket,
baked glass, GSAP entrance and pointer parallax — loaded on idle behind a gate. Everywhere
else the existing SVG remains, and it stays in the DOM behind the canvas as the fallback.

**Done when.**

- [ ] At 1440×900 with WebGL2 and motion allowed: canvas at `z-20`, SVG hidden after the
      first frame, outline wordmark still drawn above the bottle, CTA clickable.
- [ ] At 1024, at 390, and with `prefers-reduced-motion: reduce`: the 3D chunk is never
      requested and the SVG is what renders.
- [ ] The 3D chunk is ≤ 220 kB gzip and the entry chunk is unchanged from the pre-3D
      build; the chunk is requested only after first paint.
- [ ] CLS is 0 and LCP is within +200 ms of the pre-3D build on a cold Lighthouse run.
- [ ] Blocking the chunk in DevTools and disabling WebGL each leave the SVG in place, one
      handled warning in the console, and no layout shift.
- [ ] A hidden tab stops the rAF loop (no GPU work in the Performance panel for 30 s).

**Verify.**

```bash
pnpm build && ls -lh web/dist/assets/*.js
```

Then the acceptance table in `docs/specs/0002-3d-bottle.md`: 1440 (3D), 1280 (3D), 1024
(SVG), 390 (SVG), reduced motion (SVG), blocked chunk (SVG). The gate matrix is checkable
headlessly by asserting `canvas` presence/absence at those widths.

**Blocked by.** Ticket 0004 — the material decision has to land before this is sized.

# 3D bottle for the homepage

| Field | Value |
| --- | --- |
| Status | ready |
| Contract impact | none |
| Touches | web |
| ADR | ADR-0005 (enhancement, permanent SVG fallback) |
| Tickets | 0004, 0005 |

**Verdict:** feasible, but the bottle artwork is the risk, not three.js. A one-day
spike must prove that a rendered bottle can stand next to the current SVG at 1440px
before any of this is scheduled. The plan is staged so the site can stop after phase 1
and still look finished.

## Problem

The homepage has one authored element — a 39 kB SVG bottle — and it is flat. At 1440px
it reads as a poster: nothing moves, nothing responds, and the second visit is the same
as the first. The brief is to keep the bottle as the site's visual anchor while giving
the page something to look at and a reason to come back to the hero, without turning the
simulator into a different product.

## Scope

- **In:** a rendered bottle on the homepage at desktop widths, replacing the SVG in the
  same slot(s) and layer order, with an entrance animation and a pointer response;
  the existing SVG kept as the fallback; a device/feature gate that decides between them;
  a lazy load path that does not move LCP or CLS.
- **Out:** 3D anywhere in the simulator; product configurator / user-shaped bottle;
  physics, liquid simulation, or bottle opening; authoring or editing 3D models (the
  bottle is a dropped-in CC BY asset, not something we sculpt); SSR; changing the
  wordmark, CTA, or copy; sound.

## Interface

None. The bottle is decorative and sits entirely inside `web/`. `api/schemas.py` is not
touched, so `openapi.json`, `schemas/`, and `web/src/api/schema.d.ts` do not move and the
contract-drift check stays green.

## Where the bottle lives today

The SVG is used three times in `web/src/components/HomePage.tsx`:

| Placement | Breakpoint | Current behaviour |
| --- | --- | --- |
| Stacked wordmark hero | `< lg` (phone, tablet) | upright, in the flow, scaled with the viewport |
| Background layer | `≥ lg` (1024) | rotated 45°, `absolute`, `z-20`, between the solid wordmark and its outline (`z-30`) |

Only the second slot is a candidate for 3D. It is the composition the Figma artboard
specifies at 1440, the bottle is already a free-standing layer there, and the layer order
(solid wordmark → bottle → outline wordmark) can be preserved by putting a
`pointer-events-none` canvas at `z-20`. Below `lg` the stacked hero keeps the SVG — the
artboard is built around the letter columns, and a canvas there would cost GPU for a
composition that is already tight.

**Update (2026-12-10):** the breakpoint moved from 1280 to 1024 after the first ship.
1024 is still a laptop screen and shows the desktop composition; below it, phones and
tablets share the stacked hero. The in-flow block between `sm` and `xl` is gone.

## Feasibility

### 1. Model source — the real risk

No 3D asset exists in the repo, and nobody on the team models. Glass is the expensive
part of a bottle; the artwork's own highlights are what make it read as a bottle.

| Option | What it is | Cost | Risk |
| --- | --- | --- | --- |
| **A. Lathe silhouette** | Sample the SVG outline into ~40 profile points, `LatheGeometry` at release, real glass material | 1–2 d modelling by code, ~2 kB of profile data | Looks like a *different* bottle unless the profile is traced carefully; glass shading is unforgiving |
| **B. Extruded billboard** | The existing artwork rasterised to a texture on a shallow extruded shape, lit and tilted | 0.5 d, no new artwork | Sells 3D only within ±15–20° of front-on; rotation reveals the trick |
| **C. Sculpted GLB** | Buy/commission a bottle, bake textures, `GLTFLoader` | 1–3 MB asset + licence + an artist | Brand drift, load cost, the one option we cannot do alone |
| **D. Lathe + baked glass** | A, but the glass is faked: PMREM studio environment, `MeshPhysicalMaterial` with high `ior`/low roughness and **no** `transmission` | 1.5 d | Still a shader look, but ~free at runtime and safe on integrated GPUs |

**Recommendation:** spike **D**, keep **B** in the back pocket. Real `transmission`
(option A) needs an extra render pass per frame and is the single most likely cause of a
30 fps demo on a laptop iGPU. If D does not convince next to the SVG, stop and ship B —
it reuses the artwork, so it cannot look wrong.

**Outcome (2026-12-10):** shipped **C** instead. The spike proved the lathe holds 60 fps
(ticket 0004), but a single-bottle CC BY 4.0 model was found that needs no editing, no
artist and no pipeline — it drops in as one 44 kB GLB. See §7. The material decision from
D survives: the GLB's own `MeshPhysicalMaterial` is used with a procedural environment
and no `transmission`.

### 2. Rendering stack

`three` + `gsap`, both imported as a **lazy chunk** behind the gate. Plain three inside a
`useEffect` (mount → resize → rAF → dispose), not `@react-three/fiber`: one scene, one
object, no reconciler worth 40 kB and a second React version to track. This matches the
repo's existing taste — no component library, no state library, imperative where the DOM
is not React's.

`gsap` usage:

- entrance: one timeline on mount (rise + settle + a 2–3° turn), ≤ 1.2 s, `ease: 'power3.out'`;
- pointer: `gsap.quickTo` for rotation targets, so mousemove does not allocate tweens;
- idle: a slow sway driven by the same rAF loop, not a separate tween per frame;
- `prefers-reduced-motion: reduce` → no 3D at all (see the matrix), so GSAP never needs a
  "motion off" branch.

Licence to confirm at implementation: three is MIT; GSAP became free (plugins included)
in 2025 — record the confirmation in ADR-0005.

### 3. Performance budget

Current production bundle: **252 kB JS / 78 kB gzip**, 26 kB CSS, 1.8 MB paper texture
(the texture dominates).

| Budget | Target |
| --- | --- |
| 3D chunk (three + gsap + glue), gzip | ≤ 220 kB |
| Initial route JS | unchanged (the 3D chunk must not be in the entry graph) |
| Triangles / draw calls | ≤ 15 k / ≤ 10 |
| Device pixel ratio cap | `min(devicePixelRatio, 2)` |
| Frame rate | 60 fps at 1440×900 on a 2020 laptop iGPU; 30 fps floor |
| LCP delta | ≤ +200 ms warm cache (the chunk loads **after** first paint) |
| CLS | 0 — the SVG box is sized first, the canvas is absolutely positioned inside it |

If the budget is missed, the order of cuts is: DPR → sway → pointer response → 3D itself.

### 4. Loading and fallback

```
SVG renders first (today's markup, unchanged)
  └─ idle callback → gate() → import('./three/bottle')
        ├─ import or WebGL2 fails → keep SVG, drop the canvas
        └─ first frame drawn → cross-fade canvas in over 200 ms, then mark the SVG `hidden`
```

The SVG stays in the DOM (not removed) so a WebGL context loss has somewhere to fall
back to, and so the layout never depends on the canvas existing.

### 5. Device gate

Rendered only when **all** of these hold; otherwise the SVG remains:

| Check | Why |
| --- | --- |
| `matchMedia('(min-width: 1024px)')` | the laptop-and-up composition is where the bottle is a background layer |
| `prefers-reduced-motion: no-preference` | motion is the point; a still 3D bottle is not worth 200 kB |
| WebGL2 context creates | oldest supported baseline in Safari/Firefox |
| `navigator.hardwareConcurrency >= 4` | avoids phones-in-disguise and low-end Chromebooks |
| `navigator.deviceMemory >= 4` (where exposed) | Chrome-only; treat as advisory |
| `saveData !== true`, `effectiveType` not `2g` | respect the user's data switch |

### 6. Accessibility

- Canvas is `aria-hidden="true"` and `pointer-events-none`; it is decoration, and the
  wordmark and CTA carry all meaning.
- Nothing focusable inside the scene; no keyboard interaction to add.
- No information exists only in the 3D (the page reads identically with the SVG).
- Reduced motion is a gate, not a toggle — the SVG is what those users get, and it is
  already static.
- Tab-left blur: pause the rAF loop on `document.hidden` and when the canvas is
  off-screen (`IntersectionObserver`), so an idle tab costs nothing.

### 7. Assets and licence

- **The bottle** is `web/src/assets/home/wine-bottle.glb`: *3D Wine Bottle Model* by
  Johana-PS, **CC BY 4.0**, from Sketchfab. Optimised once with `@gltf-transform/cli`
  (`--compress meshopt --texture-compress webp --texture-size 512 --simplify false`):
  421 kB source → **44 kB GLB**, 5,219 vertices, 5,248 triangles, 3 draw calls, one
  512px WebP. The licence text sits next to the file (`wine-bottle.LICENSE.md`) and the
  homepage carries the CC BY credit line in the bottom-right corner.
- The model's own label is a stock mockup ("ONLINE LABEL"), so the label material is
  repainted at runtime with our wordmark — one `CanvasTexture`, no second asset, no
  third-party label art on screen.
- The spike's lathe profile (`web/src/three/bottle-profile.json`, 1.3 kB) stays as the
  record of ticket 0004; nothing imports it.
- No HDR file: the studio environment is built procedurally (`RoomEnvironment` through
  `PMREMGenerator`) — a ~1 kB description instead of a 1–2 MB `.hdr`.
- Any future asset must be CC0/CC-BY with the licence recorded next to the file.

## Effort

| Phase | Work | Estimate |
| --- | --- | --- |
| 0. Spike | Lathe profile + baked glass in a bare page at 1440; render next to the SVG | 1–1.5 d |
| 1. Decide | D or B, written into ADR-0005 | 0.5 d |
| 2. Ship | `Bottle3D` module, gate, lazy import, fallback, dispose | 1 d |
| 3. Motion | GSAP entrance + pointer, reduced-motion path | 0.5–1 d |
| 4. Verify | device matrix, DPR/perf tuning, screenshots at 1440/1280/1024/390 | 1 d |
| — | docs, ticket close-out | 0.5 d |

≈ 5 person-days, +1 buffer. Phase 0 is the go/no-go: if the spike does not beat the SVG,
the remaining 3.5 days are not spent.

## Verification

```bash
pnpm --filter @enolyze/web build
ls -lh web/dist/assets/*.js                      # entry chunk unchanged, 3D chunk ≤ 220 kB
```

Then, on the built site (`uv run uvicorn api.main:app --port 8000` after `pnpm build`):

| Case | Expected |
| --- | --- |
| 1440×900, WebGL2 on | canvas at `z-20`, SVG hidden after the first frame, wordmark outline still on top |
| 1440×900, reduced motion | no canvas request at all; SVG visible |
| 1024×768, WebGL2 on | canvas at `z-20`, SVG hidden, outline on top, CTA clickable |
| 768×1024 | SVG only, stacked hero; the 3D chunk never requested |
| 390×844 | SVG only, stacked hero |
| DevTools → disable WebGL / block the 3D chunk | SVG stays, console has one handled warning, no layout shift |
| Lighthouse (mobile + desktop) | CLS 0, LCP within +200 ms of the pre-3D build |
| Tab hidden for 30 s | rAF stopped, no GPU work (Performance panel) |

The gate matrix is checkable headlessly with the same CDP harness already used for the
responsive screenshots: assert `canvas` presence at 1024 and 1440, absence at 768 and 390.

## Risks

| Risk | Likelihood | Response |
| --- | --- | --- |
| The rendered bottle looks worse than the SVG | Medium | Phase 0 gate; option B uses the artwork itself, so it cannot drift |
| 30 fps on an integrated GPU at 1440p | Medium | Baked glass instead of `transmission`, DPR cap, cut sway then pointer |
| 200 kB chunk moves LCP | Medium | lazy import after first paint; never preload on non-qualifying devices |
| Canvas order breaks the wordmark outline layering | Low | canvas at `z-20`, outline stays `z-30`; assert visually at 1440 |
| The page becomes a demo of a bottle rather than a simulator teaser | Medium | motion budget: entrance ≤ 1.2 s, sway amplitude ≤ 2°, no autoplay loop that distracts from the CTA |
| New runtime deps nobody owns | Low | ADR-0005 records the decision and the licence; one module, no abstraction |

## Decisions

1. **Breakpoint:** 3D from `≥ 1024`. A 1024-wide screen is still a laptop and gets the
   desktop composition; below that, phones and tablets share the stacked hero and the SVG.
2. **Reduced motion:** SVG only. No still 3D frame — a static canvas is 200 kB of nothing.
3. **Material:** baked glass first. `transmission` is only revisited if the spike holds
   60 fps with it; the fallback material is the extruded billboard of the existing artwork.
4. **Pointer response:** yes, subtle — 2–3° yaw/pitch via `gsap.quickTo`, settled back to
   rest when the pointer leaves. Off under reduced motion, which is already the SVG path.
5. **ADR:** recorded as ADR-0005. It covers the part that is hard to reverse — that the SVG
   fallback is permanent and no layout depends on WebGL. The breakpoint and the material
   are one-line changes and deliberately not frozen by it.
6. **Asset:** the shipped bottle is the CC BY GLB (§7), not the traced lathe. Ticket 0004
   proved the lathe's frame rate and silhouette, but a real bottle reads as an object at
   hero size where a lathe reads as a shader — and the model needed no editing, so option C
   stopped being the expensive one. ADR-0005 froze the gate, the material and the fallback,
   not the asset, so this is recorded here rather than in a new ADR.

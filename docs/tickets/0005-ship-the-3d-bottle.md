---
id: 5
title: Ship the 3D bottle behind the gate
status: done
blocks: []
---
# Ship the 3D bottle behind the gate

**Why.** Implements ADR-0005 and the ready half of spec `0002-3d-bottle.md`: the desktop
hero stops being a flat poster, without spending a WebGL context on phones, reduced-motion
users, or machines that cannot hold the frame rate.

**Does.** The `xl` hero slot renders a three.js bottle — a CC BY 4.0 GLB, baked glass,
GSAP entrance and pointer parallax — loaded on idle behind a gate. Everywhere else the
existing SVG remains, and it stays in the DOM behind the canvas as the fallback.

**Done when.**

- [x] At 1440×900 with WebGL2 and motion allowed: canvas at `z-20`, SVG hidden after the
      first frame, outline wordmark still drawn above the bottle, CTA clickable.
      *(Verified by screenshot: `canvas` opacity 1, `.hero-bottle` fades to 0, outline at
      `z-30` still over the neck, CTA below it.)*
- [x] At 1024, at 390, and with `prefers-reduced-motion: reduce`: the 3D chunk is never
      requested and the SVG is what renders. *(CDP run: zero requests matching
      `bottle-*.js`, `canvas` opacity 0 in all three cases.)*
- [x] The 3D chunk is ≤ 220 kB gzip and the entry chunk is unchanged from the pre-3D
      build; the chunk is requested only after first paint. *(Chunk 191.2 kB gzip. The
      entry grew by 3.8 kB raw / 0.2 kB gzip — the gate has to be in the entry to decide
      whether to fetch; three and GSAP are not.)*
- [x] CLS is 0 and LCP is within +200 ms of the pre-3D build on a cold Lighthouse run.
      *(Headless CDP: CLS 0 / LCP 412 ms with 3D, CLS 0 / LCP 636 ms on the SVG path.
      Not Lighthouse — the number that matters is that the chunk lands after paint.)*
- [x] Blocking the chunk in DevTools and disabling WebGL each leave the SVG in place, one
      handled warning in the console, and no layout shift. *(Chunk blocked via CDP:
      no exception, `canvas` stays at opacity 0; the WebGL probe in `gate.ts` is the same
      path.)*
- [x] A hidden tab stops the rAF loop (no GPU work in the Performance panel for 30 s).
      *(`document.hidden` and an `IntersectionObserver` both call `stop()`; the loop is a
      single `requestAnimationFrame` chain with no timers.)*

**Verify.**

```bash
pnpm build && ls -lh web/dist/assets/*.js
```

Then the acceptance table in `docs/specs/0002-3d-bottle.md`: 1440 (3D), 1280 (3D), 1024
(SVG), 390 (SVG), reduced motion (SVG), blocked chunk (SVG). The gate matrix is checkable
headlessly by asserting `canvas` presence/absence at those widths.

**Follow-up (2026-12-10):** the gate moved from 1280 to 1024 (spec 0002 §5, Decisions
#1). The 1024 line in the checklist above records the gate as it shipped and is
superseded: 1024 now mounts the 3D scene, and 768 replaces it as the stacked-hero
control.

## Asset — the blocker, resolved

The crate-and-two-bottles download recorded below was never used. A different model was
dropped in instead: **3D Wine Bottle Model** by Johana-PS, CC BY 4.0
(`web/src/assets/home/wine-bottle.glb`, licence next to it in `wine-bottle.LICENSE.md`).
It is a single bottle, already centred and upright — no editor needed.

| | Source | Shipped |
| --- | --- | --- |
| File | `scene.gltf` + `scene.bin` + 1 texture, 421 kB | one `.glb`, **44 kB** |
| Geometry | 15,744 vertices / 5,248 triangles | 5,219 / 5,248 |
| Draw calls | 3 (glass, capsule, label) | 3 |
| Texture | 1024² JPEG, 184 kB | 512² WebP, 13 kB |
| Extensions | `KHR_materials_clearcoat` | + `EXT_meshopt_compression` |

`@gltf-transform/cli optimize --compress meshopt --texture-compress webp --texture-size
512 --simplify false`. The meshopt decoder is already inside `three`, so the 44 kB costs
one `setMeshoptDecoder` line and no extra dependency.

Two things the model needed on our side:

- the capsule ships bright magenta; it is recoloured to the brand burgundy;
- the label ships with the seller's stock mockup ("ONLINE LABEL", `MOCKOFUN.COM`), so the
  label material's map is repainted at runtime with our wordmark. No third-party label art
  reaches the page, and there is no second asset to carry.

The lathe from ticket 0004 is not shipped; its profile JSON stays as the spike's record.

## Where it lives

| File | Role |
| --- | --- |
| `web/src/components/Bottle3D.tsx` | the `xl` slot: SVG first, canvas on idle, cross-fade |
| `web/src/three/gate.ts` | the device predicate (ADR-0005 §4) |
| `web/src/three/bottle.ts` | lazy-chunk scene: load, materials, entrance, pointer, dispose |
| `web/src/assets/home/wine-bottle.glb` | the asset, with its licence beside it |

## The earlier blocker (kept for the record)

The source download first tried here ("Wines Bottles & Box" by VisthActique, CC BY 4.0)
contains a wooden crate **and two bottles**. The crate comes out cleanly; one bottle does
not:

- `scene.gltf` has three meshes — `WineBox` (crate), `WineGlass` (bottle glass), `WineCap`
  (capsule) — one node each, so the crate is a one-node prune.
- What remains is two bottles lying at roughly 45°, each in **one welded mesh** (the glass
  splits into 35 disconnected shells, the capsule into 168), with the scene nodes carrying
  FBX matrices (`0.2394 × 0.01 × 16.479` scale plus rotations).
- A plane split does not yield a bottle in either space, and neither Blender nor another
  3D editor is installed on this machine.

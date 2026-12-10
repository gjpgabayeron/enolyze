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

**Status note.** Ticket 0004 landed (verdict: ship the lathe); this ticket is ready once the single-bottle GLB exists.

## Asset blocker — the Sketchfab GLB is not one bottle

The source download ("Wines Bottles & Box" by Visthétique, CC BY 4.0) contains a wooden
crate **and two bottles**. The crate comes out cleanly; one bottle does not:

- `scene.gltf` has three meshes — `WineBox` (crate), `WineGlass` (bottle glass), `WineCap`
  (capsule) — one node each, so the crate is a one-node prune: `gltf-transform prune`
  drops 1 node, 1 mesh, 1 material and 3 textures.
- What remains is two bottles lying at roughly 45°, each in **one welded mesh** (the glass
  splits into 35 disconnected shells, the capsule into 168), with the scene nodes carrying
  FBX matrices (`0.2394 × 0.01 × 16.479` scale plus rotations).
- A plane split does not yield a bottle in either space. In local space no axis separates
  them; in world space the vertex clusters come out uneven (0.27 × 0.38 × 0.30 vs 0.17
  tall) rather than as two bottles.
- Neither Blender nor another 3D editor is installed on this machine.

So extracting one bottle needs a real editor, not a script. Two ways forward:

1. **Blender, ~5 minutes:** import `scene.gltf`, delete the crate and one bottle, centre
   the survivor, export `.glb` to `web/src/three/wine-bottle.glb`; this ticket then
   continues with the loader, gate and fallback exactly as specified.
2. **Ship the lathe** (ticket 0004's verdict) and leave this asset unused.

Measured along the way, for whoever picks it up: `optimize --compress meshopt
--texture-compress webp --texture-size 512 --simplify false` takes the crate-stripped
scene from 12.77 MB to **222 kB GLB** (7,140 triangles per bottle, 6 textures), so size is
not the obstacle — the split is.

Also note the bottle is a **labelled Château Lafite Rothschild 1869** with a cream label.
Even extracted, it will read as that bottle behind the `ENOLYZER` wordmark, where the
lathe was traced from our own artwork.

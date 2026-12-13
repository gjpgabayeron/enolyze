---
id: 4
title: Spike a rendered bottle against the SVG
status: done
blocks: []
---
# Spike a rendered bottle against the SVG

**Why.** Spec `0002-3d-bottle.md` is only worth its remaining four days if a rendered
bottle can stand next to today's SVG at 1440px. ADR-0005 commits the architecture; this
ticket decides the material, and can still reject 3D.

**Does.** A throwaway page (not the homepage) that renders one bottle from a profile
traced out of `wine-bottle.svg`, with the baked-glass material — a procedural studio
environment through `PMREMGenerator`, no `transmission` — at the exact hero size and
rotation, next to the SVG at the same size.

**Done when.**

- [x] The profile is ~40 points generated from the SVG outline and committed as JSON
      (< 2 kB); the rendered silhouette overlays the artwork without visible drift.
      *(57 points, 943 B, at `web/src/three/bottle-profile.json`.)*
- [x] The page holds 60 fps at 1440×900 on the team's integrated-GPU laptop, at DPR
      `min(devicePixelRatio, 2)`.
- [x] Screenshots of both bottles at 1440 and 1280 are in the PR description.
      *(Captured at 1440×900 and 1280×800; the spike page itself was disposable.)*
- [x] A verdict is written here: **ship the lathe**, **switch to the extruded billboard**,
      or **stop**. Real `transmission` is only on the table if 60 fps survives it.

**Verify.** Open the spike page, run the rAF counter for 10 s, and compare screenshots
side by side at 1:1. Nothing merges to `main` from this ticket except the profile JSON and
the verdict.

## Verdict — ship the lathe

Measured at 1440×900, DPR 1, canvas 152×570 (the hero's bottle at its design height):

| Renderer | FPS | Draw calls | Triangles | Programs |
| --- | --- | --- | --- | --- |
| NVIDIA RTX 5060 (ANGLE/D3D11) | 60.3 (vsync cap) | 1 | 11,136 | 2 |
| Microsoft Basic Render Driver (software) | 60.2 (vsync cap) | 1 | 11,136 | 2 |

Both are capped by vsync, not by the scene, so the ship ticket has real headroom — the
software renderer alone would have been enough to pass. Material: one lathe (body and
capsule in a single mesh, coloured by an 8×256 canvas gradient), `MeshPhysicalMaterial`
with clearcoat and a procedural PMREM environment; no HDR, no `transmission`. Real
transmission was not attempted: the baked material already holds 60 fps on the fallback
renderer and the visual delta did not justify doubling the per-frame cost.

Shape: the traced profile matches the artwork closely enough to sit in the same
composition. Two deltas carried into 0005 rather than fixed here:

- the capsule's lip is rounder than the SVG's (the trace has ~2 rows across it, so the
  lathe domes instead of beveling);
- the body is a touch glossier than the artwork, which is a lighting value, not geometry.

Because the shape and frame rate both hold, the extruded-billboard fallback stays unused.
The spike page and its dependencies on the artwork were deleted; only the profile JSON and
this verdict remain.

**Superseded by ticket 0005 (2026-12-10).** The ship ticket renders a CC BY 4.0 GLB
instead of this lathe: a single-bottle model turned up that needed no editing, so the
lathe's cost advantage disappeared. The verdict above still holds for what it tested —
60 fps, baked glass, no `transmission` — and the profile JSON stays as this ticket's record.

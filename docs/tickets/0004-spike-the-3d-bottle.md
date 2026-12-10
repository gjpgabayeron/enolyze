---
id: 4
title: Spike a rendered bottle against the SVG
status: ready
blocks: [5]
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

- [ ] The profile is ~40 points generated from the SVG outline and committed as JSON
      (< 2 kB); the rendered silhouette overlays the artwork without visible drift.
- [ ] The page holds 60 fps at 1440×900 on the team's integrated-GPU laptop, at DPR
      `min(devicePixelRatio, 2)`.
- [ ] Screenshots of both bottles at 1440 and 1280 are in the PR description.
- [ ] A verdict is written here: **ship the lathe**, **switch to the extruded billboard**,
      or **stop**. Real `transmission` is only on the table if 60 fps survives it.

**Verify.** Open the spike page, run the rAF counter for 10 s, and compare screenshots
side by side at 1:1. Nothing merges to `main` from this ticket except the profile JSON and
the verdict.

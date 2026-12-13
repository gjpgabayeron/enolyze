# The 3D bottle is an enhancement; the SVG stays the site's bottle

The homepage renders the bottle with three.js above 1280px, only when WebGL2, motion
preferences and core count allow it, and with a baked-glass material rather than real
transmission. Below that — and whenever any gate fails — the existing SVG renders, and it
stays in the DOM behind the canvas for the lifetime of the page.

**Status:** accepted (2026-12-10)

## Why

Adding a renderer, an animation library and a ~200 kB chunk to a page whose only job is a
poster is the kind of decision that needs a reason written down, because the naive
alternatives are both wrong. Rendering 3D everywhere would put a WebGL context on phones
that already have a tight, hand-composed artboard, spend GPU on reduced-motion users who
asked for stillness, and risk the LCP of a page that currently paints in one request.
Never rendering 3D leaves the hero flat and abandons the brief.

The split resolves a real trade-off: fidelity on the screens that can afford it, and an
identical page everywhere else. Keeping the SVG permanently in the DOM — not just as a
build-time fallback — is what makes the decision cheap to reverse: a lost context, a
blocked chunk or a driver bug degrades to today's hero instead of a blank rectangle.

Three consequences of the same trade-off are folded in:

- **Baked glass first.** `MeshPhysicalMaterial.transmission` costs an extra render pass
  every frame; a procedural studio environment through `PMREMGenerator` with low roughness
  and a high IOR is free at runtime. Real transmission is allowed only if the spike holds
  60 fps at 1440×900 on an integrated GPU.
- **Plain three, not `@react-three/fiber`.** One scene, one mesh, no reconciler. The repo
  has no component or state library for the same reason.
- **The gate is code, not taste.** 1280px, `prefers-reduced-motion: no-preference`,
  WebGL2, ≥4 cores, no `saveData`. Each condition is one line in one module.

`three` (MIT) and `gsap` (free since 2025) are the two runtime dependencies this admits;
licence text is confirmed at install and recorded in the shipping PR.

## Consequences

- `web/` gains two runtime dependencies and a lazy chunk capped at 220 kB gzip. The entry
  chunk must not grow — CI builds are the check.
- No layout path depends on WebGL: the SVG box is sized first and the canvas is absolutely
  positioned inside it, so CLS stays 0 and a failed import changes nothing visually.
- The 3D never appears in the simulator, and the contract is untouched (`api/` not edited,
  no schema regeneration).
- Reduced-motion users never download the 3D chunk; hidden tabs stop rendering.
- Changing the breakpoint is a one-line edit in the gate, which is why the decision is
  cheap to revisit even though 3D rendering itself is not.
- If the spike rejects the lathe, the fallback is the extruded billboard of the existing
  artwork — same gate, same ADR, no new decision. If the spike rejects 3D outright, this
  ADR is superseded rather than edited.

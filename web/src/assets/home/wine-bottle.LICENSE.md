# wine-bottle.glb

One bottle, exported from the Sketchfab download below and optimised with
`@gltf-transform/cli` (`optimize --compress meshopt --texture-compress webp
--texture-size 512 --simplify false`). Spec 0002 §7 requires the licence to sit next
to the file; the visible credit on the homepage is the other half of CC BY 4.0.

- **Title:** 3D Wine Bottle Model
- **Author:** Johana-PS — <https://sketchfab.com/Johana-PS>
- **Source:** <https://sketchfab.com/3d-models/3d-wine-bottle-model-399587f06b894b00bea59ee03841dbb6>
- **Licence:** CC BY 4.0 — <https://creativecommons.org/licenses/by/4.0/>
- **Changes:** geometry welded and quantised, label texture resized to 512px and
  re-encoded as WebP, `EXT_meshopt_compression` applied. No geometry or UV edits.

At runtime the bottle is decoration (ADR-0005): the SVG in
`web/src/assets/home/wine-bottle.svg` is the permanent fallback.

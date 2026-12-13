---
id: 7
title: Unfold the bottle label into the simulator index
status: done
blocks: []
---
# Unfold the bottle label into the simulator index

**Why.** The pinned process ends by promising an estimate and its error, but the bottle
never shows what it is made of. The landing claims the template is a real wine row
without ever displaying one. Spec `docs/specs/0003-label-plate.md`.

**Does.**

- Adds `LabelPlate`, a paper figure that reads the red template and its feature ranges
  from `GET /api/baselines` and renders one accordion group per category, each row a
  value plus a miniature copy of the simulator's slider bands.
- Unrolls that figure from its top edge across the last quarter of the pinned scroll, a
  2px burgundy fold line riding the cut, while the bottle recedes by the same amount.
  The sheet carries the bottle label's own burgundy ENOLYZER wordmark.
- Loads the baselines once through a memoised hook, so the landing makes the same single
  request the contract already allows.
- Places the finished plate under the bottle at 1360px and wider, and after the steps in
  the mobile reading column.
- Calms the 3D bottle's sway and pointer response in step with the unroll, through a
  module-level focus signal; the gate, the hero handoff and the SVG fallback are
  untouched.

**Not in scope.** Any score, delta, contribution or warning on the landing; the white
template; a control that edits a value; a new endpoint; a new dependency; touching the
hero or the 3D gate.

**Done when.**

- [x] At 1440×900 the last quarter of the pin unrolls the plate under the bottle, the
      bottle's sway calms with it, and annotation card 04 is hidden. *(Checked at three
      scroll positions plus the end state: the fold cut the first row, then the body row,
      then the sheet stood 490×454 with the wordmark intact.)*
- [x] At 1360×768 the same beat holds at 440px wide without the plate touching the
      headline. *(Checked by screenshot; 10px clear.)*
- [x] At 1024×768 and 1280×800 the last beat still shows annotation card 04 and no plate
      appears. *(Checked in v1 with the same `wide` gate and overlay breakpoint.)*
- [x] Every row's label, unit, decimals, value and bands come from `/api/baselines`.
      *(Checked by reading the rendered DOM with the API returning the committed
      `artifacts/baselines.json`.)*
- [x] Groups open on hover and on keyboard focus, toggle on click, and the plate is not
      in the tab order while hidden. *(Checked with Tab, `inert`, and the accessibility
      tree.)*
- [x] At 390×844 the plate follows the four steps and starts with the first group open.
      *(Checked by screenshot; no scrub class, no clip.)*
- [x] Under `prefers-reduced-motion: reduce` the sheet is present at full height with no
      fold line. *(Checked by emulation at 1440×900.)*
- [x] With the API stopped, the section renders as it does today and no plate appears.
      *(Exercised at 1440×900 against a dev server pointed at a dead API base: no plate,
      card 04 present at the last beat.)*
- [x] `pnpm typecheck && pnpm lint:web && pnpm build`, `uv run pytest` and
      `pnpm docs:check` pass.

**Verify.**

```bash
pnpm dev
```

Then the viewport passes above, plus `pnpm typecheck && pnpm lint:web && pnpm build`.

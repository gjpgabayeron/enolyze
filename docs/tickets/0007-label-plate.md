---
id: 7
title: Unfold the bottle label into the simulator index
status: ready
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
- Loads the baselines once through a memoised hook, so the landing makes the same single
  request the contract already allows.
- Places the plate under the bottle in the pinned frame at the last step, and after the
  steps in the mobile reading column.
- Calms the 3D bottle's sway and pointer response while the plate is open, through a
  module-level focus signal; the gate, the hero handoff and the SVG fallback are
  untouched.

**Not in scope.** Any score, delta, contribution or warning on the landing; the white
template; a control that edits a value; a new endpoint; a new dependency; touching the
hero or the 3D gate.

**Done when.**

- [ ] At 1440×900 the fourth beat shows the plate under the bottle, the bottle's sway is
      calm, and annotation card 04 is hidden. *(Checked by screenshot at the pinned end
      state.)*
- [ ] At 1024×768 and 1280×800 the fourth beat still shows annotation card 04 and no
      plate appears. *(Checked by screenshot; the narrower frame has no room for both the
      headline and the sheet.)*
- [ ] Every row's label, unit, decimals, value and bands come from `/api/baselines`.
      *(Checked by reading the rendered DOM with the API returning the committed
      `artifacts/baselines.json`.)*
- [ ] Groups open on hover and on keyboard focus, toggle on click, and the plate is not
      in the tab order while hidden. *(Checked with Tab and the accessibility tree.)*
- [ ] At 390×844 the plate follows the four steps and starts with the first group open.
- [ ] With the API stopped, the section renders as it does today and no plate appears.
- [ ] `pnpm typecheck && pnpm lint:web && pnpm build`, `uv run pytest` and
      `pnpm docs:check` pass.

**Verify.**

```bash
pnpm dev
```

Then the two viewport passes above, plus `pnpm typecheck && pnpm lint:web && pnpm build`.

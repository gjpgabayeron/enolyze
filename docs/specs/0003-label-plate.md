# The label explains itself

| Field | Value |
| --- | --- |
| Status | ready |
| Contract impact | none |
| Touches | web |
| ADR | none |
| Tickets | 0007 |

## Problem

The pinned process section ends on "Read the estimate and its error", but the bottle
beside it never becomes evidence. It is an object the copy points at, not a thing the
reader can inspect. The landing also states that the template is a real wine row without
ever showing one, so the leap from a bottle on a shelf to eleven lab measurements is
left to the simulator.

## Scope

- **In:** at the last process step, on a frame at least 1360px wide, a paper label plate rises
  under the bottle and unfolds the red template's real values by feature group, each with the
  same p05–p95 / observed / outside bands the simulator paints. The 3D bottle squares up to
  the camera while the plate is open. On touch and narrow screens the same plate appears as a
  static figure after the four steps. Values, labels, units, decimals and ranges come from
  `GET /api/baselines`; nothing is typed into the component.
- **Out:** a score, a delta, a band or any contribution on the landing; a second
  simulator or any control that changes a value; the white template (the plate is the red
  row); 3D beyond calming the existing sway and pointer response; new endpoints,
  schemas, warning codes or dependencies; changing the hero, the gate or the SVG
  fallback.

## Interface

None. The plate reads `GET /api/baselines` exactly as the simulator does, so
`api/schemas.py`, `openapi.json`, `schemas/` and `web/src/api/schema.d.ts` do not move
and the contract-drift check stays green.

## Verification

```bash
pnpm typecheck && pnpm lint:web && pnpm build
uv run pytest
pnpm docs:check
```

Then, with `pnpm dev` running, at 1440×900: steps 01–03 are unchanged; at step 04 the
plate rises under the bottle, the bottle's sway calms, and the fourth annotation card is
hidden. Hover and keyboard focus open each group, the bands draw, and the needle sits
inside the green segment for a typical value. At 1360×768 the same beat holds without the
plate touching the headline. At 1024×768 and 1280×800 the last beat keeps annotation card
04 and no plate appears. At 390×844 the plate appears after the steps with every group
collapsed except the first. With the API stopped, the section behaves exactly as before and
no plate appears.

## Risks

- **Metadata drift.** The plate could hardcode a feature list and quietly disagree with
  the contract after a baseline change. Mitigation: derive groups and rows by walking
  `features` in order, and format with the API's own `decimals`.
- **A false score.** A label that looks like a result invites reading it as one.
  Mitigation: no score, band or delta on the plate; the footer says the bands are
  dataset ranges, not this wine's interval.
- **Occam's razor on mobile.** A fourth block after four steps can feel like an
  appendix. Mitigation: one group open by default and the plate sized to the reading
  column, not the bottle's.

## What changed

<!-- One or two sentences. Link the milestone from docs/project-spec.md §9. -->

## Contract impact

- [ ] No change to `api/schemas.py` (no `schema_version` bump needed)
- [ ] Contract changed → `schema_version` bumped, `scripts/export_contract.py` run, `pnpm gen:api` run

## Checklist

- [ ] `uv run pytest` passes
- [ ] `uv run ruff check .` passes
- [ ] `pnpm typecheck` and `pnpm build` pass (in `web/`)
- [ ] `main` still runs with `MOCK_MODE=1`
- [ ] No secrets, datasets, or personal data committed

## Review notes

<!-- Anything a reviewer should know: trade-offs, follow-ups, parts left stubbed. -->

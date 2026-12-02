## Implements

- Spec: `docs/specs/NNNN-slug.md`
- Ticket: `docs/tickets/NNNN-slug.md`
- ADR: `docs/adr/NNNN-slug.md` — or `none`, with the reason

## Contract impact

- [ ] None (`api/schemas.py` untouched)
- [ ] `schema_version` bumped, `scripts/export_contract.py` run, `pnpm gen:api` run,
      `openapi.json` + `schemas/` + `web/src/api/schema.d.ts` committed together

## Checklist

- [ ] The diff implements the ticket above — not "is related to" it
- [ ] `api/` changes have a test that failed before and passes now
- [ ] `uv run pytest` and `uv run ruff check .` pass
- [ ] `pnpm typecheck` and `pnpm build` pass
- [ ] `main` still runs with `MOCK_MODE=1`
- [ ] `pnpm docs:check` passes (ADR index + ticket graph)
- [ ] `docs/ai-use-log.md` has an entry for the session
- [ ] No secrets, datasets, or personal data committed

## Notes for the reviewer

<!-- Trade-offs, follow-ups, anything deliberately left stubbed. This is where the
     "why" goes — commit messages are one line by rule. -->

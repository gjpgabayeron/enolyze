# AGENTS.md

The operating manual for this repository. It applies to humans and to every agent
(Claude, Codex, opencode, Copilot) equally. If something here contradicts
`docs/project-spec.md`, the spec wins and this file is wrong.

Read in this order:

1. `docs/project-spec.md` — the frozen contract. Sources of truth, endpoints, error codes.
2. `GLOSSARY.md` — the vocabulary. "Baseline" means three different things unless you use
   these words.
3. This file — how work moves from idea to merged commit.

## Permissions

Agents work locally. The remote is the user's.

- **Never `git push`** — not `main`, not a branch, not a tag — unless the user explicitly
  asks for a push in the current session. "Commit the change" is not permission to push.
- **Never rewrite shared history**: no `--force`, `--force-with-lease`, `filter-branch`,
  or rebasing pushed commits, unless a separate instruction names that exact operation.
- **Never mutate the remote through `gh`**: creating or editing repositories, releases,
  secrets, branch protection, issues, or pull requests. Read-only (`gh run list`,
  `gh pr view`) is fine.
- If a task seems to need a push, finish the work, show the exact command, and ask.

Creating a commit is fine. Amending your own unpushed commit is fine. Anything that
changes what other people can see needs a yes first.

## 1. The pipeline

Every change that is not a typo goes through the same five beats:

| #   | Beat                   | Artifact                    | Written by                |
| --- | ---------------------- | --------------------------- | ------------------------- |
| 1   | Sharpen the idea       | conversation, `/grill-me`   | whoever has the idea      |
| 2   | Decide the shape       | `docs/specs/NNNN-slug.md`   | the owner of the area     |
| 3   | Record the hard choice | `docs/adr/NNNN-slug.md`     | whoever owns the decision |
| 4   | Slice it               | `docs/tickets/NNNN-slug.md` | the implementer           |
| 5   | Build and verify       | code + tests + PR           | the implementer           |

**The order is the point.** A spec that arrives with the code is a description, not a
decision. An ADR written after the fact rationalises whatever got built.

The last act of every session is an entry in `docs/ai-use-log.md`. The course requires
an AI Use Statement with the prompts used; that file is the evidence, and reconstructing
it later does not work.

## 2. Artifacts

### Spec — `docs/specs/NNNN-slug.md`

One page. Copy `_template.md`. The header block is not optional:

```
Status: draft | ready | shipped
Contract impact: none | schema 1.x bump
Touches: api | web | ml | docs
ADR: none | ADR-NNNN
Tickets: NNNN, NNNN
```

`Out:` (non-goals) must be non-empty. A spec with no non-goals has not decided anything.
`Contract impact: schema bump` means `docs/project-spec.md` §5 changes and the commit
must carry `contract` in its scope.

### ADR — `docs/adr/NNNN-slug.md`

Only for a decision that is **hard to reverse**, **surprising without context**, and
**the result of a real trade-off**. All three. Not "we picked a library".

- Max three per milestone. A fourth means the milestone is too big.
- Numbering is merge order: the ADR is the **first commit of the PR that implements it**.
  Never predict or hardcode a SHA.
- `**Status:** accepted (YYYY-MM-DD)`, or `proposed`, or `superseded by ADR-NNNN`.
- Never edit an accepted ADR to say something different. Supersede it.
- `pnpm docs:index` after adding or changing one; CI fails on a stale index.

### Ticket — `docs/tickets/NNNN-slug.md`

A tracer bullet: one vertical slice that can land on its own and be verified by a human.
Front matter `id`, `status`, `blocks` is machine-checked (`pnpm docs:check`).

If a ticket cannot be finished in a sitting, split it. If it has no "done when" that a
command or a click can prove, it is not a ticket, it is a wish.

### AI use log — `docs/ai-use-log.md`

One entry per session: date, agent/model, task, the prompt that mattered, and what a
human actually verified. Written by the human, at the end, in the same session.

## 3. Non-negotiable rules

These are the ones that cost a day when they are broken.

- **`api/schemas.py` is the only source of shape.** After any change:
  `uv run python scripts/export_contract.py && pnpm gen:api`, and commit
  `openapi.json`, `schemas/`, and `web/src/api/schema.d.ts` together. CI diffs them.
- **`api/` never imports `ml/`.** The model ships as `artifacts/`; the runtime reads
  files. An estimator import in the API is a bug, not a shortcut.
- **Commit messages are one line:** `type(scope): subject`. No body, no footer.
  Scopes: `api web ml contract tests docs adr ci deps repo`. Enforced by commitlint.
- **Mock mode must always work.** `MOCK_MODE=1` is the frontend's dev target and the
  contract fixture; breaking it blocks two people, not one.
- **No causal language and no fake precision** in UI copy. The forbidden words are in
  spec §8.4; `SCORE_DECIMALS` in `web/src/lib/format.ts` is the only place precision is
  decided.
- **Warnings never block.** `warn` and `info` are advisory; only the §5.6 error codes are
  failures.

## 4. Commands

```bash
pnpm install                 # root only, never inside web/
pnpm dev                     # API :8000 + SPA :5173
uv run pytest                # contract + attribution + warning tests
pnpm typecheck && pnpm build # SPA
pnpm docs:index              # regenerate docs/adr/INDEX.md
pnpm docs:check              # ADR index + ticket graph (CI runs this)
uv run python scripts/export_contract.py --check   # contract drift
```

## 5. Matt Pocock's skills

Installed globally (`~/.agents/skills`) and **user-invoked**: they are marked
`disable-model-invocation`, so an agent must never claim to have run one. Use:

| Situation                                  | Type                          |
| ------------------------------------------ | ----------------------------- |
| Idea needs sharpening before a spec exists | `/grill-me`                   |
| Conversation already contains the decision | `/to-spec` then `/to-tickets` |
| Big, foggy chunk too large for one session | `/wayfinder`                  |
| Spec and tickets exist, now build          | `/implement-spec`             |
| Handing off mid-flight                     | `/handoff`                    |
| Session over, improve next time            | `/retro`                      |
| Unsure which one                           | `/ask-matt`                   |

**Do not run `/setup-matt-pocock-skills`.** This repo is already configured, by hand, and
that skill would rewrite `docs/adr/0001-0004`. The mapping it would have produced:

| Its concept   | Here                                                                |
| ------------- | ------------------------------------------------------------------- |
| Issue tracker | `docs/tickets/*.md` in git, so tickets survive a zip submission     |
| Triage labels | the `status:` field (`ready`, `blocked`, `in-progress`, `done`)     |
| Domain docs   | `GLOSSARY.md` at the root, `docs/adr/`                              |
| Specs         | `docs/specs/` (per milestone; the project spec is the constitution) |

`/to-spec` publishes to a tracker it does not have here. Use it for the _writing_, then
save the result as `docs/specs/NNNN-slug.md` yourself.

## 6. Tests

- **`api/` and `tests/`: test first.** Write the failing contract test (status code,
  error code, rounding), then the code. The suite is the spec's executable form.
- **`web/`: tests optional.** Typechecking and the contract types carry most of the
  weight; do not spend the deadline writing React tests for a slider.
- Every warning code needs a test that fires it and a test that does not (spec §5.5).

## 7. Definition of done

- [ ] The ticket's "done when" is true, verified by running something.
- [ ] `uv run pytest`, `uv run ruff check .`, `pnpm typecheck`, `pnpm build` pass.
- [ ] Contract files regenerated if `api/schemas.py` changed.
- [ ] Spec/ADR/tickets updated if the change invalidates them.
- [ ] Commit is one line, `type(scope): subject`.
- [ ] `docs/ai-use-log.md` has an entry for the session.

## 8. Gotchas earned the hard way

- TypeScript is pinned to `~5.9`. `openapi-typescript` uses the compiler API, which the
  native TS 7 port does not expose.
- Prettier intentionally ignores `openapi.json`, `schemas/`, `web/src/api/schema.d.ts`,
  and `docs/`. Formatting generated files breaks the contract-drift check.
- `pnpm install` runs at the root. `web/pnpm-lock.yaml` does not exist; the workspace has
  one lockfile.
- Python is 3.12 via `.python-version`, downloaded by `uv`. The host has 3.13; do not
  "fix" the pin.
- Docker is only needed for the production image. CI builds it; a local daemon is not
  required to develop.

## 9. When to stop

If a decision is not written in `docs/project-spec.md`, `GLOSSARY.md`, an ADR, or a spec,
it does not exist yet. Flag it and ask. Do not invent a contract key, a warning code, an
endpoint, or a number that the docs do not define.

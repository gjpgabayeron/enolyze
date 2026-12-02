# AI use log

The course requires an AI Use Statement in the technical report, including the prompts
used and confirmation that every member can explain the code
(`docs/project_requirements.md` §8). This file is the evidence for that statement.

One entry per working session, written **by the human, at the end of the session**, while
you still remember what the agent got wrong. Reconstructing this the night before
submission produces fiction.

## Fields

| Field | What belongs here |
| --- | --- |
| Date | `YYYY-MM-DD` |
| Agent / model | what you actually used, e.g. `opencode / deepseek-v4.1-flash` |
| Task | the spec or ticket id |
| Prompt | the one prompt that materially shaped the result — quote it, do not summarise it away |
| Human check | what a person read, ran, or re-derived. "Reviewed" is not a check |

## Log

### 2026-12-02 — repository scaffold and agentic workflow

- **Agent / model:** opencode / deepseek-v4.1-flash
- **Task:** scaffold of `api/`, `web/`, the contract tooling, the agent workflow
  (`AGENTS.md`, specs, tickets, ADRs), and a pre-development audit. No ticket existed
  yet; this session built the repository the tickets will live in.
- **Prompt:** "I was expecting pnpm workspace monorepo setup where seperation of
  concerns are setup: app/web app/api app/ai. What do you think?" — followed by
  "Proceed with recommended", then "Can you scan the whole codebase to ensure the
  scaffolding setup is done so that development can start."
- **Human check:** owner ran `pnpm dev` on 2026-12-02, opened `localhost:5173`, and moved
  the sliders: the expected score, the delta chip, and the contribution list update as
  intended. The owner confirmed it works. Everything else in this entry was verified by
  the agent (fresh clone: `uv sync`, 31 tests, contract drift, docs graph, `pnpm build`,
  both servers and the `/api` proxy); a passing suite is not a review, which is why this
  field exists.

<!-- Template — newest first.

### YYYY-MM-DD — short slug

- **Agent / model:** provider / model
- **Task:** ticket or spec id
- **Prompt:** "<the prompt that mattered, verbatim or near-verbatim>"
- **Human check:** what a person read, ran, or re-derived

-->

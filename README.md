# Enolyze

A wine-chemistry "what-if" score simulator. Pick a typical red or white, move one
parameter, and see how far the expected quality score moves — with an honest error
band, per-parameter contributions, and no causal claims anywhere in the UI.

> **Status: scaffold.** The contract, mock scorer, and SPA shell are in place.
> The fitted model does not exist yet, so the app runs on a deterministic
> surrogate. Everything below tells you how to run it and how to plug the real
> model in without touching the frontend.

## Stack

| Layer      | Choice                                     | Why                                                            |
| ---------- | ------------------------------------------ | -------------------------------------------------------------- |
| Backend    | FastAPI, Python 3.12, pydantic v2          | one process, three endpoints, artifacts loaded once at startup |
| Frontend   | React 19 + Vite + TypeScript + Tailwind v4 | small, no component library, no state library                  |
| Types      | generated from committed `openapi.json`    | hand-written response types always drift                       |
| Python env | `uv` with a pinned 3.12 interpreter        | identical locally and in the image, regardless of host Python  |
| Deploy     | one Railway service, one Dockerfile        | one URL, no CORS, no second failure mode at demo time          |

## Quickstart

Prerequisites: [`uv`](https://docs.astral.sh/uv/), Node 24+, pnpm 12+. Docker only for the
production image.

```bash
pnpm install          # one workspace install (root + web)
pnpm dev              # API on :8000 (mock) and SPA on :5173, side by side
```

Copy `.env.example` to `.env` if you need to change `MOCK_MODE`, `ARTIFACT_DIR`, or
`ALLOWED_ORIGINS`; the defaults work untouched. The same file feeds the API and Vite,
so there is no second env file to keep in sync.

Open <http://localhost:5173>. The API docs are at <http://localhost:8000/docs>.

Prefer separate terminals? `pnpm dev:api` and `pnpm dev:web`.

To run the production shape locally — one process serving the built SPA _and_ the API:

```bash
pnpm build
uv run uvicorn api.main:app --port 8000   # http://localhost:8000
```

## Commands

| Command                                            | Does                                                     |
| -------------------------------------------------- | -------------------------------------------------------- |
| `pnpm dev`                                         | API (:8000, mock) + SPA (:5173) together                 |
| `pnpm dev:api` / `pnpm dev:web`                    | one of them                                              |
| `uv run pytest`                                    | contract, attribution, and warning tests                 |
| `uv run ruff check .` / `uv run ruff format .`     | lint / format                                            |
| `uv run python scripts/export_contract.py`         | rewrite `openapi.json` + `schemas/*.schema.json`         |
| `uv run python scripts/export_contract.py --check` | fail if those files are stale (CI does this)             |
| `pnpm gen:api`                                     | regenerate `web/src/api/schema.d.ts` from `openapi.json` |
| `pnpm typecheck`                                   | `tsc --noEmit` in `web/`                                 |
| `pnpm build`                                       | typecheck + production bundle into `web/dist`            |
| `docker build -t enolyze .`                        | production image (SPA + API)                             |

## Layout

```text
package.json          pnpm workspace root: one install, one lockfile, dev scripts
pnpm-workspace.yaml   workspace members (web)
api/                  FastAPI: routes, contract schemas, mock scorer, warnings, attribution
web/                  @enolyze/web — React + Vite + TypeScript SPA
tests/                pytest: contract shapes, §10 acceptance cases, every warning code
scripts/              export_contract.py, later fetch_data.py
schemas/              committed JSON Schema per response — the contract test fixture
openapi.json          generated; the frontend's type source
docs/                 project-spec.md (source of truth), adr/, course requirements
artifacts/            model.joblib, model_meta.json, baselines.json — model-owned
ml/                   training pipeline — model-owned (empty for now)
data/                 raw UCI CSVs — model-owned (empty for now)
notebooks/            EDA notebook — model-owned (empty for now)
outputs/              generated EDA tables and figures (gitignored)
```

`api/` and `ml/` are separate on purpose: `ml/` trains and writes `artifacts/`, `api/`
only ever reads `artifacts/` and never imports a training module. That is the whole
separation of concerns; the directory names are just a reminder.

`GLOSSARY.md` at the root fixes the vocabulary (`template`, `baseline score`,
`reference model`, `variant`, `contribution`) so the three of us name the same
things the same way.

## Working in this repo

`AGENTS.md` is the operating manual — the same five beats for humans and agents:
sharpen → spec → ADR → ticket → build.

| Artifact                       | Where                                       |
| ------------------------------ | ------------------------------------------- |
| Contract (frozen)              | `docs/project-spec.md`                      |
| Milestone specs                | `docs/specs/`                               |
| Decisions                      | `docs/adr/` + generated `docs/adr/INDEX.md` |
| Work items                     | `docs/tickets/`                             |
| AI use evidence for the report | `docs/ai-use-log.md`                        |

`pnpm docs:check` validates the ADR index and the ticket graph; CI runs it on every
push.

## The contract is generated, never hand-written

`api/schemas.py` is the only source of truth for JSON shapes. After changing it:

```bash
uv run python scripts/export_contract.py     # openapi.json + schemas/
pnpm gen:api                                 # web/src/api/schema.d.ts
```

Commit all three outputs. CI fails if they disagree with the code, and the
frontend does not compile if the shape moves — which is the point.

## Mock mode vs. real artifacts

`MOCK_MODE=1` (the default locally) uses a deterministic linear surrogate:
smooth, artifact-free, and shaped exactly like a real response. It is what the
frontend is developed against and what the contract tests run on. It is **not** a
model; the UI shows a `mock model` badge whenever it is active.

`MOCK_MODE=0` loads the real artifacts. The model owner must produce, in `artifacts/`:

| File              | Contents                                                                                                                           |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `model.joblib`    | the fitted pipeline (joblib)                                                                                                       |
| `model_meta.json` | exactly spec §5.1 — including `metrics` and `dataset`                                                                              |
| `baselines.json`  | `{ "ranges": { "red": { "<key>": {min,p05,p95,max} }, "white": … }, "baselines": { "red": {id,name,source,values}, "white": … } }` |

Startup fails loudly if any of them is missing — the app will not serve numbers it
cannot attribute.

## Deployment (Railway)

One service, built from the `Dockerfile`, deployed on push to `main`.

1. New project → Deploy from GitHub repo → `enolyze`.
2. Railway picks up `railway.json`: Dockerfile builder, healthcheck `/api/health`.
3. Environment variables:
   - `MOCK_MODE` — `1` until the model lands, then `0`.
   - `ARTIFACT_DIR` — `artifacts`.
   - `ALLOWED_ORIGINS` — leave empty in production; the SPA is same-origin.
   - `PORT` is injected by Railway; the container already reads it.
4. Generate a public domain and use **that** as the submission link.

The build needs no secrets and no database. `MOCK_MODE=0` with missing artifacts
fails the healthcheck, which is deliberate: a half-deployed model is worse than a
red deploy.

## Tests and CI

`.github/workflows/ci.yml` runs on every PR:

- backend: `ruff format --check`, `ruff check`, `pytest`, contract-drift check
- frontend: frozen `pnpm install`, type regeneration diff, `tsc`, `vite build`

Branch protection on `main` is a team convention — open a PR for every milestone in
spec §9 so `main` always runs.

## Commits and formatting

Commit messages are one line, always:

```
type(scope): subject
```

Scopes are frozen to `api`, `web`, `ml`, `contract`, `tests`, `docs`, `ci`, `deps`,
`repo`; types are the conventional set (`feat`, `fix`, `refactor`, `docs`, `test`,
`ci`, `chore`, `perf`, `build`). No body and no footer — `commitlint` rejects both, so
`git log --oneline` stays a scannable index. The _why_ belongs in the PR description or
an ADR.

Enforced twice: `.husky/commit-msg` on every local commit, and a CI job that lints every
commit on a pull request.

Formatting is enforced twice as well:

- **On save** — `.vscode/settings.json` maps TypeScript/JSON/Markdown to Prettier and
  Python to Ruff, with `editor.formatOnSave`. Open the repo in VS Code and accept the
  recommended extensions.
- **On commit** — `lint-staged` runs Prettier and `ruff format` over what you staged, so
  a teammate without format-on-save still lands clean commits.

`pnpm format` rewrites the whole repo; `pnpm format:check` is what CI would fail on.

## Decisions

- `docs/adr/0001-single-service-deployment.md`
- `docs/adr/0002-generated-types-from-openapi.md`
- `docs/adr/0003-about-the-model-lives-in-baselines.md`

## Open question

Score precision: spec §6.3/§10.9 say "never present beyond 0.1", §8.2 says two
decimals. The UI currently renders one decimal (`web/src/lib/format.ts`,
`SCORE_DECIMALS`). Flip it in one place if the team decides otherwise.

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

### 2026-12-15 — correct the public hostname

- **Agent / model:** opencode / deepseek-v4.1-flash
- **Task:** owner correction: the public hostname is `enolyzer.gjpgabayeron.dev`,
  not `anolyze.gjpgabayeron.dev`. Added the new Railway custom domain
  (`rk0hjfs9.up.railway.app`), updated README, spec 0001, tickets 0001/0002, the
  canonical/OG/JSON-LD URLs in `web/index.html`, `robots.txt`, and `sitemap.xml`.
  The old host is retired once the new one verifies.
- **Prompt:** "We have an issue wherein the subdomain set to this project is
  wrong. It should be enolyzer not anolyze."
- **Human check:** owner adds the Cloudflare CNAME (`enolyzer` →
  `rk0hjfs9.up.railway.app`, DNS only until verified) and TXT
  (`_railway-verify.enolyzer` →
  `railway-verify=c68b61c390d634c3010a737b153fe0cd67e597336686e79cce40af373490014f`).
  Agent verifies health, `/`, OG image, canonical, certificate, then removes the
  old Railway domain.

### 2026-12-13 — marketing assets and SEO metadata

- **Agent / model:** opencode / deepseek-v4.1-flash
- **Task:** ticket 0009. Exported the Figma **Assets** section
  (`hmTCK3xzMoj0cZNcMCmymi`, node `1846:330`): OG banner 1200×630, GitHub
  README banner 1600×400, GitHub social preview 1280×640, and the light/dark
  app icons. Added the OG/Twitter/canonical/JSON-LD tags, a web app manifest,
  the 32/180/192/512 icon set, `robots.txt`, and `sitemap.xml`.
- **Prompt:** "Assets are made, use
  https://www.figma.com/design/hmTCK3xzMoj0cZNcMCmymi/Untitled?node-id=1846-330&t=..."
- **Human check:** open the exported files and confirm the wordmark and
  spelling; after deploy, open the live URL and run the social preview
  debugger. Agent checks: `pnpm build` passes; `prettier --check .` and
  `pnpm docs:check` pass; `web/dist` contains `og-image.jpg`,
  `manifest.webmanifest`, `robots.txt`, `sitemap.xml`, and the icon set.

### 2026-12-13 — deploy the real model to Railway

- **Agent / model:** opencode / deepseek-v4.1-flash
- **Task:** tickets 0001, 0002, 0008; spec 0001. Created the Railway project,
  connected `gjpgabayeron/enolyze` on `main`, set `MOCK_MODE=0`, added the custom
  domain `anolyze.gjpgabayeron.dev`, and recorded the deployment in the README,
  spec, and tickets. Added README status badges; the GitHub Actions badge is
  omitted because the repository is private and the badge endpoint returns 404
  to unauthenticated readers.
- **Prompt:** "Deploy the project in a subdomain: anolyze.gjpgabayeron.dev. I can
  setup the Cloudflare side of things for the DNS" — then "Let's also add status
  badges on the README file if possible."
- **Human check:** owner added the Cloudflare CNAME
  (`anolyze` → `pprzooja.up.railway.app`) and TXT
  (`_railway-verify.anolyze` → the Railway token). Agent checks:
  `https://anolyze.gjpgabayeron.dev/api/health` returns `mock:false` at
  `2026-12-10T08:06:29Z`; `/` returns 200; `/api/baselines` reports RMSE
  `0.66455`, MAE `0.51116`, R² `0.41507`, `n_test` 1064; `/api/simulate` returns
  `6.43` with band `5.34–7.52`; Railway reports the certificate valid and
  Cloudflare detected; `pnpm docs:check` and Prettier pass.

### 2026-12-13 — CI audit: one duplicate removed, two gaps closed

- **Agent / model:** opencode / deepseek-v4.1-flash
- **Task:** no ticket; owner-directed audit of `.github/workflows/ci.yml`. Removed the
  separate `tsc` step (already inside `pnpm build`), folded the two-script `docs` job
  into `backend`, added a `prettier --check` gate, ran pytest in both `MOCK_MODE=1` and
  `MOCK_MODE=0`, and made the image job smoke-test the container it builds. The follow-up
  opened draft PR #6 (`dev` -> `main`) and grandfathered the five pre-convention commits
  in `commitlint.config.mjs`.
- **Prompt:** "How about we remove any redundant CI that is technically not needed or
  update it to meet the latest codebase standard?"
- **Human check:** owner should read the workflow diff and confirm the removed `docs`
  job and added real-mode run are wanted. Agent checks: both modes `uv run pytest` 0
  failures; `ruff check` and `ruff format --check` pass; `prettier --check .` passes
  after ignoring `artifacts/` and `ml/`; contract, ADR index and ticket graph checks
  pass; `pnpm typecheck` and `pnpm build` pass. PR #6's backend, frontend and image jobs
  all passed; the image job built the container and returned `mock:false` from
  `/api/health`. Its `commits` job failed only on the five legacy messages now listed in
  the config, and `commitlint --from origin/main --to dev` passes with them ignored.

### 2026-12-13 — the score card becomes an instrument panel

- **Agent / model:** opencode / deepseek-v4.1-flash
- **Task:** no ticket; owner-directed compaction of `/simulator`: model metadata moves
  into a popover, score-card actions move to the top, warnings move behind an amber
  icon, the page becomes a non-scrolling shell, and the slider controls get one-step
  steppers plus a per-parameter reset.
- **Prompt:** "Let's further improve the simulator page by: - Turning the about the model
  into a popup when a user is hovering on cliked on an info icon. Place it on the
  'Expected Score' Card. - On the 'Expected Score' Card, let's remove 'Expected quality
  score (model estimate) — not a measurement.' and '↑ raises the estimate · ↓ lowers it'
  then compacting the Typical model error indicator. Move the export button on top of the
  Expected Score card as well as adding a new button for importing. ... - Remove the
  'settled' status. - Let's add an warning icon where when user clicks or hovers to it it
  displays Realism notes - The whole simulator page should not be vertical and
  horizontally scrollable, it acts as an app shell. - Let's remove the enoloyzer word mark
  on the footer part of the simulator page. These changes are mainly for the desktop
  screen and to compact and make use of the space effiently." Then: "let's make the
  warning icon pulse and yellow so that it catches the attension of the user once it pops
  out. Let's also make the 'What moved the estimate' items scrollable so that it doesn't
  extend the expected score card. When the - and + is clicked on slider, it only moves on
  1s. Add a reset button on the slider to reset that particular slider back to baseline."
- **Human check:** owner must judge whether the card now reads as a compact instrument,
  whether the three amber pulses draw attention without nagging, and whether a
  fixed-height contribution pane is the right trade. Agent checks: `pnpm --filter web
  typecheck`, `lint`, and `build` pass; at 1440×900 the document is exactly 1440×900 (no
  page scroll), header 57, footer 41, aside 802, panel 754; the footer renders no
  wordmark link; the warning icon exists only when warnings do, is `caution-ink` on
  `caution/15`, and runs `attention-pulse` three times; `−`/`+` on fixed acidity moved
  20.00 → 20.10 and the reset icon returned it to 6.90 before disappearing; at 1440×760
  an 11-row contribution list scrolls inside the card (297 client / 393 scroll) and the
  aside reports no overflow; at 390×844 the list caps at 224px; Import is present and
  disabled until the import format exists. `docs/project-spec.md` §8.2 and
  `docs/design-system.md` updated for the popovers, the top actions, the one-step
  steppers, the reset icon, and the pulse.

### 2026-12-13 — the simulator wears the site's chrome

- **Agent / model:** opencode / deepseek-v4.1-flash
- **Task:** no ticket; owner-directed audit of the landing and the simulator, then a
  consistency and UX pass on `/simulator`.
- **Prompt:** "I want you to gather context around the simulator page and the homepage for
  us to audit consistency and improvement. The targer is to make the simulator page
  consistent with how the homepage is styled for consistent branding as well as improved
  UX for the users." — the owner then chose the **branded instrument** direction,
  **Enolyzer everywhere**, the **inline results panel with a sticky jump bar** (instead of
  a bottom drawer), and **implement directly** rather than write a spec first.
- **Human check:** owner must judge whether the tool now reads as the same brand without
  losing the density of a working instrument, and whether the editorial intro earns its
  vertical space. Agent checks: `pnpm typecheck`, `pnpm lint`, and `pnpm build` pass;
  1440×900 and 390×844 reviewed in the browser; one `h1` ("Move a measurement."), one
  banner landmark, the score announced through a dedicated status region instead of the
  whole panel, warnings still `aria-live="polite"`; the mobile score bar sticks under the
  always-visible baseline row and its link lands the results panel 11px below the bar;
  every slider keeps its real range input, `aria-valuetext`, bands, and baseline tick;
  contributions use a shared ±0.5 minimum scale so +0.02 is a dot, not a full bar; the
  landing footer still renders after the shared `Wordmark` extraction; `docs/project-spec.md`
  §8.2 and `docs/design-system.md` updated for the inline-results pattern, the opaque
  `page` cards on `paper`, and the removed `track` token.

### 2026-12-13 — the landing's one 3D bottle

- **Agent / model:** opencode / deepseek-v4.1-flash
- **Task:** the landing's 3D bottle: the single GLB, its journey across the page, and the
  SVG artwork it leaves behind.
- **Prompt:** "Let's overhaul the website by using
  https://www.figma.com/design/hmTCK3xzMoj0cZNcMCmymi/Untitled?node-id=1786-14159 as the main
  reference. Use the appropriate tools like MCP and skills." — with the owner's constraints
  that "the whole site is using a single 3d Wine Bottle", that most decorative assets are SVG,
  and that "for reduced motion, we will use the Vector Wine Bottle instead".
- **Human check:** owner must judge whether the bottle's poses across the four sheets read as
  one object travelling rather than four drawings. Agent checks: one `WebGLRenderer`, one
  scene and one GLB (44 KB, meshopt) mounted into a sticky `100dvh` layer that spans hero →
  How It Works → model → call to action; the journey is a single ScrollTrigger comparing
  `scrollY` against spacers measured on refresh, so the bottle lands on each section's slot
  (`[data-process-bottle]`, `[data-model-bottle]`, `[data-cta-bottle]`) on the same frame the
  pin starts holding it; a client-side gate keeps the canvas off under
  `prefers-reduced-motion` and on weak GPUs, and every section carries the authored SVG that
  fades out only once the first painted frame lands, so no layout depends on WebGL; the label
  is drawn into a canvas texture at the model's own aspect, so the wordmark runs down the
  glass; `pnpm typecheck` and `pnpm build` pass.

### 2026-12-12 — the hero takes the bottle's burgundy field

- **Agent / model:** opencode / deepseek-v4.1-flash
- **Task:** no ticket; owner-directed change to the landing hero after the label plate
  unrolled (`1b69d7f`).
- **Prompt:** "How about changing the bg color of the hero section to burgendy? and
  updating the text color to contrast with it." — offered three placements (full-bleed
  hero, a label block inside the hero, the closing block only); owner chose the
  full-bleed hero.
- **Human check:** owner judges whether the field reads as a wine label or as a coloured
  banner; that is not something an agent can settle. Agent checks: at 1440×900 the field is
  one viewport tall and ends at the hero's bottom edge, the wordmark and both CTAs invert
  to `paper` with `burgundy` text, the header wears the field's colour until the field has
  scrolled past it and then returns to `paper` with a hairline; no horizontal overflow;
  390×844 stays
  one column with the flat bottle silhouette legible; `pnpm typecheck && pnpm lint:web &&
  pnpm build` pass. The colour rule is written into `DESIGN.md` as The Burgundy Field,
  and the One Oxblood Rule now names the hero field as one allowed role.
  **Not verified:** the mid-range Android phone the owner will present from; the seam where
  the field passes under the fixed header was eyeballed at three scroll positions only.

### 2026-12-12 — the label plate unrolls with the scroll

- **Agent / model:** opencode / deepseek-v4.1-flash
- **Task:** revision pass on `docs/specs/0003-label-plate.md` / ticket 0007 after the first
  label plate shipped (`b10c24c`).
- **Prompt:** "It doesn't seem so shocking or has a wow effect." — the agent read that as
  the fade-in being the whole event, and rewrote the beat as a scroll-scrubbed unroll.
- **Human check:** owner owns the judgement of whether the beat now lands; nothing here is a
  substitute for that. Agent checks: the plate's clip, fold line and bottle recession track
  one `--label-unroll` value written from the pin's `onUpdate` (0.078 → 1.0 across the last
  quarter); screenshots at 1440×900 with the fold cutting the first row, then the body row,
  then the finished 490×454 sheet, clear of the headline, card 04 hidden; 1366×768 at 440px
  with 10px clearance; 390×844 static after the steps with no clip; reduced motion shows the
  sheet at full height with no fold line; API base pointed at a dead port: no plate, card 04
  still visible and the section leaves its z-index alone; `pnpm typecheck && pnpm lint:web &&
  pnpm build`, `MOCK_MODE=1 uv run pytest` (36 passed) and `pnpm docs:check` pass.
  **Not verified:** the bottle's pointer response by hand after the recession; the
  1024/1280 fallback was carried over from v1, not re-shot.

### 2026-12-12 — the label plate (overdrive, spec 0003)

- **Agent / model:** opencode / deepseek-v4.1-flash
- **Task:** no ticket before the work; overdrive enhancement to the landing, written up as
  `docs/specs/0003-label-plate.md` and `docs/tickets/0007-label-plate.md`.
- **Prompt:** "@implement overdrive" — then the direction was chosen from three offered
  options: **"B. The label explains itself"** (the bottle's label unfolds into the
  simulator index at the last process beat).
- **Human check:** owner picked the direction and the constraint that nothing on the plate
  may invent a score, a band or a value. Agent checks: the plate reads labels, units,
  decimals, values and p05–p95/min–max from `GET /api/baselines` only (grep for literal
  feature names in `LabelPlate.tsx` returns nothing); screenshots at 1440×900, 1366×768
  and 390×844 show the plate in front of the glass, clear of the headline, first group
  open; 1280×800 falls back to annotation card 04 with no plate; hover opens `protection`
  (3 rows), keyboard focus opens `structure`, a second activation closes it, mouse leave
  restores `acidity`, and `inert` keeps the hidden plate out of the tab order;
  `pnpm typecheck && pnpm lint:web && pnpm build`, `MOCK_MODE=1 uv run pytest` (36 passed)
  and `pnpm docs:check` pass; the Impeccable detector returns `[]`.
  **Not verified:** the fallback when the API is down was reasoned from the hook's catch
  but not exercised in the browser; the bottle's pointer response while the plate is open
  was not re-tested by hand after the lift.

### 2026-12-10 — wine switch, real baselines, physical slider bounds

- **Agent / model:** opencode / deepseek-v4.1-flash
- **Task:** no ticket; three user-directed changes to the simulator and the baselines
  contract (`schema_version` 1.1 → 1.2).
- **Prompt:** "Bring back the toggle to choose red or white. / Check if you used the values
  in artifacts/baselines.json. If not use it for the baselines. / Add the physical_min and
  physical_max in artifacts/baselines.json to the slider. Make it red in color."
- **Human check:** owner opens the simulator, switches Red/White (baseline, ranges and the
  score must change together), and drags a slider into the red zone to see the
  `OUT_OF_TRAIN_RANGE` warning. Agent checks: `pytest` 35 passed with `MOCK_MODE=1` — the
  new drift test asserts `MOCK_RANGES`/`MOCK_TEMPLATES` equal `artifacts/baselines.json`
  (only the contract's keys); `export_contract.py --check` clean; `tsc --noEmit`;
  `vite build`; `ruff check` and `ruff format --check` clean; screenshots at 1440 and 390
  against the built SPA served by the mock API, plus a scripted click on "White".
  **Not verified:** the red-zone warning copy by eye, and the density thumb snapping to
  its 0.0001 step on the wider physical track.

### 2026-12-10 — 3D bottle shipped behind the gate (ticket 0005)

- **Agent / model:** opencode / deepseek-v4.1-flash
- **Task:** ticket 0005, spec 0002 §1/§7/Decisions; ADR-0005 unchanged.
- **Prompt:** "I dropped the .gltf + bin + textures in web/src/assets" — then, when asked
  which way to take the asset conflict, "Use the GLB (Recommended)".
- **Human check:** owner picks it up by opening the built page at 1440×900 and 1280×800
  and confirming the bottle settles into the composition, the label reads, and the mouse
  nudges it. Agent checks: `npx tsc --noEmit`; `npx vite build` (entry 256.4 kB / 80.2 kB
  gzip, 3D chunk 720.4 kB / 191.2 kB gzip, GLB 44 kB); headless CDP gate matrix — chunk
  requested only at 1440 with motion, `canvas` opacity 0 at 1024 / 390 / reduced motion /
  blocked chunk, no page exceptions; CLS 0 on both paths. **Not verified:** frame rate on
  real hardware (headless SwiftShader), the entrance's 1.1 s easing, and the pointer
  parallax with a real mouse — headless virtual time does not drive `requestAnimationFrame`,
  so those three need a human look.

### 2026-12-06 — phase 7 final evaluation

- **Agent / model:** opencode / deepseek-v4.1-flash
- **Task:** no ticket; add `ml/final.py` (feature simplification, train/validation
  gap, learning and validation curves, permutation importance, one-shot holdout)
  and notebook 07.
- **Prompt:** not preserved verbatim; the request was to freeze the Phase 6 model,
  test the three drop candidates, and run the holdout once.
- **Human check:** owner checked notebook 07's outputs — the simplification check
  kept the full 12-feature set, and the one-shot holdout scored RMSE 0.6646,
  MAE 0.5112, R² 0.4151 on 1,064 rows. The 0.01 simplification band and the
  free-SO2 protection are the owner's calls.

### 2026-12-06 — phase 6 nested tuning

- **Agent / model:** opencode / deepseek-v4.1-flash
- **Task:** no ticket; add `ml/tuning.py` (5×5 nested CV for ET/XGB/SVR with
  feature-set and log1p inside the inner search), `FeatureBuilder` in
  `ml/features.py`, the `min_samples_split` hook in `ml/pipelines.py`, and
  notebook 06.
- **Prompt:** not preserved verbatim; the request was to tune the three Phase 5
  finalists with nested CV and apply the 0.01 parsimony rule.
- **Human check:** owner checked notebook 06's outputs — outer-fold hash
  `sha256:353947bb8f0079fc`, tuned ET 0.6851 vs 5C 0.6880, gain 0.00285 below
  the band, so the 5C champion was retained. The parsimony rule is the owner's
  call.

### 2026-12-06 — phase 5 screening and experiment log

- **Agent / model:** opencode / deepseek-v4.1-flash
- **Task:** no ticket; build `ml/screening.py` with the frozen 5A/5B/5C grids, the
  0.01 promotion band, experiment-log writer, and shortlist export, expand
  `ml/pipelines.py` with the screening model factories, and add notebook 05.
- **Prompt:** not preserved verbatim; the request was to build the Phase 5 screen
  from the notebook 05 workflow and write every run to `artifacts/experiments.csv`.
- **Human check:** owner checked notebook 05's committed outputs against the log —
  48 runs, 25 development folds, split hash `sha256:ceb41cb47d02ffce`, and the
  three family champions in `phase5_shortlist.json`. Selection plan A, the 0.01
  band, and the sealed holdout are the owner's calls.

### 2026-12-05 — phase 4 feature engineering helpers

- **Agent / model:** opencode / deepseek-v4.1-flash
- **Task:** no ticket; turn the notebook 04 workflow into `ml/features.py`,
  `ml/metrics.py`, `ml/pipelines.py`, and `ml/diagnostics.py`.
- **Prompt:** not preserved verbatim; the request was to lift the notebook 04
  analysis into reusable modules without changing the notebook's results.
- **Human check:** owner ran notebook 04 against the modules and confirmed the
  derived-feature tables, VIF, permutation importance, and PDP directions matched
  the notebook. The owner wrote the notebook workflow and can explain each helper.

### 2026-12-05 — data-prelims PR write-up and branch review

- **Agent / model:** opencode / deepseek-v4.1-flash
- **Task:** no ticket; review `data-prelims` against `dev`, draft the PR title and
  description, and audit the branch against `AGENTS.md`
- **Prompt:** "I'm creating a pull request from data-prelims to dev branch. Write me a
  pull request title and description"
- **Human check:** owner reviewed the draft and corrected the agent's account of the
  notebook work — the agent had credited itself with analysis that was the owner's.
  Agent checks: `uv run pytest` 31 passed; `ruff format --check` and `ruff check` fail
  in `ml/`; dedupe counts (red 1,599→1,359, white 4,898→3,961) re-derived independently
  from the CSVs with Python's `csv` module, not `ml/data.py`; `artifacts/baselines.json`
  matches `sha256:617b582a306cb8ab`.

### 2026-12-05 — notebook cleanup and ml modules

- **Agent / model:** opencode / deepseek-v4.1-flash
- **Task:** no ticket or spec; the owner wrote the Phase 1–3 notebook plans and most of
  the cells. AI assisted with validation, reordering, and cleanup for presentation, then
  translated the workflow into `ml/config.py`, `ml/data.py`, `ml/baselines.py`, and
  `ml/splits.py` and generated `artifacts/baselines.json`.
- **Prompt:** "write the related .py files in /ml based on my workflow in my notebooks".
  The earlier notebook pass was prompted to validate, reorder, and clean up the notebooks
  for presentation; exact wording was not preserved.
- **Human check:** owner ran the generated modules and confirmed their output matched the
  notebooks — dedupe counts, baseline rows, and slider ranges against notebook 02, and
  fold counts and split hash against notebook 03. The analysis and most of the writing
  are the owner's, so the owner can explain every cell and every module.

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

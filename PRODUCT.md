# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

**Primary:** students and curious learners — people encountering wine chemistry
for the first time, often through the course demo link, who want to see what a lab
number does to an expected quality score without being told a wine is "better".

**Secondary:** makers exploring a formulation before any bench trial. They bring
chemistry vocabulary; the product must not assume it.

Confirmed 2026-12-11: the audience is not winemakers first. Explanations and
glossary depth follow the student/learner, with makers served by the same plain
language. The course requires an app usable by non-technical users
(`docs/project_requirements.md`).

## Product Purpose

Enolyze turns eleven routine wine lab measurements into an expected quality
score, then shows how that estimate moves when one measurement is changed at a
time, with the model's typical error and its assumptions visible.

It exists because sensory panels are slow and expensive while the lab numbers are
cheap and repeatable. Success is a visitor who understands the _direction and
rough size_ of a change, understands how uncertain the estimate is, and leaves
without believing the tool proved a cause or recommended an action.

## Positioning

A sensitivity explorer over a published observational dataset, not a predictor and
not a formulation optimiser. Three things a neighbouring app could not copy
truthfully:

- Every number on screen is attributed: the API computes one-at-a-time
  counterfactuals, and the browser never reimplements the math.
- Uncertainty is shown as a band that says "this is typical model error", not as a
  confidence interval and not as a hidden point estimate.
- The starting point is a **real**, deduplicated wine row per type, chosen so that
  one-feature changes are roughly balanced around its score — not a synthetic
  average and not an "ideal" wine.

## Operating Context

- **Course:** CS105 final project, "Wine Chemistry 'What-If' Score Simulator".
  Graded on a non-technical app, input validation, a plain-language prediction,
  an explanation of top contributing features, an About the Model page, graceful
  errors, and a live deployment (`docs/project_requirements.md`).
- **Status (2026-12-11):** submission shipped; work continues for grading and the
  Dec 8–11 presentations. v1 scope stays frozen while remaining rubric gaps are
  closed. This is not a greenfield or portfolio-only project.
- **Evaluation artefacts:** a public hosted URL (Railway, one service), the IMRaD
  report in APA 7, and `docs/ai-use-log.md` as the AI use evidence.
- **Use:** open the site, pick red or white, move sliders, read the score, delta,
  contributions, band and warnings, then download the Markdown formulation note.
  No sign-in, no saved session.
- **Domain frame:** _Vinho Verde_ red and white wine, the UCI Wine Quality dataset.
  Anything outside that data (other regions, grapes, vintages) is extrapolation.

## Capabilities and Constraints

**In v1:** one wine at a time; red or white; a real template row; sliders grouped
acidity / protection / body / structure; expected score, delta, per-slider
contributions, interaction residual, typical-error band, realism warnings; a
client-side Markdown export.

**Frozen contract facts:**

- Exactly three endpoints: `GET /api/health`, `GET /api/baselines`,
  `POST /api/simulate`. No server state.
- `api/schemas.py` is the only source of shape; `openapi.json`, `schemas/`, and
  `web/src/api/schema.d.ts` are generated from it.
- Feature labels, units, groups, steps, decimals and ranges come from
  `/api/baselines`. Hardcoding chemistry in the frontend is a defect.
- The model is one pooled `ExtraTreesRegressor` over 11 chemistry features plus
  `is_red` (`variant = "pooled_is_red"`). `variant` is display text, never a UI
  branch.
- Scores display to one decimal (`SCORE_DECIMALS` in `web/src/lib/format.ts`); the
  API returns a raw float.
- Warnings are advisory and never block a request or disable a slider.
- `MOCK_MODE=1` must always work; it is the dev target and the contract fixture.

**Out of scope, permanently for v1:** causal claims, blending, rosé, multi-lot
comparison, accounts/auth/database/saved sessions, user-supplied datasets, any
infrastructure beyond the single hosted URL. Blend mode exists only as narrative
in the project plan.

**Known limitation to keep stating:** the 11 features omit colour, tannin and
phenolics — the main chemical differences between red and white — so `type` is
largely a distributional distinction, not a compositional one.

## Brand Commitments

- **Name:** Enolyze. Wordmark assets live in `web/src/assets/home/`.
- **Voice:** plain, honest, unhurried. Allowed words: "expected", "estimate",
  "directional", "tends to". Forbidden: "will improve", "causes", "recommended",
  "optimal", "best" (`docs/project-spec.md` §8.4).
- **Mandatory disclosure strings** must appear verbatim where the spec places
  them: next to the score, next to the band, when `|delta| < residual_std`, and in
  the footer.
- **Attribution is binding:** UCI Wine Quality, CC BY 4.0, cited in APA 7; the 3D
  bottle model by Johana-PS, CC BY 4.0, credited in the landing footer.
- **Team credits:** Joseph Mikaeli Jalandoni (model), Vince Omar Rondael (backend),
  Geger John Paul Gabayeron (frontend); all three on docs.
- **Vocabulary** is fixed by `GLOSSARY.md` (template, baseline score, delta, value
  delta, contribution, interaction residual, typical model error, extreme tail,
  out-of-train range, realism warning). Do not invent synonyms for these.
- **AI disclosure (decided 2026-12-11):** the full AI Use Statement lives in the
  report and `docs/ai-use-log.md`; the landing page carries none.

## Evidence on Hand

- Working dataset: `data/winequality-red.csv`, `data/winequality-white.csv`
  (6,497 raw rows, 1,177 exact duplicates, 5,320 cleaned).
- Shipped artifacts: `artifacts/model.joblib`, `artifacts/model_meta.json`,
  `artifacts/baselines.json`, `artifacts/experiments.csv`.
- Measured results, usable as copy without re-deriving: holdout RMSE 0.6646,
  MAE 0.5112, R² 0.4151, Spearman ρ 0.6618 on 1,064 rows; 25-fold development CV
  RMSE 0.6880 ± 0.0100; `residual_std` 0.6645, `band_90` 1.0932.
- Real interface: landing page, simulator route, About the Model content, 3D bottle
  asset with licence.
- **Absences that must not be fabricated:** no customer logos, testimonials,
  press, usage metrics, pricing, or business claims. No photos or bios of the
  three authors. No repository `LICENSE` file — do not claim a code licence.
  No winery partners or industry validation.

## Product Principles

1. **Never imply causation.** "What if" is a question about the model, not about
   the wine. Every surface that shows a change also shows what the change cannot
   prove.
2. **One implementation of the explanation.** The server owns counterfactuals,
   warnings and uncertainty; the client renders. Copying the math into the browser
   is a defect even when it is correct.
3. **Show the error, not just the estimate.** A score without its band, and a delta
   inside typical error without that sentence, is an overclaim.
4. **Warnings advise, they never block.** Explore far outside the data if you want;
   the app tells you it is extrapolating and gets out of the way.
5. **The contract is the product.** If a label, unit, bound or precision is not in
   the API response, it does not belong in the UI.

## Accessibility & Inclusion

Required by `docs/project-spec.md` §8.6: real `<input type="range">` elements,
keyboard operable, visible labels and `aria-valuetext` including units; warnings in
an `aria-live="polite"` region; score changes announced at most once per settled
request; contrast ≥ 4.5:1; colour never the sole signal of a state (the amber tail
zone always carries a text label).

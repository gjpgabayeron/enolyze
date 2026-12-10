# Landing page content brief

Status: research complete. No UI built.
Purpose: collect the facts, numbers, caveats, and copy angles for the landing page before design starts.

Most statements below are verified against the repo. Source paths appear inline and again in section 8. Copy introduced by a phrase like *A draft* or *A short version* is a starting point that still has to pass the rules in section 1. Anything marked *Open question* is a decision for the team.

The landing page today is a single hero (`web/src/components/HomePage.tsx`). The simulator already has a small About the model panel (`web/src/components/AboutModel.tsx`). The new sections must not contradict that panel.

## 1. Rules for the copy

### 1.1 Words the spec fixes

`docs/project-spec.md` §8.4 allows "expected", "estimate", "directional", and "tends to". It forbids "will improve", "causes", "recommended", "optimal", and "best".

Four strings are mandatory and must appear word for word:

- Next to a score: **"Expected quality score (model estimate) — not a measurement."**
- Next to the band: **"Typical model error, not a confidence interval for this wine."**
- When `|delta| < residual_std`: **"This change is within typical model error — treat it as directional only."**
- Footer: **"Patterns in observational lab data, not causal effects. Not a replacement for bench trials."**

The spec wrote these with em dashes. Keep them. They are contract copy, not prose.

### 1.2 Vocabulary

Use the terms in `GLOSSARY.md`.

| Use | Avoid | Why |
| --- | --- | --- |
| template, starting wine | baseline for the starting row | "Baseline" is reserved for the baseline score |
| baseline score | starting quality | It is the reference point for deltas |
| delta | improvement | A delta can be negative, and it is not a recommendation |
| contribution | effect, impact, weight | Contributions are one-at-a-time counterfactuals |
| interaction residual | error, leftover | It is the part of the delta the contributions cannot explain |
| typical model error | confidence interval, error bars | The band describes the model, not the wine |
| realism warning | validation error, blocker | Warnings never block a request or disable a slider |

### 1.3 Precision

Scores in the UI show one decimal (`SCORE_DECIMALS` in `web/src/lib/format.ts`; `docs/project-spec.md` §11 #5). The API returns a raw float, and the backend does not round the prediction for the UI.

Model metrics show two decimals, matching the existing About panel.

Do not add digits to a score. The holdout RMSE is 0.6646, so one decimal is already at the edge of what the model supports.

### 1.4 Tone

Write like a lab note, not a pitch. Short sentences. Explain a term the first time it appears. Be plain about what the app does and what it cannot do. No "AI sommelier", no promises about better wine, no hype.

## 2. The product

### 2.1 What Enolyze is

The README calls it "a wine-chemistry 'what-if' score simulator. Pick a typical red or white, move one parameter, and see how far the expected quality score moves, with an honest error band, per-parameter contributions, and no causal claims anywhere in the UI."

The frozen scope is one wine at a time: red or white, a real template row, sliders, an expected score, a delta, contributions, an uncertainty band, realism warnings, and a downloadable formulation note (`docs/project-spec.md` §1).

*A short version:*

> A what-if simulator for wine chemistry. Start from a real wine, move one lab measurement, and see how the expected quality score responds.

*One sentence longer:*

> Enolyze turns eleven routine lab measurements into an expected quality score, then shows how that estimate moves when you change one parameter at a time, with the model's typical error and its assumptions in plain view.

### 2.2 The problem

Expert tasting panels measure sensory quality. They are slow and expensive, and their judgments reflect interactions among acids, sugars, sulfur dioxide, ethanol, and phenolic structure (`docs/imrad_report.md` §1.1).

The UCI dataset pairs 11 routine laboratory measurements with a quality score. That makes it possible to estimate quality from cheap, repeatable measurements.

The relationship is noisy and observational. The app is a model-sensitivity explorer, not a causal tool (`README.md`; `docs/project-spec.md` §1). The data covers Portuguese *Vinho Verde* red and white wine, not wine in general (`docs/imrad_report.md` Abstract; `ml/MODEL_CARD.md`).

*A draft overview:*

> Lab measurements are cheap and repeatable. Sensory quality is neither. Enolyze estimates sensory quality from those measurements, then lets you ask "what if this one number moved?" without claiming the move would improve the wine.

### 2.3 What a visitor can do

The simulator flow:

1. Choose red or white. That loads a real, deduplicated wine row as the template.
2. Adjust any of the 11 modeled chemistry sliders. The track shows the typical p05 to p95 range, the observed range, and the wider physical range.
3. Read the expected score, the delta from the template, the per-parameter contributions, the interaction residual, the typical-error band, and any realism warnings.
4. Export a Markdown formulation note with the changed parameters, score, band, warnings, model version, and disclaimer.

Sources: `docs/project-spec.md` §8.2-§8.5; `web/src/App.tsx`; `web/src/components/ScorePanel.tsx`; `web/src/lib/export-note.ts`.

*A three-step block:*

> **1. Start from a real wine.** Two templates, one red and one white, taken from real rows in the dataset, not synthetic averages.
>
> **2. Move one measurement.** Alcohol, acidity, sugar, sulfur dioxide, density, chloride, sulphate, pH. The slider shows where the data usually lives and where the model starts extrapolating.
>
> **3. Read the estimate, not a recommendation.** You get an expected score, a change from the template, the parameters that moved it, and a typical-error band. Nothing here tells you what to do.

### 2.4 What it is not

From `docs/project-spec.md` §1 and `ml/MODEL_CARD.md`:

- It is not a causal tool.
- It does not guarantee sensory quality.
- It does not replace tasting panels or bench trials.
- It is not a legal or regulatory decision aid.
- It is not a reliable predictor of extreme quality scores.
- It is not a general-purpose wine model. It was trained on *Vinho Verde* red and white.
- It has no accounts, saved sessions, user datasets, blending, rosé, or multi-lot comparison.

*A draft boundary note:*

> Enolyze shows associations inside one dataset. It does not prove that a parameter change would make a wine better, and it does not replace a sensory panel. Treat every score as an estimate and every delta as directional.

### 2.5 Who it is for

The course requires an app for non-technical users (`docs/project_requirements.md`). The model card lists three intended uses: research and educational estimate, what-if simulator, and screening aid before sensory evaluation (`ml/MODEL_CARD.md`).

*A draft audience line:*

> For students learning wine chemistry, makers exploring a formulation, and anyone curious about what the numbers can and cannot tell you.

*Open question.* Confirm whether the public audience is mainly students, winemakers, or general curious visitors. The tone can stay the same, but the examples and glossary depth should follow the answer.

### 2.6 What is worth showing

- The explanation is server-side and consistent. The API computes the one-at-a-time counterfactuals, and the browser does not reimplement them (`docs/project-spec.md` §12; `api/simulation.py`).
- The error band is shown as a band, not hidden behind a point estimate. The UI also says when a change falls inside typical model error (`web/src/components/ScorePanel.tsx`).
- The templates are real rows, selected so one-feature changes are roughly balanced around the baseline score (`artifacts/baselines.json`, `meta.baseline_selection`).
- Warnings are advisory. They never block a slider (`docs/project-spec.md` §5.5).
- The app is stateless and stores no user data (`docs/project-spec.md` §1, §7).
- The UI uses real range inputs, keyboard operation, `aria-valuetext`, live-region announcements, and contrast of at least 4.5:1 (`docs/project-spec.md` §8.6).

## 3. The model

### 3.1 At a glance

| Item | Value | Source |
| --- | --- | --- |
| Task | Regression on `quality`, with integer scores treated as continuous | `docs/project-spec.md` §6.1 |
| Estimator | `ExtraTreesRegressor` | `ml/MODEL_CARD.md` |
| Trees | 300 | `ml/MODEL_CARD.md` |
| `max_features` | 0.5 | `ml/MODEL_CARD.md` |
| `min_samples_leaf` | 1 | `ml/MODEL_CARD.md` |
| `max_depth` | None | `ml/MODEL_CARD.md` |
| `min_samples_split` | 2 | `ml/MODEL_CARD.md` |
| Inputs | 11 chemistry measurements plus `is_red` | `ml/MODEL_CARD.md` |
| Target | UCI quality score, observed 3-9 | `artifacts/final_metrics.json`; `docs/imrad_report.md` |
| Training rows in the shipped artifact | 5,320 cleaned rows | `ml/README.md`; `ml/HANDOFF.md` |
| Variant | `pooled_is_red` | `artifacts/model_meta.json` |
| Model version | `2026-12-10T08:06:29Z` | `artifacts/model_meta.json` |
| Preprocessing | None for the tree; `is_red` comes from wine type | `ml/MODEL_CARD.md` |
| Derived features | None shipped | `ml/README.md` |
| Log transforms | None shipped | `ml/README.md` |

*A draft intro:*

> One pooled model scores both styles. It takes eleven lab measurements plus a red/white flag and returns a single expected quality score. There is no separate model per colour and no hidden feature engineering. The shipped pipeline uses the raw measurements.

### 3.2 Model inputs

The 11 modeled features, grouped the way the UI groups them (`api/vocabulary.py`; `docs/project-spec.md` §3):

| Group | Key | Label | Unit | Slider step | Decimals |
| --- | --- | --- | --- | --- | --- |
| Acidity | `fixed_acidity` | Fixed acidity | g/L tartaric | 0.1 | 2 |
| Acidity | `volatile_acidity` | Volatile acidity | g/L acetic | 0.01 | 2 |
| Acidity | `citric_acid` | Citric acid | g/L | 0.01 | 2 |
| Acidity | `ph` | pH | none | 0.01 | 2 |
| Protection | `free_sulfur_dioxide` | Free SO₂ | mg/L | 1 | 1 |
| Protection | `total_sulfur_dioxide` | Total SO₂ | mg/L | 1 | 1 |
| Protection | `sulphates` | Sulphates | g/L | 0.01 | 2 |
| Body | `alcohol` | Alcohol | % vol | 0.1 | 1 |
| Body | `residual_sugar` | Residual sugar | g/L | 0.1 | 1 |
| Structure | `density` | Density | g/cm³ | 0.0001 | 5 |
| Structure | `chlorides` | Chlorides | g/L | 0.001 | 3 |

`is_red` is not a user key. The backend derives it from `wine_type` before scoring (`docs/project-spec.md` §3; `ml/HANDOFF.md`).

*A draft section:*

> Eleven measurements a lab can actually report: acidity, sulfur dioxide, sulphates, alcohol, sugar, density, chloride, and pH. Wine colour is a flag, not a slider. The model has no grape variety, vintage, oak, yeast, or tannin as input.

### 3.3 The data story

The raw dataset has 6,497 rows: 1,599 red and 4,898 white. It contains 1,177 exact duplicates, 240 red and 937 white, or 15.0% of red and 19.1% of white. After deduplication, 5,320 rows remain: 1,359 red and 3,961 white (`docs/imrad_report.md` Abstract, §2.1-§2.2, §3.1; `ml/README.md`).

The duplicates mattered. A random forest cross-validation RMSE looked like 0.6180 with duplicates in the data and 0.6894 after deduplication, a 0.0714 gap.

The split was stratified 80/20: 4,256 development rows and 1,064 sealed holdout rows. Development used 25 folds, five repeats of five folds, with fixed fold assignments and seed 42. The holdout seed was 2026.

Phase 4 tested derived ratios and log transforms: bound SO₂, acid balance, free/total SO₂ ratio, sugar/alcohol ratio. None cleared the pre-committed 0.01 RMSE adoption threshold.

Phase 5 screened seven model families and 26 variants. Phases 4 through 6 logged 98 experiments. Phase 6 nested tuning used five outer folds and five inner folds. It improved validation RMSE by 0.0029, below the 0.01 parsimony threshold, so the simpler Phase 5C configuration stayed.

Phase 7 ablation did not justify dropping `density`, `fixed_acidity`, or `free_sulfur_dioxide`. All 12 predictors stayed.

Density was strongly collinear with alcohol and residual sugar. Its VIF was 14.58. Dropping it did not improve RMSE by 0.01, so it stayed.

*A draft methodology card:*

> The method was deliberately plain: remove duplicate tasting records before splitting, freeze a holdout set, compare every model on the same folds, and require a meaningful RMSE gain before adding complexity. Most of the extra complexity did not clear that bar, so it did not ship.

*A draft duplicate note:*

> Duplicates matter. Before deduplication, cross-validation made the model look about 0.07 RMSE better than it really was. The shipped numbers come after removing 1,177 repeated rows.

### 3.4 Final performance

| Evaluation | RMSE | MAE | R² | Notes |
| --- | ---: | ---: | ---: | --- |
| 25-fold development CV | 0.6880 ± 0.0100 | 0.5252 | 0.3919 | 4,256 development rows |
| Sealed holdout | **0.6646** | **0.5112** | **0.4151** | 1,064 rows |

Holdout Spearman ρ is 0.6618. Holdout bias is +0.0011, close to zero.

Per type, for diagnosis only. The shipped model is pooled.

| Type | n | RMSE | MAE | R² |
| --- | ---: | ---: | ---: | ---: |
| Red | 271 | 0.6206 | 0.4691 | 0.4268 |
| White | 793 | 0.6789 | 0.5255 | 0.4004 |

Per quality band on the holdout:

| Quality band | n | RMSE | Bias |
| --- | ---: | ---: | ---: |
| 3-4 | 48 | 1.4418 | +1.3616 |
| 5 | 350 | 0.5426 | +0.4100 |
| 6 | 465 | 0.4454 | -0.1037 |
| 7 | 171 | 0.7808 | -0.6723 |
| 8-9 | 30 | 1.5339 | -1.4829 |

The holdout was examined during revisions, so the reported holdout number is a repeated-holdout estimate, not a pristine one-shot result (`docs/project-spec.md` §6.2 #6; `ml/MODEL_CARD.md`). The shipped artifact was refit on all 5,320 cleaned rows. The metrics above come from the frozen evaluation model (`ml/README.md`).

*A draft stat block:*

> **0.66** holdout RMSE
> **0.51** holdout MAE
> **0.42** holdout R²
> **1,064** wines held out

> On a held-out set of 1,064 wines, the model's typical error was about two-thirds of a quality point. It explains roughly 42% of the variance in sensory scores. That is useful for exploration, not for certainty.

Do not write "42% accurate". R² is variance explained, not accuracy.

### 3.5 What the model relies on

Permutation importance from `artifacts/final_metrics.json`; the narrative is in `docs/imrad_report.md` §4.3.

| Rank | Feature | Importance |
| ---: | --- | ---: |
| 1 | Alcohol | 0.1626 ± 0.0099 |
| 2 | Volatile acidity | 0.0642 ± 0.0087 |
| 3 | `is_red` | 0.0446 |
| 4 | Free SO₂ | 0.0418 |
| 5 | Sulphates | 0.0207 |
| 6 | Total SO₂ | 0.0171 |
| 7 | Density | 0.0139 |
| 8 | Chlorides | 0.0125 |
| 9 | Residual sugar | 0.0119 |
| 10 | Citric acid | 0.0087 |
| 11 | pH | 0.0085 |
| 12 | Fixed acidity | 0.0059 |

*A draft paragraph:*

> In this dataset, alcohol had the highest permutation importance by a wide margin. Volatile acidity, wine colour, free SO₂, and sulphates followed. These are associations the model uses to separate rows, not proof that changing the feature would make a better wine.

Do not turn importance into a directional claim such as "more alcohol improves quality". Importance says the model relies on the feature. It does not say which way the feature pushes for every wine.

### 3.6 Uncertainty

`residual_std` is 0.6645 quality points. `band_90` is 1.0932, computed as 1.645 times `residual_std`. The band is applied to the simulated score: `low = simulated - 1.0932`, `high = simulated + 1.0932`.

It is a global typical-error band, not a per-wine confidence interval. A delta smaller than `residual_std` (0.6645) is treated as within typical error in the UI.

*A draft explanation:*

> The band is the model's typical error, not a range that contains this wine's true score 90% of the time. It tells you how much the estimate usually misses by. If your change is smaller than that, the app will tell you it is directional only.

### 3.7 How the explanation works

The API computes a one-at-a-time counterfactual on every request (`docs/project-spec.md` §5.4; `api/simulation.py`):

1. Score the baseline template.
2. Score the current values.
3. For each changed feature, score a copy of the baseline with only that feature changed. The difference from the baseline score is that feature's contribution.
4. Compute `interaction_residual = delta - sum(contributions)`. It is always shown.

Contributions are rounded server-side to two decimals and sorted by absolute size. The residual is computed against the rounded contributions so the visible waterfall adds up. `direction` is the sign of the contribution, not the sign of the value change. A parameter can go down while its contribution goes up.

*A draft explanation:*

> The bars answer a narrow question: if only this one parameter had moved, how far would the estimate have moved? Whatever the one-at-a-time answers cannot explain appears separately as the interaction residual. Nothing here says the parameter caused the difference in a real wine.

### 3.8 Realism warnings

From `docs/project-spec.md` §5.5 and `api/warnings.py`:

| Code | Severity | Fires when |
| --- | --- | --- |
| `FREE_SO2_GT_TOTAL` | warn | Free SO₂ exceeds total SO₂ |
| `PH_ACIDITY_MISMATCH` | warn | pH is inconsistent with fixed acidity |
| `DENSITY_COMPOSITION_MISMATCH` | warn | Density is far from what alcohol and sugar imply |
| `ALCOHOL_DENSITY_CONFLICT` | warn | High alcohol, high density, low sugar |
| `OUT_OF_TRAIN_RANGE` | warn | A value is outside the observed minimum and maximum |
| `EXTREME_TAIL` | info | A value is outside p05 to p95 but inside the observed range |

`MOLECULAR_SO2_LOW` is documented but not emitted in v1 because the model does not support it.

Warnings are advisory. They never block a request and never disable a slider. A feature outside the observed minimum and maximum is reported once as `OUT_OF_TRAIN_RANGE`. The tail warning covers values that are unusual but still inside that range.

*A draft note:*

> Move a slider far enough and the app may raise a realism warning: free SO₂ above total SO₂, a density that does not fit the alcohol and sugar, a pH that disagrees with the acidity. The warning is a note, not a lock. You can keep exploring.

### 3.9 Limits and non-intended use

From `ml/MODEL_CARD.md`, `docs/project-spec.md` §6.7 and §12, and `docs/imrad_report.md` §4.3:

- Predictions compress toward the middle of the quality scale.
- Rare low-quality wines (quality 3 to 4) are overpredicted by about 1.36 points. Rare high-quality wines (quality 8 to 9) are underpredicted by about 1.48 points.
- R² is about 0.39 to 0.42. Roughly 58.5% of sensory variance is unexplained on the holdout.
- The model is data-limited and high-variance. Regularized alternatives generalized worse.
- Tree models cannot extrapolate beyond observed feature ranges.
- The shipped model is pooled with `is_red`. Per-type metrics are diagnostic only.
- The 11 features omit colour, tannin, and phenolics, which are the main chemical differences between red and white. Type is therefore largely a distributional distinction, not a compositional one.
- 82.8% of the cleaned dataset sits at quality 5 to 7, so the model has more training rows in the middle than at the extremes.
- The holdout was examined during revisions, so the result is a repeated-holdout estimate.
- The data has no grape variety, vintage climate, oak ageing, or yeast strain.

*A draft limits section:*

> The model has no grape variety, vintage, oak, yeast, tannin, or phenolics as input. It was trained on *Vinho Verde*. Bordeaux, Burgundy, and your cellar are outside its training data. Its errors are largest at the extremes. Rare excellent and rare defective wines are pulled toward the middle.

### 3.10 Reproducibility

The artifacts are `model.joblib`, `model_meta.json`, `baselines.json`, and the sample payloads. `python -m ml.export_handoff_artifacts` regenerates the handoff. `python ml/validate_handoff.py` checks feature order, versions, and sample predictions.

The API loads the three artifacts once at startup and fails loudly if one is missing. It never imports `ml/`.

The contract is versioned. `/api/baselines` carries the metrics and dataset provenance, so the About panel and the sliders read the same source. There are three endpoints: `/api/health`, `/api/baselines`, and `/api/simulate` (ADR 0003).

*A draft section:*

> The model, its metadata, and the baseline rows ship as versioned artifacts. The app fails at startup if one is missing, and the API exposes the same metrics the About panel shows. The whole pipeline is in the repository.

## 4. The project

### 4.1 Course context

Enolyze is the CS105 final project "Wine Chemistry 'What-If' Score Simulator" (`docs/project-spec.md` header). The course requires an app for non-technical users, input validation, a plain-language prediction, an explanation of top contributing features, an About the Model page, graceful errors, and a live deployment (`docs/project_requirements.md`).

The submission deadline was December 7, 2026. Presentations are scheduled for December 8-11, 2026. The written deliverable is an IMRaD report in APA 7 (`docs/project-spec.md` §11 #1).

*A draft intro:*

> Enolyze is a CS105 final project. It includes a modeling pipeline, a stateless API, and a React interface for exploring one estimate.

### 4.2 Team and roles

From the `docs/project-spec.md` header:

| Person | Role |
| --- | --- |
| Joseph Mikaeli Jalandoni | Model: data prep, splits, experiments, final artifact, baselines |
| Vince Omar Rondael | Backend: FastAPI, validation, attribution, warnings, mock mode |
| Geger John Paul Gabayeron | Frontend: layout, sliders, rendering, export, UI copy |
| All three | Documentation, README, results write-up |

*A draft team block:*

> **Joseph Mikaeli Jalandoni** works on the model and evaluation.
> **Vince Omar Rondael** works on the backend and contract.
> **Geger John Paul Gabayeron** works on the frontend and interaction.

The repo has no photos or personal bios. Do not invent them.

### 4.3 Data and citation

The dataset is Wine Quality from the UCI Machine Learning Repository: https://archive.ics.uci.edu/dataset/186/wine+quality. It is licensed CC BY 4.0. It has 6,497 raw rows and 5,320 cleaned rows. The wine is Portuguese *Vinho Verde*, red and white (`artifacts/model_meta.json`; `artifacts/baselines.json`; `README.md`).

Citation:

> Cortez, P., Cerdeira, A., Almeida, F., Matos, T., & Reis, J. (2009). Modeling wine preferences by data mining from physicochemical properties. *Decision Support Systems, 47*(4), 547-553. https://doi.org/10.1016/j.dss.2009.05.016

*A draft provenance line:*

> Data: the UCI Wine Quality dataset (Cortez et al., 2009), CC BY 4.0. Portuguese *Vinho Verde* red and white wines; 6,497 raw records, 5,320 after removing exact duplicates.

### 4.4 Technology

The backend is FastAPI, Python 3.12, and pydantic v2, with a scikit-learn artifact at runtime. The frontend is React 19, Vite, TypeScript, and Tailwind v4, with no component library and no state library. Types are generated from the committed `openapi.json`; hand-written response types are forbidden.

The model is a scikit-learn `ExtraTreesRegressor`, shipped in `model.joblib` with its feature order and version metadata. Deployment is one Railway service and one Docker image. FastAPI serves the built SPA and the API on the same origin.

`pnpm dev` runs a deterministic mock API and the SPA together. The deployed build loads the real artifacts. Tests cover the contract, attribution, warnings, and artifact parity. CI checks lint, tests, generated contract drift, TypeScript, and the production build (`README.md`; ADR 0001; `package.json`; `pyproject.toml`).

*A draft stack line:*

> React and TypeScript on the front, FastAPI and scikit-learn on the back, one Docker image on Railway. The API has three endpoints and keeps no user data.

### 4.5 Privacy and failure behavior

The app is stateless. The baseline and current values arrive with every request, and the server stores nothing. There are no accounts, no database, and no saved sessions.

Request logs contain the variant, wine type, number of changed features, latency, and warning codes. They do not contain payloads or personal data.

Errors are structured: malformed body, unknown wine type, missing or unknown feature, non-finite value, schema failure, internal error. The target p95 latency is under 100 ms. One `/simulate` request costs 1 + k model calls for k changed features.

The frontend debounces at 150 ms, aborts in-flight requests, ignores stale responses, and keeps the last good result on a network failure (`docs/project-spec.md` §1, §7; `api/main.py`).

*A draft trust section:*

> No account, no saved formulation, no database. The server scores your inputs in memory and does not store them. If a request fails, the interface keeps the last good answer and tells you it could not refresh.

### 4.6 Accessibility

The sliders are real `<input type="range">` elements and work with a keyboard. Labels are visible, and `aria-valuetext` includes the unit. Warnings sit in an `aria-live="polite"` region. Score changes are announced at most once per settled request, not on every keystroke. Contrast is at least 4.5:1, and colour is never the only signal. The amber tail state also has a text label (`docs/project-spec.md` §8.6).

*A draft line:*

> Built with real range inputs, keyboard control, and live-region announcements, so the simulator works without a mouse and without colour alone.

### 4.7 AI use

The course requires an AI Use Statement in the technical report, including the prompts used and confirmation that every member can explain the code (`docs/project_requirements.md`).

The repo keeps one entry per session with the date, agent and model, task, the prompt that mattered, and what a human verified. Entries list `opencode / deepseek-v4.1-flash` for the modeling pipeline and the web work (`docs/ai-use-log.md`).

*A draft disclosure:*

> This project was built with AI assistance under human review. The prompts, the model used, and what a person checked are recorded in [`docs/ai-use-log.md`](https://github.com/gjpgabayeron/enolyze/blob/main/docs/ai-use-log.md).

*Open question.* Decide whether the full AI statement lives on the landing page, in the report, or only in the repository. The course requires it in the report. A short landing disclosure plus a link is honest without turning the page into a methodology appendix.

### 4.8 Credits

The dataset is UCI Wine Quality under CC BY 4.0, cited above. The 3D bottle is "3D Wine Bottle" by Johana-PS, CC BY 4.0, at https://sketchfab.com/3d-models/3d-wine-bottle-model-399587f06b894b00bea59ee03841dbb6. It is already credited in the landing footer (`web/src/components/HomePage.tsx`). The fonts are Cal Sans, IBM Plex Sans, and Nunito Sans via `@fontsource`.

Do not claim a code licence for the repository. No `LICENSE` file was found.

## 5. Suggested page structure

The current page is a single full-height hero. A content page can sit below it without changing the hero artwork. Suggested order:

| # | Section | Job | Primary content |
| --- | --- | --- | --- |
| 1 | Hero, existing | Establish the product and the CTA | Wordmark, bottle, "A wine-chemistry sandbox", Start Enolyzing |
| 2 | Overview | Explain the problem and the three-step loop | Problem, three steps, "what it is not" |
| 3 | How the estimate works | Make the model legible without maths | Inputs, score, contributions, band, warnings |
| 4 | Model | Show how the numbers were produced | Stats, pipeline story, drivers, limitations |
| 5 | About | Who, what data, how it was built | Team, dataset, stack, AI use, credits |
| 6 | Final CTA | Send the visitor to the simulator | Start Enolyzing and a repository link |

Suggested nav: `OVERVIEW · MODEL · ABOUT · GITHUB`, with the wordmark as home. The simulator is its own page at `/simulator`, so the ABOUT link points at `/simulator#about`. Once the landing has an About section, decide whether that link should scroll locally and leave the simulator's detailed About panel as a secondary destination.

Content rhythm: alternate a short editorial statement with a diagram and a small evidence block. The hero is spacious. The sections below should look like a report, not a dashboard.

Visual notes for the build phase. Reuse the existing tokens: burgundy `#800020`, paper `#fffcf7`, ink `#111`, ink-soft `#6a655f`, bark `#17251e`. Use Cal Sans for display, IBM Plex Sans for body, and Nunito Sans for bold labels. The paper texture is already a fixed overlay. The 3D gate is `lg` at 1024 px. The IntersectionObserver already stops the render loop when the hero leaves the viewport, which matters once the page is long.

Implementation notes, not content:

- The phone hero is `h-[calc(100dvh-3.5rem)]`. The desktop hero is `flex-1`. Adding sections inside the same `main` would stretch the desktop hero. Move the sections outside the hero's flex context or give the hero a min-height.
- The CC BY credit is absolutely positioned at the bottom of `.home-page`. On a long page it will land at the very bottom. Decide whether it belongs in the footer or stays as a floating credit.
- If the landing displays metrics, bind them to `/api/baselines` `meta` or a build-time copy of the same artifact instead of typing numbers into JSX. The simulator's `AboutModel` already reads `meta.metrics` and `meta.dataset`.
- The landing is static now. Adding a fetch introduces loading and error states. Decide whether the model section is static but generated at build time, or live. Static content avoids a spinner on the marketing page. Live content cannot drift from the deployed artifact.

## 6. Copy bank

These drafts avoid the forbidden words. They still need a final read for tone and factual accuracy.

### 6.1 Hero

- Eyebrow, existing: **A WINE-CHEMISTRY SANDBOX**
- Subhead A: "Move a measurement. Watch the estimate move. See what the model counted."
- Subhead B: "Start from a real wine. Change one lab measurement. See how the expected quality score responds."
- Primary CTA, existing: **START ENOLYZING**
- Secondary CTA: **SEE HOW IT WORKS** (anchor to overview) or **MEET THE MODEL** (anchor to model).

### 6.2 Overview

- Heading: **Chemistry in. An estimate out.**
- Body: "Enolyze starts with a real wine template and the measurements a lab would report. Move one parameter and the model returns an expected quality score, the change from the template, and the parameters that moved it. The explanation comes from the API, and nothing in the app claims a causal effect."
- Card 1, **Start from a real row**: "Two templates, one red and one white, taken from real deduplicated wines. Not synthetic averages."
- Card 2, **Change one thing**: "Eleven chemistry sliders, grouped the way a lab report is grouped. The track shows the typical range, the observed range, and the wider physical range."
- Card 3, **Read the uncertainty**: "Every estimate includes a typical-error band, per-parameter contributions, and a warning when the chemistry is implausible."
- "What it is not" heading: **An estimate, not a recommendation.**
- Body: "Enolyze does not tell you how to improve a wine. It shows associations inside one observational dataset, and it says so every time the score appears."

### 6.3 Model

- Heading: **One model for eleven measurements.**
- Intro: "A pooled ExtraTrees model estimates quality from routine chemistry. It was chosen after screening seven model families and tuning against a frozen holdout, then kept the simpler configuration when extra complexity failed the 0.01 RMSE test."
- Stat labels:
  - **0.66**, holdout RMSE
  - **0.51**, holdout MAE
  - **0.42**, holdout R²
  - **1,064**, wines held out
- "How it was chosen": "Every candidate saw the same 25 development folds. A 0.01 RMSE improvement was the bar for adding complexity. Nested tuning improved RMSE by 0.0029, below that bar. The simpler configuration shipped."
- "What it relies on": "Alcohol had the highest permutation importance by a wide margin, followed by volatile acidity, wine colour, free SO₂, and sulphates. Importance says the model uses a feature. It does not say the feature makes a wine better."
- "What it cannot use": "Grape variety, vintage, oak, yeast, tannin, phenolics. The model was trained on *Vinho Verde* and has the largest errors at the extremes. Rare excellent and rare defective wines are pulled toward the middle."
- "Why the band": "The band is the model's global typical error, about ±1.09 quality points at 90%. It is not a confidence interval for your wine. If your change is smaller than the typical error, the app calls it directional only."

### 6.4 About

- Heading: **A course project with a full pipeline.**
- Body: "Enolyze is a CS105 final project by three students: a model pipeline, a stateless API, and a React interface. The dataset is public, the artifacts are versioned, and the whole thing runs as one service."
- Team labels: **Model · Backend · Frontend · Documentation**
- Dataset line: "UCI Wine Quality (Cortez et al., 2009), CC BY 4.0. Portuguese *Vinho Verde*; 6,497 raw records, 5,320 after deduplication."
- Repository CTA: **VIEW THE SOURCE**
- AI disclosure: "Built with AI assistance under human review. Prompts and checks are logged in the repository."

### 6.5 FAQ

**Does this tell me how to improve my wine?**
> No. It shows how the model's estimate responds inside one dataset. The relationships are associations, not causal effects, and the output is not a recommendation.

**Why one decimal?**
> The holdout error is about 0.66 quality points. More digits would be fake precision.

**What does the band mean?**
> It is the model's typical error, not a per-wine confidence interval. It describes how much the estimate usually misses by, not where the true score must be.

**Why can I move a slider outside the data?**
> To explore. The red zone marks values outside the observed training range. The API sends an advisory warning, but nothing is blocked.

**Does it work for any wine?**
> No. It was trained on Portuguese *Vinho Verde* red and white wine. Other regions, varieties, and styles are outside its training distribution.

**Does it store my inputs?**
> No. The API is stateless. There are no accounts, no database, and no saved sessions. Request logs do not contain payloads.

### 6.6 Microcopy

- Score label: **Expected score**
- Score qualifier: **model estimate, not a measurement**
- Band label: **Typical model error (90%)**
- Delta label: **change from template**
- Contribution label: **what moved the estimate**
- Residual label: **other / interactions**
- Warning label: **realism note**
- Empty state: **No parameter differs from the template.**
- Loading: **Scoring…**
- Network error: **The model could not be reached. Showing the last good estimate.**
- Mock notice: **This build is running the deterministic mock scorer. Numbers are placeholders and must not be quoted as results.**

## 7. Claims and open questions

### 7.1 Claims to use and avoid

| Use | Avoid |
| --- | --- |
| "expected quality score" | "the wine's quality" |
| "model estimate" | "measurement" |
| "tends to" or "associated with" | "causes" or "will improve" |
| "contribution" | "effect" or "impact" |
| "typical model error" | "confidence interval" |
| "selected after validation" | "best model" or "optimal" |
| "trained on 5,320 deduplicated rows" | "trained on 6,497 wines" |
| "explains about 42% of holdout variance" | "42% accurate" |
| "Portuguese *Vinho Verde* red and white" | "all wines" |
| "screening aid" | "replaces a tasting panel" |
| "real, deduplicated rows" | "average wine" |
| "repeated-holdout estimate" | "untouched final result" |

Do not invent a sommelier endorsement, a winery partnership, user counts, awards, "industry-leading" claims, a deployment URL that is not in the repo, a code licence, or personal bios and photos.

### 7.2 Open questions before UI

1. **Brand spelling.** The prose says **Enolyze**. The wordmark and the current `h1` say **ENOLYZER**. Pick one for headings and metadata before the page gets more sections.
2. **Landing About versus simulator About.** The simulator already has a detailed About the model panel. Should the landing tell the narrative and link to that panel, or repeat the metrics? Recommendation: narrative on the landing, exact numbers from `meta`, and a link to the simulator panel.
3. **Static or live metrics.** A static landing has no spinner. A live one cannot drift from the deployed artifact. Recommendation: render the model section from `/api/baselines` `meta` if the page can tolerate one request. Otherwise generate the numbers at build time from `artifacts/`.
4. **Audience emphasis.** Students, winemakers, or general curious visitors? The current copy is aimed at students and curious tasters. Confirm before writing examples.
5. **AI disclosure placement.** A short line and repository link on the landing, with the full statement in the report? Recommendation: yes.
6. **Team details.** Names and roles are in the spec. Photos and bios are not. Confirm whether to publish names at all, since the course may expect it.
7. **Live URL and contact.** No public deployment URL or contact email is in the repo. The CTA can stay relative (`/simulator`). A contact link needs a real address.
8. **Depth.** Headline metrics and limitations, or the full per-type and per-quality-band tables? Recommendation: headline metrics on the landing, with the detailed tables behind a disclosure or in the report.

## 8. Sources

| Content | Source |
| --- | --- |
| Product one-liner, scope, non-goals | `README.md`; `docs/project-spec.md` §1 |
| Three-endpoint contract | `docs/project-spec.md` §5; ADR 0003 |
| Feature keys, labels, units, groups, steps, decimals | `api/vocabulary.py`; `docs/project-spec.md` §3 |
| Baseline values and ranges | `artifacts/baselines.json`; `docs/project-spec.md` §5.3 |
| Simulation response, attribution, uncertainty | `docs/project-spec.md` §5.4; `api/simulation.py` |
| Warning codes and triggers | `docs/project-spec.md` §5.5; `api/warnings.py` |
| Model card, intended and non-intended use, limits | `ml/MODEL_CARD.md` |
| Final metrics, per-type, per-band, importance | `artifacts/final_metrics.json`; `artifacts/model_meta.json` |
| Data audit, dedupe, split, CV, holdout narrative | `docs/imrad_report.md` Abstract, §1.1, §2.1-§2.2, §3.1, §3.6, §4.3 |
| Training and handoff details | `ml/README.md`; `ml/HANDOFF.md` |
| Copy rules, precision, accessibility | `docs/project-spec.md` §8.4, §8.6, §11 #5; `web/src/lib/format.ts` |
| Existing About panel and score copy | `web/src/components/AboutModel.tsx`; `web/src/components/ScorePanel.tsx` |
| Team, course, ownership | `docs/project-spec.md` header |
| Course deliverables and AI statement | `docs/project_requirements.md`; `docs/ai-use-log.md` |
| Deployment architecture | `docs/adr/0001-single-service-deployment.md`; `README.md` |
| About data on `/api/baselines` | `docs/adr/0003-about-the-model-lives-in-baselines.md` |
| 3D bottle credit | `web/src/components/HomePage.tsx` footer |
| Dataset licence and citation | `artifacts/model_meta.json`; `artifacts/baselines.json` |

## 9. Next step

Use this brief to write the actual section copy, then design the page. Settle the information architecture in section 5 and the open questions in section 7.2 first. The copy bank can be adapted once those are decided. No UI changed for this document.

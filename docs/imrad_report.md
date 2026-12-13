# Enolyze Wine Quality Pipeline: End-to-End Modeling and Evaluation Report

**Project Scope:** Supervised Regression Modeling, Feature Diagnostics, and Sealed Holdout Validation across Phases 1–7  
**Dataset:** UCI Vinho Verde Red and White Wine Physicochemical Records (Raw $N = 6,497$; Deduplicated $N = 5,320$)  
**Frozen Production Model:** Pooled `ExtraTreesRegressor` (`n_estimators=300`, `max_features=0.5`, `min_samples_leaf=1`, `max_depth=None`, `min_samples_split=2`) on `base11+is_red`

---

## Abstract

This technical report documents the complete seven-phase machine learning workflow developed for the Enolyze wine quality prediction system. Starting from $6,497$ raw physicochemical records of Portuguese *Vinho Verde* red ($n = 1,599$) and white ($n = 4,898$) wines, Phase 1 and Phase 2 data audits confirmed zero missing values and zero physically impossible measurements while identifying $1,177$ exact duplicate records ($15.0\%$ of red and $19.1\%$ of white entries). Removing duplicates yielded $5,320$ unique samples and eliminated artificial cross-validation inflation (where duplicate leakage had previously depressed Random Forest root mean squared error [RMSE] from $0.6894$ to $0.6180$). In Phase 3, a stratified $80/20$ partition locked a $1,064$-row sealed holdout set and established a $25$-split ($5\text{-repeat} \times 5\text{-fold}$) cross-validation scheme over $4,256$ development samples.

Across Phases 4 through 6, $98$ logged experiments evaluated candidate derived ratios, logarithmic transformations, seven broad model families, $26$ family variants, and $5 \times 5$ nested hyperparameter tuning. Applying a pre-committed $0.01$ RMSE parsimony threshold retained the unpruned Phase 5C ExtraTrees configuration on the $12$ base predictors ($11$ physicochemical variables plus `is_red`), achieving a $25$-fold development CV RMSE of $0.6880 \pm 0.0100$ ($\text{MAE} = 0.5252$, $R^2 = 0.3919$) and outperforming nested-tuned XGBoost ($0.7008$) and SVR ($0.7001$). In Phase 7, confirmatory feature ablation rejected dropping `density` ($\Delta\text{RMSE} = -0.0016$, below the $-0.01$ adoption threshold), `fixed acidity` ($\Delta\text{RMSE} = +0.0001$), and guardrail feature `free sulfur dioxide` ($\Delta\text{RMSE} = +0.0156$). On the once-evaluated sealed holdout set ($n = 1,064$), the frozen ExtraTrees model achieved an RMSE of $0.6646$, MAE of $0.5112$, $R^2$ of $0.4151$, and near-zero overall bias ($+0.0011$), confirming robust out-of-sample generalization.

---

## 1. Introduction

### 1.1 Problem Context and Modeling Objective

Sensory wine quality assessment relies on expert tasting panels whose scores reflect complex, non-linear interactions among volatile acids, residual sugars, dissolved sulfur dioxide, ethanol concentration, and phenolic structure. The Enolyze pipeline aims to predict sensory quality scores (recorded on an integer scale from $3$ to $9$) directly from $11$ routine laboratory physicochemical assays and wine color type (`is_red`). Beyond predictive accuracy, the system provides calibrated baseline wine profiles (`typical_red` and `typical_white`) and bounded feature ranges to support interactive quality exploration without extrapolating into physically implausible chemical regimes.

### 1.2 Seven-Phase Governance Framework

To prevent data leakage, post-hoc threshold adjustment, and overfitting to cross-validation noise, the project enforced strict phase-gate governance across seven sequential notebooks:

1. **Phase 1 — Data Audit (`01_data_inspection.ipynb`):** Schema verification, missingness checks, duplicate quantification, distributional divergence testing between red and white wines, and anomaly flagging without modifying raw records.
2. **Phase 2 — Clean and Deduplicate (`02_data_processing.ipynb`):** Exact duplicate removal, rule-based extreme value disposition, medoid/median baseline profile serialization (`artifacts/baselines.json`), and duplicate-leakage sensitivity quantification.
3. **Phase 3 — Evaluation Design (`03_splitting.ipynb`):** Stratification feasibility analysis, permanent sealing of a $20\%$ holdout set, and generation of a cryptographically hashed $5 \times 5$ repeated stratified development cross-validation scheme.
4. **Phase 4 — Feature Engineering and Diagnostics (`04_feature_screening.ipynb`):** Formulation of candidate chemical ratios and differences, skewness and variance inflation factor (VIF) diagnostics, partial dependence direction checks, and pre-specification of simplification candidates.
5. **Phase 5 — Family and Variant Screening (`05_model_screening.ipynb`):** Three-stage progressive screening across seven algorithm families (5A), $26$ within-family variants (5B), and $25$-fold champion confirmation (5C) under a frozen $0.01$ RMSE promotion band.
6. **Phase 6 — Nested Tuning and Feature Tests (`06_model_tuning.ipynb`):** $5\text{ outer} \times 5\text{ inner}$ nested cross-validation tuning hyperparameters, derived feature sets, and logarithmic transforms, governed by a $0.01$ RMSE parsimony filter.
7. **Phase 7 — Feature Simplification and Final Holdout Evaluation (`07_evaluation.ipynb`):** Confirmatory ablation of pre-specified candidate features, bias–variance and learning-curve diagnostics, model freezing, and single-pass evaluation on the sealed holdout set.

---

## 2. Methods

### 2.1 Data Audit, Deduplication, and Baseline Construction (Phases 1–2)

The raw dataset comprises $1,599$ red wine rows (`winequality-red.csv`) and $4,898$ white wine rows (`winequality-white.csv`), totaling $6,497$ observations with zero missing values across all $11$ physicochemical predictors: `fixed acidity`, `volatile acidity`, `citric acid`, `residual sugar`, `chlorides`, `free sulfur dioxide`, `total sulfur dioxide`, `density`, `pH`, `sulphates`, and `alcohol`. A binary indicator (`is_red = 1` for red, `0` for white) was encoded to support pooled modeling across both wine populations.

Five deterministic physical-impossibility rules were evaluated across all records:
1. `free sulfur dioxide` $>$ `total sulfur dioxide`
2. Any negative physicochemical value
3. `density` outside $[0.95, 1.05]\text{ g/cm}^3$
4. `alcohol` $\le 0\%$ or $> 20\%\text{ vol.}$
5. `pH` outside $[2.0, 5.0]$

Zero rows violated any physical impossibility rule. Eight domain-threshold checks for unusual-but-real extremes flagged $16$ records across $15$ unique rows (including white wine row $4380$ with `residual sugar` $= 65.8\text{ g/L}$, white wine row $6344$ with `total sulfur dioxide` $= 440.0\text{ mg/L}$ and `free sulfur dioxide` $= 289.0\text{ mg/L}$, two red wines with `chlorides` $> 0.5\text{ g/L}$, one red wine with `volatile acidity` $= 1.58\text{ g/L}$, and four deduplicated red wines with `fixed acidity` $> 15.0\text{ g/L}$). All $15$ unique extreme rows were retained as authentic oenological observations.

Exact duplicate rows matched across all $11$ features, target `quality`, and wine type accounted for $240$ red rows ($15.0\%$) and $937$ white rows ($19.1\%$), totaling $1,177$ duplicate rows (ignoring wine type produced only $2$ additional cross-type matches, confirming that duplicates occur within identical wine types). Deduplication reduced the dataset to $5,320$ unique records ($1,359$ red and $3,961$ white). To quantify duplicate leakage, a diagnostic `RandomForestRegressor` (`n_estimators=300`, `min_samples_leaf=3`, `random_state=42`) was evaluated via $5\text{-fold} \times 2\text{-repeat}$ stratified cross-validation on raw versus deduplicated data. Finally, type-specific median and IQR-normalized medoid profiles (`typical_red` and `typical_white`) along with observed and padded slider ranges (`track_min`, `p05`, `median`, `p95`, `track_max`) were serialized to `artifacts/baselines.json` (version `sha256:617b582a306cb8ab`).

| Dataset Partition / Wine Type | Total Rows | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Raw Red (Phase 1) | 1,599 | 10 | 53 | 681 | 638 | 199 | 18 | 0 |
| Raw White (Phase 1) | 4,898 | 20 | 163 | 1,457 | 2,198 | 880 | 175 | 5 |
| Deduplicated Red (Phase 2) | 1,359 | 10 | 53 | 577 | 535 | 167 | 17 | 0 |
| Deduplicated White (Phase 2) | 3,961 | 20 | 153 | 1,175 | 1,788 | 689 | 131 | 5 |
| Development Set — Red (Phase 3) | 1,088 | 8 | 42 | 462 | 428 | 134 | 14 | 0 |
| Development Set — White (Phase 3) | 3,168 | 19 | 119 | 940 | 1,430 | 551 | 104 | 5 |
| Sealed Holdout Set — Red (Phase 3) | 271 | 2 | 11 | 115 | 107 | 33 | 3 | 0 |
| Sealed Holdout Set — White (Phase 3) | 793 | 1 | 34 | 235 | 358 | 138 | 27 | 0 |

### 2.2 Evaluation Architecture and Stratification Design (Phase 3)

Inspection of exact `(type, quality)` counts in the deduplicated dataset revealed severe tail sparsity: only $5$ white wines and $0$ red wines had a quality score of $9$, while only $10$ red and $20$ white wines had a score of $3$. Consequently, $10$-fold exact stratification was mathematically infeasible, whereas $5$-fold stratification was feasible. To preserve tail representation without imposing artificial sparsity constraints, rows were stratified on composite strata combining wine type with five coarse quality bands ($3\text{–}4$, $5$, $6$, $7$, $8\text{–}9$), while retaining exact integer quality scores as the continuous regression target.

Using deterministic seed `2026`, $20\%$ of the deduplicated corpus ($1,064$ rows: $271$ red, $793$ white) was locked into a sealed holdout set, leaving $80\%$ ($4,256$ rows: $1,088$ red, $3,168$ white) for model development. Within the development set, a $5\text{-repeat} \times 5\text{-fold}$ stratified cross-validation partition (`seed=42`) produced $25$ folds (mean training size $3,404.8 \pm 0.41$ rows; mean validation size $851.2 \pm 0.41$ rows). Zero index overlap between development and holdout sets and full coverage across all $25$ splits were verified and locked under cryptographic hash `sha256:ceb41cb47d02ffce`.

### 2.3 Feature Diagnostics and Candidate Engineering (Phase 4)

Strictly on the $4,256$ development rows, four domain-derived features were formulated and diagnosed:

* `bound_so2 = total sulfur dioxide - free sulfur dioxide` (exact linear combination; tree-only candidate)
* `acid_balance = fixed acidity - volatile acidity` (exact linear combination; tree-only candidate)
* `free_total_ratio = free sulfur dioxide / total sulfur dioxide` (non-linear ratio candidate)
* `sugar_alcohol_ratio = residual sugar / alcohol` (non-linear ratio candidate)

Combined skewness analysis across development rows flagged six heavy-tailed predictors with $|\text{skewness}| > 1.0$ (`chlorides`, `sulphates`, `residual sugar`, `fixed acidity`, `free sulfur dioxide`, and `volatile acidity`) as candidates for `log1p` transformation inside scale-sensitive pipelines (Linear, kNN, SVR), while tree ensembles operated directly on raw feature scales. Collinearity diagnostics (Pearson correlations and Variance Inflation Factors) were paired with $5$-fold diagnostic Random Forest permutation importance and partial dependence curves to define a pre-specified candidate list for Phase 7 simplification testing without removing any features prematurely.

### 2.4 Multi-Stage Model Screening and Nested Hyperparameter Tuning (Phases 5–6)

Model exploration proceeded through a funnel designed to balance breadth with rigorous out-of-sample verification:

1. **Phase 5A (Family Screen):** Nineteen baseline configurations spanning seven algorithm families—Dummy (mean predictor), Linear (OLS, Ridge $\alpha = 1$, Lasso $\alpha = 0.001$ with `StandardScaler`), kNN ($k = 15/35$ uniform and $k = 15$ distance-weighted with `StandardScaler`), Single tree (three depth/leaf settings), Bagged trees (Random Forest and ExtraTrees), Boosting (Gradient Boosting, AdaBoost, and XGBoost), and Kernel SVM (RBF SVR and NuSVR with `StandardScaler`)—were evaluated across the first $10$ development splits ($2$ repeats). Any family within $0.01$ RMSE of the best family advanced.
2. **Phase 5B (Variant Screen):** Twenty-six hyperparameter variants across the three promoted families ($8$ Bagged trees variants with `n_estimators=300`, $9$ Boosting variants, and $9$ Kernel SVM variants with `gamma='scale'`) were evaluated on the same $10$ splits.
3. **Phase 5C (Champion Confirmation):** Under Plan A (one champion per promoted family), the top variant from each promoted family was evaluated across all $25$ development folds.
4. **Phase 6 ($5 \times 5$ Nested Tuning and Parsimony Check):** The three family champions (ExtraTrees, XGBoost, and SVR) underwent $5\text{ outer} \times 5\text{ inner}$ nested cross-validation ($30$ randomized search iterations per outer fold) over hyperparameter grids, derived feature subsets (`base`, `free_total_ratio`, `both_ratios`, `bound_so2`, `acid_balance`, `all_four` for trees; non-collinear subsets for SVR), and `log1p` options (`none`, `top_three`, `all_six` for SVR). Selection required the lowest nested-CV RMSE (with a $0.01$ tie-break favoring ExtraTrees), followed by a parsimony rule retaining the simpler Phase 5C configuration unless nested tuning improved RMSE by at least $0.01$.

### 2.5 Confirmatory Simplification, Diagnostics, and Holdout Protocol (Phase 7)

In Phase 7, the frozen ExtraTrees model was tested against all subsets of the pre-specified Phase 4 simplification candidates (`density`, `fixed acidity`, and guardrail control `free sulfur dioxide`) on the $25$ development folds. Simplification required $\Delta\text{RMSE} \le -0.01$ without worsening MAE. Next, bias–variance behavior was diagnosed via train-versus-validation error gaps, $5$-point learning curves ($n = 680$ to $3,404$), hyperparameter validation curves (`max_features` $\in \{0.3, 0.5, 0.7, 1.0\}$ and `min_samples_leaf` $\in \{1, 2, 3, 5\}$), complexity benchmarks, and permutation importance. Finally, the frozen pipeline was refit on all $4,256$ development rows and evaluated exactly once on the $1,064$ sealed holdout rows.

---

## 3. Results

### 3.1 Population Divergence and Duplicate Leakage Sensitivity (Phases 1–2)

Two-sample Kolmogorov–Smirnov (KS) tests confirmed that red and white wines represent statistically distinct physicochemical populations across every measured attribute (all $p < 10^{-8}$), justifying the inclusion of `is_red` in a pooled model. Red wines exhibited higher chlorides, volatile acidity, sulphates, fixed acidity, and pH, whereas white wines exhibited substantially higher total and free sulfur dioxide and residual sugar. In the Phase 2 sensitivity check, evaluating a $300$-tree Random Forest on raw un-deduplicated data yielded an artificially optimistic $5 \times 2$ CV RMSE of $0.6180 \pm 0.0120$ ($\text{MAE} = 0.4524 \pm 0.0071$, $R^2 = 0.4988 \pm 0.0195$), compared to $0.6894 \pm 0.0087$ ($\text{MAE} = 0.5294 \pm 0.0058$, $R^2 = 0.3858 \pm 0.0153$) after duplicate removal—a $0.0714$ RMSE distortion caused by identical wines spanning training and validation folds.

| Feature / Target | Raw Red Mean | Raw White Mean | KS Statistic ($D$) | Clean Red Medoid | Clean White Medoid |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `chlorides` ($\text{g/dm}^3$) | 0.0875 | 0.0458 | 0.8266 | 0.0840 | 0.0410 |
| `total sulfur dioxide` ($\text{mg/dm}^3$) | 46.4678 | 138.3607 | 0.7778 | 50.0000 | 118.0000 |
| `volatile acidity` ($\text{g/dm}^3$) | 0.5278 | 0.2782 | 0.6615 | 0.6100 | 0.2600 |
| `free sulfur dioxide` ($\text{mg/dm}^3$) | 15.8749 | 35.3081 | 0.5410 | 11.0000 | 38.0000 |
| `sulphates` ($\text{g/dm}^3$) | 0.6581 | 0.4898 | 0.5258 | 0.6100 | 0.5200 |
| `residual sugar` ($\text{g/dm}^3$) | 2.5388 | 6.3914 | 0.4946 | 2.1000 | 7.0000 |
| `density` ($\text{g/cm}^3$) | 0.9967 | 0.9940 | 0.4892 | 0.9972 | 0.9939 |
| `fixed acidity` ($\text{g/dm}^3$) | 8.3196 | 6.8548 | 0.4348 | 8.3000 | 6.8000 |
| `pH` | 3.3111 | 3.1883 | 0.3594 | 3.4000 | 3.2500 |
| `citric acid` ($\text{g/dm}^3$) | 0.2710 | 0.3342 | 0.3175 | 0.3000 | 0.3200 |
| `alcohol` ($\%\text{ vol.}$) | 10.4230 | 10.5143 | 0.0937 | 10.2000 | 10.8000 |
| `quality` (score $3\text{–}9$) | 5.6360 | 5.8779 | 0.1305 | 6.0000 | 6.0000 |

### 3.2 Feature Diagnostics and Candidate Engineering (Phase 4)

In Phase 4, `free_total_ratio` emerged as the cleanest derived candidate, showing a positive correlation with quality ($r = 0.1273$) and low maximum parent correlation ($r = 0.3812$), whereas `sugar_alcohol_ratio` (max parent $r = 0.9901$), `acid_balance` (max parent $r = 0.9918$), and `bound_so2` (max parent $r = 0.9614$) exhibited extreme collinearity with their parent features. Across the $11$ base predictors on development data, two pairs exceeded $|r| > 0.60$: `free sulfur dioxide` vs. `total sulfur dioxide` ($r = 0.717$) and `density` vs. `alcohol` ($r = -0.674$). VIF analysis identified `density` ($\text{VIF} = 14.576$, auxiliary $R^2 = 0.931$) and `residual sugar` ($\text{VIF} = 6.300$, auxiliary $R^2 = 0.841$) as the most collinear predictors. Partial dependence curves on the diagnostic Random Forest confirmed monotonic quality increases with `alcohol` ($5.34 \to 6.59$ across $[9.0, 12.7]\%$), `free sulfur dioxide` ($5.46 \to 5.92$), `sulphates` ($5.67 \to 5.97$), and `residual sugar` ($5.70 \to 5.85$), alongside a sharp quality decline with `volatile acidity` ($6.07 \to 5.49$ across $[0.16, 0.68]\text{ g/dm}^3$).

| Base Feature | Dev Skewness | VIF | Phase 4 Diag. Importance | Phase 7 Final Importance | Phase 4 / Phase 7 Role |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `alcohol` | 0.55 | 4.462 | $0.1876 \pm 0.0089$ | $0.1626 \pm 0.0099$ | Retained (top predictor) |
| `volatile acidity` | 1.51 | 1.995 | $0.0646 \pm 0.0070$ | $0.0642 \pm 0.0087$ | Retained; `log1p` candidate (SVR) |
| `is_red` | — | — | $0.0003 \pm 0.0005$ | $0.0446 \pm 0.0065$ | Retained (regime indicator) |
| `free sulfur dioxide` | 1.54 | 2.106 | $0.0541 \pm 0.0037$ | $0.0418 \pm 0.0015$ | Phase 7 guardrail (keep by default) |
| `sulphates` | 1.81 | 1.548 | $0.0294 \pm 0.0020$ | $0.0207 \pm 0.0009$ | Retained; `log1p` candidate (SVR) |
| `total sulfur dioxide` | 0.09 | 2.911 | $0.0164 \pm 0.0022$ | $0.0171 \pm 0.0033$ | Retained |
| `density` | 0.76 | 14.576 | $0.0039 \pm 0.0010$ | $0.0139 \pm 0.0038$ | Phase 7 primary drop candidate |
| `chlorides` | 5.39 | 1.632 | $0.0121 \pm 0.0056$ | $0.0125 \pm 0.0047$ | Retained; `log1p` candidate (SVR) |
| `residual sugar` | 1.78 | 6.300 | $0.0099 \pm 0.0026$ | $0.0119 \pm 0.0033$ | Retained; `log1p` candidate (SVR) |
| `citric acid` | 0.39 | 1.682 | $0.0085 \pm 0.0022$ | $0.0087 \pm 0.0026$ | Retained |
| `pH` | 0.37 | 2.453 | $0.0091 \pm 0.0025$ | $0.0085 \pm 0.0029$ | Retained |
| `fixed acidity` | 1.60 | 4.653 | $0.0053 \pm 0.0012$ | $0.0059 \pm 0.0025$ | Phase 7 primary drop candidate |

### 3.3 Model Family Screening and Variant Refinement (Phase 5)

In Phase 5A ($10$ splits), Bagged trees (`ET leaf=1`, $\text{RMSE} = 0.6926 \pm 0.0123$), Kernel SVM (`NuSVR nu=.5 C=3`, $\text{RMSE} = 0.7010 \pm 0.0114$, $\Delta = +0.0084$), and Boosting (`XGB 300 lr=.05 d=3`, $\text{RMSE} = 0.7012 \pm 0.0081$, $\Delta = +0.0086$) fell within the frozen $0.01$ promotion band and advanced to Phase 5B. By contrast, kNN ($0.7153$), Linear ($0.7365$), Single tree ($0.7595$), and Dummy ($0.8823$) were eliminated. Across the $26$ Phase 5B variants, subsampling features at each split (`max_features=0.5`) improved unpruned ExtraTrees from $0.6926$ to $0.6880 \pm 0.0091$, outperforming Random Forest (`RF leaf=1 mf=0.5`, $0.6918$), `SVR C=1 eps=.1` ($0.7008$), and `XGB 300 lr=.05 d=3` ($0.7012$). Full $25$-fold confirmation in Phase 5C verified ExtraTrees (`ET leaf=1 mf=0.5`) as the clear leader at $0.6880 \pm 0.0100$ RMSE.

| Stage & Model Family | Best Configuration | Folds | RMSE Mean ± SD | MAE Mean | $R^2$ Mean | Disposition |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| 5A — Bagged trees | `ET leaf=1` | 10 | $0.6926 \pm 0.0123$ | 0.5267 | 0.3836 | Promoted ($\Delta = 0.0000$) |
| 5A — Kernel SVM | `NuSVR nu=.5 C=3` | 10 | $0.7010 \pm 0.0114$ | 0.5554 | 0.3685 | Promoted ($\Delta = +0.0084$) |
| 5A — Boosting | `XGB 300 lr=.05 d=3` | 10 | $0.7012 \pm 0.0081$ | 0.5408 | 0.3682 | Promoted ($\Delta = +0.0086$) |
| 5A — kNN | `k=15 distance` | 10 | $0.7153 \pm 0.0088$ | 0.5516 | 0.3427 | Dropped ($\Delta = +0.0227$) |
| 5A — Linear | `Lasso alpha=0.001` | 10 | $0.7365 \pm 0.0110$ | 0.5659 | 0.3031 | Dropped ($\Delta = +0.0439$) |
| 5A — Single tree | `depth=6 leaf=5` | 10 | $0.7595 \pm 0.0184$ | 0.5858 | 0.2585 | Dropped ($\Delta = +0.0669$) |
| 5A — Dummy | `mean` | 10 | $0.8823 \pm 0.0062$ | 0.6957 | 0.0000 | Reference baseline |
| **5C — Bagged trees** | **`ET leaf=1 mf=0.5`** | **25** | **$0.6880 \pm 0.0100$** | **0.5252** | **0.3919** | **5C Champion (#1)** |
| 5C — Boosting | `XGB 300 lr=.05 d=3` | 25 | $0.7000 \pm 0.0103$ | 0.5395 | 0.3705 | 5C Champion ($\Delta = +0.0120$) |
| 5C — Kernel SVM | `SVR C=1 eps=.1` | 25 | $0.7015 \pm 0.0115$ | 0.5317 | 0.3677 | 5C Champion ($\Delta = +0.0135$) |

### 3.4 Nested Hyperparameter Tuning and Parsimony Filtering (Phase 6)

In Phase 6, $5 \times 5$ nested cross-validation confirmed ExtraTrees as the top-performing model family (outer CV $\text{RMSE} = 0.6851 \pm 0.0098$, $\text{MAE} = 0.5261$, $R^2 = 0.3969$), outperforming tuned SVR ($0.7001 \pm 0.0118$, $\Delta = +0.0149$) and tuned XGBoost ($0.7008 \pm 0.0095$, $\Delta = +0.0157$). Diagnostic feature-set sweeps on the $25$ development folds showed that adding derived features yielded negligible improvements ($-0.0024$ RMSE for ExtraTrees with `free_total_ratio`; $-0.0018$ RMSE for XGBoost with `bound_so2`; $0.0000$ for SVR on `base`), while applying `log1p` to all six skewed predictors improved SVR from $0.7026$ to $0.6981$ ($-0.0045$ RMSE) without closing the gap to ExtraTrees. Because nested-tuned ExtraTrees ($0.6851$) improved over the Phase 5C champion ($0.6880$) by only $0.0029$ RMSE—well below the $0.01$ parsimony requirement—the simpler Phase 5C ExtraTrees configuration on `base11+is_red` with no derived features and no transformations was retained and frozen.

### 3.5 Feature Simplification Ablation and Bias–Variance Diagnostics (Phase 7)

Evaluating all eight ablation combinations of `density`, `fixed acidity`, and guardrail `free sulfur dioxide` across the $25$ development folds confirmed that none met the $\Delta\text{RMSE} \le -0.01$ simplification threshold. Dropping `density` reduced RMSE by only $-0.0016$ ($0.6864$ vs. $0.6880$), dropping `fixed acidity` slightly degraded RMSE ($+0.0001$), and removing guardrail `free sulfur dioxide` degraded RMSE by $+0.0156$ (to $0.7036$). Accordingly, all $12$ features were preserved.

| Ablation Candidate | Features | 25-Fold RMSE ± SD | 25-Fold MAE | $\Delta$RMSE vs. Full | $\Delta$MAE vs. Full | Outcome |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| Drop `density` | 11 | $0.6864 \pm 0.0098$ | 0.5247 | $-0.0016$ | $-0.0004$ | Rejected ($< 0.01$ gain) |
| **Full (`base11+is_red`)** | **12** | **$0.6880 \pm 0.0100$** | **0.5252** | **$0.0000$** | **$0.0000$** | **Selected (default)** |
| Drop `fixed acidity` | 11 | $0.6881 \pm 0.0104$ | 0.5260 | $+0.0001$ | $+0.0008$ | Rejected (worse) |
| Drop `density` + `fixed acidity` | 10 | $0.6888 \pm 0.0108$ | 0.5270 | $+0.0008$ | $+0.0018$ | Rejected (worse) |
| Drop `free sulfur dioxide` | 11 | $0.7036 \pm 0.0120$ | 0.5347 | $+0.0156$ | $+0.0096$ | Guardrail confirmed |
| Drop `density` + `free SO2` | 10 | $0.7046 \pm 0.0115$ | 0.5360 | $+0.0166$ | $+0.0108$ | Guardrail confirmed |
| Drop all three candidates | 9 | $0.7052 \pm 0.0122$ | 0.5370 | $+0.0172$ | $+0.0118$ | Guardrail confirmed |
| Drop `fixed acidity` + `free SO2` | 10 | $0.7065 \pm 0.0125$ | 0.5368 | $+0.0185$ | $+0.0116$ | Guardrail confirmed |

Bias–variance diagnostics demonstrated that while unpruned ExtraTrees achieves exact interpolation on training folds (training $\text{RMSE} = 0.0000$, $\text{MAE} = 0.0000$, $R^2 = 1.0000$ vs. validation $\text{RMSE} = 0.6880$, $\text{MAE} = 0.5252$, $R^2 = 0.3919$), this gap reflects benign ensemble variance averaging rather than harmful overfitting. Specifically, the learning curve decreased monotonically from $0.7274 \pm 0.0070$ RMSE at $n = 680$, to $0.7100 \pm 0.0093$ at $n = 1,361$, $0.7046 \pm 0.0067$ at $n = 2,042$, $0.6979 \pm 0.0052$ at $n = 2,723$, and $0.6904 \pm 0.0076$ at $n = 3,404$. Validation curves confirmed that `max_features=0.5` achieved the lowest validation RMSE ($0.6914 \pm 0.0075$ vs. $0.6923$ at $0.3$, $0.6932$ at $0.7$, and $0.6944$ at $1.0$) and that `min_samples_leaf=1` ($0.6914$) outperformed pruned leaf thresholds ($0.6915$ at `leaf=2`, $0.6957$ at `leaf=3`, and $0.7013$ at `leaf=5`, where training RMSE rose to $0.5485$ due to increased bias). Final permutation importance on the frozen ExtraTrees pipeline ranked `alcohol` ($0.1626 \pm 0.0099$), `volatile acidity` ($0.0642 \pm 0.0087$), `is_red` ($0.0446 \pm 0.0065$), and `free sulfur dioxide` ($0.0418 \pm 0.0015$) as the dominant predictors.

### 3.6 Final Sealed Holdout Evaluation (Phase 7)

When evaluated once on the $1,064$ sealed holdout records, the frozen ExtraTrees model achieved an overall RMSE of $0.6646$, MAE of $0.5112$, $R^2$ of $0.4151$, and near-zero global bias of $+0.0011$ (residual standard deviation $= 0.6645$), improving upon $25$-fold development CV by $-0.0234$ RMSE, $-0.0140$ MAE, and $+0.0232$ $R^2$. Subgroup analysis across wine types showed strong accuracy for both red wines ($n = 271$; $\text{RMSE} = 0.6206$, $\text{MAE} = 0.4691$, $R^2 = 0.4268$) and white wines ($n = 793$; $\text{RMSE} = 0.6789$, $\text{MAE} = 0.5255$, $R^2 = 0.4004$). Across quality bands, errors were smallest in the dense central grades (`quality = 6`: $n = 465$, $\text{RMSE} = 0.4454$, $\text{bias} = -0.1037$; `quality = 5`: $n = 350$, $\text{RMSE} = 0.5426$, $\text{bias} = +0.4100$), whereas sparse tail grades exhibited symmetric regression-to-the-mean shrinkage (`quality = 3–4`: $n = 48$, $\text{RMSE} = 1.4418$, $\text{bias} = +1.3616$; `quality = 8–9`: $n = 30$, $\text{RMSE} = 1.5339$, $\text{bias} = -1.4829$).

| Evaluation Partition / Subgroup | Sample Size ($n$) | RMSE | MAE | $R^2$ | Mean Bias (Pred − Actual) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Train (mean across 25 CV folds) | 4,256 | 0.0000 | 0.0000 | 1.0000 | 0.0000 |
| 25-Fold Development CV | 4,256 | 0.6880 | 0.5252 | 0.3919 | — |
| **Holdout (Overall Test Set)** | **1,064** | **0.6646** | **0.5112** | **0.4151** | **$+0.0011$** |
| Holdout — Red Wine | 271 | 0.6206 | 0.4691 | 0.4268 | — |
| Holdout — White Wine | 793 | 0.6789 | 0.5255 | 0.4004 | — |
| Holdout — Quality Band 3–4 | 48 | 1.4418 | 1.3616 | — | $+1.3616$ |
| Holdout — Quality Band 5 | 350 | 0.5426 | 0.4298 | — | $+0.4100$ |
| Holdout — Quality Band 6 | 465 | 0.4454 | 0.3593 | — | $-0.1037$ |
| Holdout — Quality Band 7 | 171 | 0.7808 | 0.6815 | — | $-0.6723$ |
| Holdout — Quality Band 8–9 | 30 | 1.5339 | 1.4829 | — | $-1.4829$ |

---

## 4. Discussion

### 4.1 Impact of Methodological Discipline and Parsimony Governance

Three structural safeguards proved decisive in producing a reliable, reproducible model. First, deduplicating the *Vinho Verde* records in Phase 2 prevented a $0.0714$ RMSE leakage illusion caused by repeated tasting records appearing across cross-validation folds. Second, locking the $20\%$ holdout set in Phase 3 before examining feature correlations or model rankings eliminated selection bias, evidenced by the fact that holdout RMSE ($0.6646$) was slightly better than—rather than degraded relative to—the $25$-fold development CV estimate ($0.6880$). Third, enforcing the $0.01$ RMSE parsimony rule in Phases 6 and 7 prevented unnecessary pipeline bloat: neither nested hyperparameter tuning ($-0.0029$ RMSE) nor derived chemical ratios ($-0.0024$ RMSE) nor dropping collinear `density` ($-0.0016$ RMSE) yielded meaningful generalization gains, allowing the production pipeline to operate directly on the $12$ raw inputs without feature transformations.

### 4.2 Why Extremely Randomized Trees Outperformed Boosting and Kernel Methods

Sensory wine ratings contain substantial irreducible human judgment noise alongside non-linear chemical interactions. Sequential boosting algorithms (XGBoost, Gradient Boosting) iteratively fit residuals and risk chasing noisy target fluctuations unless heavily regularized, whereas ExtraTrees injects randomized split thresholds across subsampled feature sets (`max_features=0.5`) and averages $300$ full-depth trees (`min_samples_leaf=1`). This decorrelates individual tree errors, achieving superior variance reduction without introducing leaf-pruning bias—a mechanism directly corroborated by the Phase 7 validation curves, where increasing `min_samples_leaf` from $1$ to $5$ monotonically worsened validation RMSE from $0.6914$ to $0.7013$. Moreover, the monotonic improvement in the learning curve up to full training size ($n = 3,404$) indicates that predictive accuracy is bounded primarily by sample density and unmeasured sensory factors rather than model capacity.

### 4.3 Oenological Interpretation and Operational Limitations

The final permutation importance ranking aligns closely with oenological chemistry: ethanol content (`alcohol`, $0.1626$) is the primary positive driver of perceived body and quality; acetic spoilage (`volatile acidity`, $0.0642$) is the primary negative driver; wine style (`is_red`, $0.0446$) partitions distinct red and white chemical regimes; and molecular antimicrobial/antioxidant protection (`free sulfur dioxide`, $0.0418$) preserves freshness. Notably, while `density` exhibited high linear multicollinearity with `alcohol` and `residual sugar` ($\text{VIF} = 14.58$), retaining all $12$ predictors preserved slightly higher stability across folds without harming tree-ensemble inference.

Two practical limitations govern deployment in the Enolyze application. First, because $82.8\%$ of deduplicated wines fall within quality grades $5$, $6$, and $7$, squared-error minimization naturally pulls predictions toward the conditional mean ($5.62$ for red, $5.86$ for white), resulting in systematic under-prediction of rare exceptional wines (`quality = 8–9`, $\text{bias} = -1.48$) and over-prediction of rare defective wines (`quality = 3–4`, $\text{bias} = +1.36$). Second, because the *Vinho Verde* dataset lacks viticultural metadata (grape varietal, vintage climate, oak aging, and fermentation yeast strain), approximately $58.5\%$ of total sensory variance remains unexplained (holdout $R^2 = 0.4151$). Within the calibrated feature bounds stored in `artifacts/baselines.json`, however, the frozen ExtraTrees pipeline provides an unbiased (global bias $= +0.0011$), well-regularized estimator suitable for interactive chemical sensitivity exploration.
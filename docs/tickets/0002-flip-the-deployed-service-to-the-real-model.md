---
id: 2
title: Flip the deployed service to the real model
status: blocked
blocks: []
---
# Flip the deployed service to the real model

**Why.** A demo on the surrogate proves the plumbing, not the project.

**Does.** `MOCK_MODE=0` in Railway, with `artifacts/model.joblib`,
`model_meta.json`, and `baselines.json` committed and the About panel reporting the
real RMSE, dataset, and model version.

**Done when.**

- [ ] `/api/health` returns `mock: false` and the artifact's `model_version`.
- [ ] `/api/baselines` reports the real `metrics` and `dataset`.
- [ ] The `mock model` badge is gone from the UI.
- [ ] `ml/README.md` reproduces the shipped metrics on a clean machine (spec §10.8).

**Verify.** `curl -s https://<domain>/api/health` and compare `model_meta.json`.

**Blocked by.** Ticket 0001, plus the model owner's artifacts.

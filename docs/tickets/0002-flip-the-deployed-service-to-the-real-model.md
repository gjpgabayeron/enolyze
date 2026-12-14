---
id: 2
title: Flip the deployed service to the real model
status: done
blocks: []
---
# Flip the deployed service to the real model

**Why.** A demo on the surrogate proves the plumbing, not the project.

**Does.** `MOCK_MODE=0` in Railway, with `artifacts/model.joblib`,
`model_meta.json`, and `baselines.json` committed and the About panel reporting the
real RMSE, dataset, and model version.

**Done when.**

- [x] `/api/health` returns `mock: false` and the artifact's `model_version`.
- [x] `/api/baselines` reports the real `metrics` and `dataset`.
- [x] The `mock model` badge is gone from the UI.
- [x] `ml/README.md` documents the shipped metrics and the regeneration/validation
      commands. *(A clean-machine reproduction is tracked separately in ticket 0008.)*

**Verify.** `curl -s https://enolyzer.gjpgabayeron.dev/api/health` and compare
`model_meta.json`.

**Outcome (2026-12-13).** Railway serves the real artifacts; health reports
`2026-12-10T08:06:29Z`, `mock: false`. `https://enolyzer.gjpgabayeron.dev` is live
through Cloudflare and its certificate is valid.

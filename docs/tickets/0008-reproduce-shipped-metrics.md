---
id: 8
title: Reproduce the shipped model metrics on a clean machine
status: ready
blocks: []
---
# Reproduce the shipped model metrics on a clean machine

**Why.** Ticket 0002 shipped the real artifacts, but its clean-machine check was not
performed before the deployment. The README reports the holdout numbers; a fresh
checkout should be able to regenerate or validate them from the committed data.

**Does.** Runs the documented `ml/` regenerate and validate commands from a clean
checkout and compares the resulting metrics with `artifacts/model_meta.json` and
`ml/README.md`.

**Done when.**

- [ ] A clean checkout runs `python -m ml.export_handoff_artifacts` from the
      committed CSVs, without downloading the dataset again.
- [ ] The regenerated holdout metrics match `0.6646 / 0.5112 / 0.4151` (RMSE / MAE / R²)
      and `trained_rows = 5320`.
- [ ] `python ml/validate_handoff.py` passes against the regenerated artifacts.

**Verify.** `python ml/validate_handoff.py` and compare `artifacts/model_meta.json`
with the values above.

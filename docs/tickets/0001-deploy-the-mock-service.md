---
id: 1
title: Deploy the mock service to Railway
status: done
blocks: [2]
---
# Deploy the mock service to Railway

**Why.** Deliverable 4 is a public URL; the image builds but nothing is deployed
(spec `0001-railway-deployment`).

**Does.** A Railway service built from `Dockerfile`, `MOCK_MODE=1`, healthcheck green,
public domain serving the SPA at `/` and the API under `/api`.

**Done when.**

- [x] `/api/health` returns a healthy real-model response over the public domain.
      *(Mock-first was skipped because the artifacts landed before the first deploy;
      the response is `mock: false` with the artifact's `model_version`.)*
- [x] `/` returns the SPA with a 200.
- [x] Pushing to `main` triggers a redeploy that passes the healthcheck.
- [x] The URL is in the README and in the submission notes.

**Verify.** `curl -s https://anolyze.gjpgabayeron.dev/api/health`

**Outcome (2026-12-13).** Deployed directly with `MOCK_MODE=0`; see spec 0001's
Outcome. Railway serves `https://enolyze-production.up.railway.app` now; the custom
domain `https://anolyze.gjpgabayeron.dev` resolves once its CNAME and TXT records are
added in Cloudflare.

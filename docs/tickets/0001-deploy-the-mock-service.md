---
id: 1
title: Deploy the mock service to Railway
status: ready
blocks: [2]
---
# Deploy the mock service to Railway

**Why.** Deliverable 4 is a public URL; the image builds but nothing is deployed
(spec `0001-railway-deployment`).

**Does.** A Railway service built from `Dockerfile`, `MOCK_MODE=1`, healthcheck green,
public domain serving the SPA at `/` and the API under `/api`.

**Done when.**

- [ ] `/api/health` returns `mock: true` over the public domain.
- [ ] `/` returns the SPA with a 200.
- [ ] Pushing to `main` triggers a redeploy that passes the healthcheck.
- [ ] The URL is in the README and in the submission notes.

**Verify.** `curl -s https://<domain>/api/health`

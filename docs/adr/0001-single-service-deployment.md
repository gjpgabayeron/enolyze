# One service on Railway, not two

The API and the SPA ship as a single Docker image; FastAPI serves `web/dist` at `/` and
the API under `/api`, deployed as one Railway service.

**Status:** accepted (2026-12-02)

## Considered options

- **Two services** (static SPA + API): idiomatic Vercel/Railway split, independent
  deploys, CDN caching for assets.
- **One service**: one image, one URL, one healthcheck.

## Why one

Two services double the demo failure surface on a deadline: two deploy logs, two
possible outages, and a CORS configuration that has to be correct in an environment
nobody tested. One port also keeps the contract honest — the browser makes same-origin
requests, so `ALLOWED_ORIGINS` is a local-dev concern only and cannot silently break
production. The app is one screen; CDN caching is worth nothing here.

## Consequences

- Any change to the frontend rebuilds the API image. Acceptable at this size.
- `web/dist` must exist in the image; the Dockerfile is the only supported deploy path.
- If the SPA ever needs independent release cadence, this is the decision to revisit.

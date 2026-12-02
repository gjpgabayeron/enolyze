# Deploy the mock service to Railway

| Field | Value |
| --- | --- |
| Status | ready |
| Contract impact | none |
| Touches | docs, ci |
| ADR | ADR-0001 (one service) |
| Tickets | 0001, 0002 |

## Problem

The course requires a public URL the instructor can open (deliverable 4). The image
builds in CI and serves the SPA and the API from one process, but nothing is deployed,
so there is no link to submit and no rehearsal before demo week.

## Scope

- **In:** one Railway service built from the repo's `Dockerfile`, healthcheck on
  `/api/health`, a generated public domain, `MOCK_MODE=1` until real artifacts exist.
- **Out:** the fitted model, a custom domain, a second environment, CI-driven deploys
  beyond "push to `main`".

## Interface

None. The deployed response shape is the same contract the tests already pin.

## Verification

```bash
curl -s https://<domain>/api/health   # {"status":"ok",...,"mock":true}
curl -s -o /dev/null -w "%{http_code}\n" https://<domain>/   # 200, SPA
```

Then push an empty commit and confirm Railway redeploys from `main`.

## Risks

- **A deployed mock read as a result.** The UI badges `mock model` and the About panel
  says the numbers are placeholders; ticket 0002 removes the risk entirely.
- **Hobby-plan credit exhaustion mid-demo.** Watch usage; the service is idle-cost only.

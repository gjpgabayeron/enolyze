# Frontend types are generated from OpenAPI, not from the JSON Schemas

`openapi.json` (produced by FastAPI from `app/schemas.py`) is the source for
`web/src/api/schema.d.ts` via `openapi-typescript`; the `schemas/*.schema.json` files
exist only as contract-test fixtures.

**Status:** accepted (2026-12-02)

## Considered options

- **`json-schema-to-typescript`** against the committed response schemas: matches the
  spec's wording ("committed JSON Schemas") and yields clean body types.
- **`openapi-typescript`** against `openapi.json`: one artefact already contains every
  request and response, plus paths and status codes.

## Why OpenAPI

Generating from the response schemas only types the success body; error payloads,
request bodies, and path literals would still be hand-written, and hand-written types
are exactly what drifts. One committed `openapi.json` covers both sides, and FastAPI
already emits it for its own docs page, so there is no second file to maintain.

## Consequences

- Pydantic's `dict[str, Any]` becomes `{ [key: string]: unknown }` in the client, so
  the 11-key request map is not type-enforced. Runtime validation remains
  server-side and returns the frozen error codes; that is the real guarantee.
- CI regenerates the types and fails on a diff, so the committed `.d.ts` cannot lag
  the contract.
- TypeScript is pinned to 5.x: `openapi-typescript` depends on the TypeScript compiler
  API, which the native TS 7 port no longer exposes.

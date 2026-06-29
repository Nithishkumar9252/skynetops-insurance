---
name: Contract-first path matching (api-spec ↔ backend routes)
description: Backend Express route paths must exactly match openapi.yaml paths or the generated frontend hooks 404 silently.
---

# Contract-first path matching

In this repo the frontend calls generated TanStack Query hooks whose request URLs come
straight from `lib/api-spec/openapi.yaml` (via Orval into `lib/api-client-react/src/generated/`).
The Express handlers in `artifacts/api-server/src/routes/*.ts` must register the **exact same
paths** as the spec.

**Why:** A mismatch is invisible to TypeScript — both sides typecheck fine. It surfaces only
at runtime as a 404 (e.g. a UI section stuck on skeleton loaders, blank console 404s). This
bit us when backend used `/ops/service-health`, `/ops/scale-claim-search`, `/ai/recommend/*`
but the spec/generated hooks used `/health/services`, `/ops/claim-search/scale`,
`/ai/recommendation/*`.

**How to apply:** Treat `openapi.yaml` as the source of truth. When adding/changing an endpoint:
edit the spec, run `pnpm --filter @workspace/api-spec run codegen`, then make the handler path
match the spec path. To audit drift: diff generated `return \`/api/...\`` URLs against
`router.<verb>("...")` paths across all route files.

# InsuranceSuite Demo Portal

A Guidewire-inspired, original full-stack insurance operations demo: customers, policies (quote→bind→issue→renew lifecycle), and claims (FNOL→adjusting→reserve→payment→close), plus a centerpiece AI/Ops outage simulation where the claim-search service can be "scaled to 0" (returns HTTP 503) and recovered via an AI recommendation + human approval.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- Frontend + API run via Replit workflows: `artifacts/insurance-portal: web` and `artifacts/api-server: API Server`
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/scripts run seed` — seed demo data (10 customers/policies/claims, 5 adjusters)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, TanStack Query, shadcn/ui, wouter, recharts (deep navy/slate theme)
- API: Express 5, organized as logical microservices
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- DB schema (source of truth): `lib/db/src/schema/*.ts` (customers, policies, claims, claim_notes, claim_documents, adjusters)
- API contract (source of truth): `lib/api-spec/openapi.yaml` → generates hooks/schemas into `lib/api-client-react/src/generated/`
- Backend routes: `artifacts/api-server/src/routes/*.ts` (registered in `routes/index.ts`)
- Outage simulation state/logic: `artifacts/api-server/src/lib/ops.ts`
- Seed data: `scripts/src/seed.ts`
- Frontend pages: `artifacts/insurance-portal/src/pages/*.tsx`; layout/theme in `src/components/layout.tsx`
- AKS deployment kit: `deploy/` (docker/, docker-compose.yml, k8s/, README-AKS.md) + `.github/workflows/build-and-deploy-aks.yml`

## Architecture decisions

- Logical microservices: six services (api-gateway, customer, policy, claim, claim-search, ai-recommendation) run in one Express process locally; in AKS each is its own Deployment+Service path-routed via Ingress, all from one shared image differentiated by `SERVICE_NAME`.
- Outage simulation: an in-memory replica counter in `lib/ops.ts` gates `/api/claim-search`; 0 replicas → 503 with an exact AI/Ops message. On AKS this maps to a real `kubectl scale claim-search-service --replicas=0` (empty Service endpoints → Ingress 503).
- Contract-first: routes must match `openapi.yaml` paths exactly so generated frontend hooks resolve. Backend handler paths are the contract's paths (e.g. `/health/services`, `/ops/claim-search/scale`, `/ai/recommendation/*`).

## Product

Console for insurance ops: dashboard KPIs, customer management, full policy lifecycle with endorsements, claim handling (notes/reserves/payments/adjuster assignment), claim search, reports (charts), and the AI/Ops simulation page that drives the outage + recovery demo.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Backend route paths MUST match `openapi.yaml` exactly — the frontend uses generated hooks whose URLs come from the spec. A path mismatch yields silent 404s (not type errors). When adding/changing endpoints, change the spec, run codegen, and match the handler path.
- Workflow names are `artifacts/api-server: API Server` and `artifacts/insurance-portal: web`.
- For curl, always go through the proxy at `localhost:80/api/...`, never service ports.
- Re-run the seed script to reset state after mutating demo data during testing.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details

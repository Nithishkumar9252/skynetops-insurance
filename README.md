# InsuranceSuite Demo Portal

An original, Guidewire-inspired insurance operations demo. It models the core of
a PolicyCenter / ClaimCenter workflow — customers, policies (full quote → bind →
issue → renew lifecycle), and claims (FNOL → adjusting → reserve → payment →
close) — behind a React console, served by an Express backend organized as a set
of logical microservices on top of PostgreSQL.

The headline feature is an **AI/Ops outage simulation**: the claim-search service
can be "scaled to 0", causing claim search to fail with HTTP 503 while the rest
of the platform stays healthy. An AI/Ops recommendation engine detects the
outage and proposes a remediation that a human approves to restore service —
the same flow you would run on AKS with `kubectl scale`.

> This project contains no proprietary Guidewire assets, code, or branding. It is
> an independent demo that borrows only the general shape of insurance software.

## Architecture

| Layer | Tech |
|-------|------|
| Frontend | React + Vite, TanStack Query, shadcn/ui (deep navy/slate theme) |
| Backend | Express 5, organized as logical microservices |
| Database | PostgreSQL + Drizzle ORM |
| Contracts | OpenAPI → generated Zod schemas + React Query hooks (Orval) |
| Monorepo | pnpm workspaces |

### Logical microservices

The backend exposes six logical services. Locally they run in one Express process;
in the AKS kit each is its own Deployment fronted by path-based Ingress routing.

| Service | Responsibility | Path |
|---------|----------------|------|
| api-gateway | Health, ops status, dashboard, adjusters | `/api`, `/api/healthz`, `/api/ops/*`, `/api/dashboard/*` |
| customer-service | Customer CRUD | `/api/customers` |
| policy-service | Policy lifecycle + endorsements | `/api/policies` |
| claim-service | Claim lifecycle, notes, reserves, payments | `/api/claims` |
| claim-search-service | Claim search (the outage target) | `/api/claim-search` |
| ai-recommendation-service | AI/Ops recommendations | `/api/ai/recommend/*` |

## Running locally (Replit)

The app runs via Replit workflows:

- **web** (`artifacts/insurance-portal`) — the React frontend at `/`
- **API Server** (`artifacts/api-server`) — the Express backend at `/api`

Useful commands:

```bash
# Push the database schema (dev)
pnpm --filter @workspace/db run push

# Seed realistic demo data (10 customers, 10 policies, 10 claims, 5 adjusters)
pnpm --filter @workspace/scripts run seed

# Regenerate API hooks + Zod schemas from the OpenAPI spec
pnpm --filter @workspace/api-spec run codegen

# Typecheck everything
pnpm run typecheck
```

Required env: `DATABASE_URL` (Postgres connection string).

## The outage demo

1. Open the **AI/Ops Sim** page.
2. Click **Scale claim-search to 0**. The service-health grid turns the
   claim-search-service red; every `/api/claim-search` request now returns 503.
3. Open **Claim Search** — it shows the outage banner:
   *"Claim Search API is currently unavailable. AI/Ops recommendation: validate
   claim-search-service pod health and restore service replicas."*
4. Back on **AI/Ops Sim**, click **Get AI Recommendation**. The engine returns a
   high-confidence recommendation to scale claim-search from 0 → 1, with the exact
   `kubectl scale` command and a human-approval gate.
5. Click **Approve** — the service is restored and claim search works again.

Locally this is driven by an in-memory replica toggle. On AKS the identical
behavior is produced by really scaling the `claim-search-service` Deployment,
because an empty Service (0 endpoints) makes the Ingress return 503.

## Deploying to Azure Kubernetes Service (AKS)

The complete container + Kubernetes kit lives in [`deploy/`](deploy/). See
[`deploy/README-AKS.md`](deploy/README-AKS.md) for the full walkthrough:
per-service Dockerfiles, `docker-compose.yml`, the `k8s/` manifests (namespace
`insurance-demo`), and the GitHub Actions pipeline
([`.github/workflows/build-and-deploy-aks.yml`](.github/workflows/build-and-deploy-aks.yml)).

## Pushing to GitHub

This Replit workspace is not connected to a remote repository. To publish it:

```bash
# 1. Create an EMPTY repo on GitHub (no README/license), e.g. insurance-suite-demo.

# 2. From the workspace shell:
git init                       # if not already a repo
git add .
git commit -m "InsuranceSuite Demo Portal: full-stack app + AKS kit"
git branch -M main
git remote add origin https://github.com/<your-username>/insurance-suite-demo.git
git push -u origin main
```

If you use SSH, swap the remote URL for
`git@github.com:<your-username>/insurance-suite-demo.git`. After pushing, add the
repository secrets listed in the workflow file to enable the AKS pipeline.

# InsuranceSuite Demo Portal — AKS Deployment Kit

This directory contains everything needed to containerize the demo and run it on
Azure Kubernetes Service (AKS) in the `insurance-demo` namespace, including the
**scale claim-search to 0** outage demo as a *real* Kubernetes operation.

```
deploy/
├── docker/
│   ├── Dockerfile.base                     # Shared API build (all backend services)
│   ├── Dockerfile.api-gateway              # Per-service images (extend the base)
│   ├── Dockerfile.customer-service
│   ├── Dockerfile.policy-service
│   ├── Dockerfile.claim-service
│   ├── Dockerfile.claim-search-service
│   ├── Dockerfile.ai-recommendation-service
│   ├── Dockerfile.web                      # React frontend (nginx)
│   └── nginx.conf
├── docker-compose.yml                      # Local multi-container topology
├── k8s/
│   ├── 00-namespace.yaml
│   ├── 01-configmap.yaml
│   ├── 02-secret.example.yaml              # Copy to 02-secret.yaml (gitignored)
│   ├── 03-postgres.yaml                    # Demo Postgres (swap for Azure DB in prod)
│   ├── 04-backend-services.yaml            # 6 Deployments + Services
│   ├── 05-web.yaml
│   ├── 06-ingress.yaml                     # Path-based routing
│   ├── 07-hpa.yaml
│   └── kustomization.yaml
└── README-AKS.md
```

## Image model

All six backend microservices run from **one** image built by `Dockerfile.base`.
Each per-service Dockerfile is a thin layer that sets `SERVICE_NAME`, so you pay
the build cost once and get six independently deployable, independently scalable
service images. The frontend is a separate nginx image.

What makes them "microservices" in the cluster is the topology, not separate
codebases: each is its own **Deployment + Service**, and the **Ingress** routes
each path prefix to the matching Service.

## Local: docker-compose

```bash
# From the repo root — build the shared base image first
docker build -f deploy/docker/Dockerfile.base -t insurance-demo/api-base:latest .

# Bring up Postgres, all six services, and the web frontend
docker compose -f deploy/docker-compose.yml up --build

# App:  http://localhost:8080
# API:  http://localhost:8080/api/healthz
```

Seed the database once it is up (run from the repo root with `DATABASE_URL`
pointing at the compose Postgres, e.g. `postgres://insurance:insurance@localhost:5432/insurance`):

```bash
pnpm --filter @workspace/db run push
pnpm --filter @workspace/scripts run seed
```

Outage demo with compose (real, not simulated):

```bash
docker compose -f deploy/docker-compose.yml stop claim-search-service
# /api/claim-search now returns errors; the AI/Ops page recommends restoring it
docker compose -f deploy/docker-compose.yml start claim-search-service
```

## Prerequisites for AKS

- An AKS cluster with the **NGINX ingress controller** (the application routing
  add-on, or `ingress-nginx`) and **metrics-server** (default on AKS, needed for
  HPAs).
- An **Azure Container Registry** attached to the cluster
  (`az aks update --attach-acr <acr>`).
- `kubectl` and `az` CLIs authenticated to the cluster.

## Manual deploy

```bash
# 1. Build + push images (replace ACR + tag)
export ACR=myregistry.azurecr.io
export IMAGE_TAG=$(git rev-parse --short HEAD)
az acr login --name myregistry

docker build -f deploy/docker/Dockerfile.base -t insurance-demo/api-base:$IMAGE_TAG .
for svc in api-gateway customer-service policy-service claim-service \
           claim-search-service ai-recommendation-service; do
  docker build -f deploy/docker/Dockerfile.$svc \
    --build-arg BASE_IMAGE=insurance-demo/api-base:$IMAGE_TAG \
    -t $ACR/insurance-demo/$svc:$IMAGE_TAG .
  docker push $ACR/insurance-demo/$svc:$IMAGE_TAG
done
docker build -f deploy/docker/Dockerfile.web -t $ACR/insurance-demo/web:$IMAGE_TAG .
docker push $ACR/insurance-demo/web:$IMAGE_TAG

# 2. Create the real secret from the template
export DATABASE_URL='postgres://insurance:insurance@postgres:5432/insurance'
envsubst < deploy/k8s/02-secret.example.yaml > deploy/k8s/02-secret.yaml

# 3. Render image placeholders + apply
export ACR_LOGIN_SERVER=$ACR
for f in deploy/k8s/0*.yaml; do
  envsubst '${ACR_LOGIN_SERVER} ${IMAGE_TAG}' < "$f" | kubectl apply -f -
done

# 4. Initialize the schema + seed (one-off, from the repo root, DATABASE_URL
#    pointing at the cluster DB — e.g. via `kubectl port-forward svc/postgres 5432`)
pnpm --filter @workspace/db run push
pnpm --filter @workspace/scripts run seed

# 5. Get the ingress IP
kubectl get ingress insurance-ingress -n insurance-demo
```

## CI/CD

[`.github/workflows/build-and-deploy-aks.yml`](../.github/workflows/build-and-deploy-aks.yml)
builds and pushes all images to ACR and deploys on every push to `main`. Configure
these repository secrets:

| Secret | Description |
|--------|-------------|
| `AZURE_CREDENTIALS` | `az ad sp create-for-rbac --sdk-auth` output |
| `ACR_LOGIN_SERVER` | e.g. `myregistry.azurecr.io` |
| `ACR_NAME` | e.g. `myregistry` |
| `AKS_CLUSTER_NAME` | target cluster name |
| `AKS_RESOURCE_GROUP` | cluster resource group |
| `DATABASE_URL` | Postgres connection string for the deployed app |

## The outage demo on AKS

```bash
# The HPA would scale claim-search back up, so remove it first
kubectl delete hpa claim-search-service-hpa -n insurance-demo

# Scale the service to zero — claim search now returns 503 platform-wide
kubectl scale deployment claim-search-service --replicas=0 -n insurance-demo
kubectl get pods -n insurance-demo -l app=claim-search-service

# In the UI: Claim Search shows the outage banner; AI/Ops Sim recommends recovery.
# Approve the recommendation, or restore manually:
kubectl scale deployment claim-search-service --replicas=1 -n insurance-demo
```

Because the `claim-search-service` Service has no endpoints at 0 replicas, the
Ingress returns `503 Service Unavailable` for `/api/claim-search` while every
other service keeps serving — exactly what the in-app simulation reproduces
locally.

## Production notes

- Replace the in-cluster `03-postgres.yaml` with **Azure Database for
  PostgreSQL** and point `DATABASE_URL` at it.
- Add TLS to the Ingress (cert-manager + Let's Encrypt, or Azure-managed certs).
- The per-service split here shares one image for operational simplicity. To make
  each service serve only its own routes, run the same image with `SERVICE_NAME`
  gating route registration — the code already reads `SERVICE_NAME` at startup.

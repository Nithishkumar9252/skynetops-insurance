import { Router, type IRouter } from "express";
import {
  GetServiceHealthResponse,
  GetOpsStatusResponse,
  ScaleClaimSearchBody,
  ScaleClaimSearchResponse,
} from "@workspace/api-zod";
import {
  NAMESPACE,
  getClaimSearchReplicas,
  setClaimSearchReplicas,
  isClaimSearchAvailable,
} from "../lib/ops";

const router: IRouter = Router();

router.get("/health/services", (_req, res) => {
  const replicas = getClaimSearchReplicas();
  const data = GetServiceHealthResponse.parse([
    { name: "API Gateway", deployment: "api-gateway", status: "healthy", replicas: 1, latencyMs: 12 },
    { name: "Customer Service", deployment: "customer-service", status: "healthy", replicas: 2, latencyMs: 18 },
    { name: "Policy Service", deployment: "policy-service", status: "healthy", replicas: 2, latencyMs: 21 },
    { name: "Claim Service", deployment: "claim-service", status: "healthy", replicas: 2, latencyMs: 24 },
    {
      name: "Claim Search Service",
      deployment: "claim-search-service",
      status: replicas > 0 ? "healthy" : "unhealthy",
      replicas,
      latencyMs: replicas > 0 ? 31 : 0,
    },
    { name: "AI Recommendation Service", deployment: "ai-recommendation-service", status: "healthy", replicas: 1, latencyMs: 42 },
  ]);
  res.json(data);
});

router.get("/ops/status", (_req, res) => {
  const data = GetOpsStatusResponse.parse({
    claimSearchReplicas: getClaimSearchReplicas(),
    claimSearchAvailable: isClaimSearchAvailable(),
    namespace: NAMESPACE,
  });
  res.json(data);
});

router.post("/ops/claim-search/scale", (req, res) => {
  const parsed = ScaleClaimSearchBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "replicas must be a number between 0 and 5" });
    return;
  }
  const replicas = setClaimSearchReplicas(parsed.data.replicas);
  req.log.info({ replicas, namespace: NAMESPACE }, "Scaled claim-search-service");
  const data = ScaleClaimSearchResponse.parse({
    claimSearchReplicas: replicas,
    claimSearchAvailable: replicas > 0,
    namespace: NAMESPACE,
  });
  res.json(data);
});

export default router;

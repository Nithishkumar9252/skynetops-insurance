import { Router, type IRouter } from "express";
import { db, claimsTable, customersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  RecommendForClaimResponse,
  RecommendForOutageResponse,
  ApproveRecommendationBody,
  ApproveRecommendationResponse,
  RejectRecommendationBody,
  RejectRecommendationResponse,
} from "@workspace/api-zod";
import {
  NAMESPACE,
  getClaimSearchReplicas,
  isClaimSearchAvailable,
} from "../lib/ops";

const router: IRouter = Router();

function recId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}`;
}

// Heuristic, fully deterministic "AI" recommendation engine for the demo.
router.post("/ai/recommendation/claim/:claimNumber", async (req, res) => {
  const [claim] = await db
    .select()
    .from(claimsTable)
    .where(eq(claimsTable.claimNumber, req.params.claimNumber));
  if (!claim) {
    res.status(404).json({ error: "Claim not found" });
    return;
  }
  const [customer] = await db
    .select()
    .from(customersTable)
    .where(eq(customersTable.customerId, claim.customerId));
  const name = customer
    ? `${customer.firstName} ${customer.lastName}`
    : claim.customerId;

  const amount = Number(claim.claimAmount);
  const reserve = Number(claim.reserveAmount);

  let recommendedAction: string;
  let reasoning: string;
  let confidence: number;
  let requiresHumanApproval: boolean;

  if (!claim.adjuster) {
    recommendedAction = "Assign a field adjuster and open the claim";
    reasoning = `Claim ${claim.claimNumber} for ${name} (${claim.lossType}) has no adjuster assigned. Triage SLA requires assignment within 24 hours of FNOL.`;
    confidence = 0.92;
    requiresHumanApproval = false;
  } else if (reserve === 0 && amount > 0) {
    recommendedAction = `Set an initial reserve of approximately $${Math.round(amount * 0.8).toLocaleString()}`;
    reasoning = `No reserve is set while the estimated exposure is $${amount.toLocaleString()}. Industry practice is to reserve 70-90% of the estimated indemnity at first review.`;
    confidence = 0.81;
    requiresHumanApproval = true;
  } else if (amount >= 25000) {
    recommendedAction = "Refer to Special Investigations Unit (SIU) for review";
    reasoning = `High-severity ${claim.lossType} claim of $${amount.toLocaleString()} exceeds the $25,000 fast-track threshold and warrants enhanced review before payment.`;
    confidence = 0.74;
    requiresHumanApproval = true;
  } else {
    recommendedAction = "Proceed to settlement and issue payment";
    reasoning = `Claim ${claim.claimNumber} is within fast-track limits with an adjuster assigned and a reserve in place. Documentation supports a clean settlement.`;
    confidence = 0.86;
    requiresHumanApproval = true;
  }

  const data = RecommendForClaimResponse.parse({
    recommendationId: recId("REC-CLM"),
    context: `Claim ${claim.claimNumber} • ${claim.lossType} • status ${claim.status}`,
    recommendedAction,
    confidence,
    reasoning,
    requiresHumanApproval,
    suggestedCommand: null,
  });
  res.json(data);
});

router.post("/ai/recommendation/service-outage", (_req, res) => {
  const replicas = getClaimSearchReplicas();
  const available = isClaimSearchAvailable();

  const data = RecommendForOutageResponse.parse(
    available
      ? {
          recommendationId: recId("REC-OPS"),
          context: `claim-search-service is healthy with ${replicas} replica(s) in namespace ${NAMESPACE}`,
          recommendedAction: "No action required",
          confidence: 0.99,
          reasoning:
            "All probes report the claim-search-service deployment is available and serving traffic. No remediation is needed.",
          requiresHumanApproval: false,
          suggestedCommand: null,
        }
      : {
          recommendationId: recId("REC-OPS"),
          context: `claim-search-service is unavailable (0 replicas) in namespace ${NAMESPACE}`,
          recommendedAction:
            "Scale claim-search-service from 0 to 1 replica to restore service",
          confidence: 0.97,
          reasoning:
            "Health probes show the claim-search-service deployment has been scaled to 0 replicas, causing claim search requests to return HTTP 503. Validate claim-search-service pod health and restore service replicas. This action requires human approval before execution.",
          requiresHumanApproval: true,
          suggestedCommand: `kubectl scale deployment claim-search-service --replicas=1 -n ${NAMESPACE}`,
        },
  );
  res.json(data);
});

router.post("/ai/recommendation/approve", (req, res) => {
  const parsed = ApproveRecommendationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "recommendationId and decision are required" });
    return;
  }
  const data = ApproveRecommendationResponse.parse({
    recommendationId: parsed.data.recommendationId,
    decision: "approved",
    message:
      "Recommendation approved. The remediation action has been queued for execution by AI/Ops.",
    decidedAt: new Date().toISOString(),
  });
  res.json(data);
});

router.post("/ai/recommendation/reject", (req, res) => {
  const parsed = RejectRecommendationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "recommendationId and decision are required" });
    return;
  }
  const data = RejectRecommendationResponse.parse({
    recommendationId: parsed.data.recommendationId,
    decision: "rejected",
    message:
      "Recommendation rejected. No automated action will be taken; please remediate manually if required.",
    decidedAt: new Date().toISOString(),
  });
  res.json(data);
});

export default router;

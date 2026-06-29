import { Router, type IRouter } from "express";
import { db, policiesTable, customersTable, claimsTable } from "@workspace/db";
import { eq, or, ilike, desc, and } from "drizzle-orm";
import {
  CreatePolicyBody,
  UpdatePolicyStatusBody,
  EndorsePolicyBody,
} from "@workspace/api-zod";
import { serializePolicy, serializeClaim } from "../lib/serializers";
import { nextId } from "../lib/ids";

const router: IRouter = Router();

async function customerName(customerId: string): Promise<string | null> {
  const [c] = await db
    .select()
    .from(customersTable)
    .where(eq(customersTable.customerId, customerId));
  return c ? `${c.firstName} ${c.lastName}` : null;
}

// Simple deterministic premium model for the demo.
function computePremium(coverageLimit: number, deductible: number): number {
  const base = 600;
  const limitFactor = coverageLimit * 0.012;
  const deductibleCredit = deductible * 0.15;
  return Math.round(Math.max(350, base + limitFactor - deductibleCredit));
}

router.get("/policies", async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const status = typeof req.query.status === "string" ? req.query.status : "";
  const conditions = [];
  if (q) {
    conditions.push(
      or(
        ilike(policiesTable.policyNumber, `%${q}%`),
        ilike(policiesTable.customerId, `%${q}%`),
        ilike(policiesTable.vehicleMake, `%${q}%`),
        ilike(policiesTable.vehicleModel, `%${q}%`),
      ),
    );
  }
  if (status) conditions.push(eq(policiesTable.status, status));

  const rows = await db
    .select()
    .from(policiesTable)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(policiesTable.id));

  const customers = await db.select().from(customersTable);
  const nameMap = new Map(
    customers.map((c) => [c.customerId, `${c.firstName} ${c.lastName}`]),
  );
  res.json(rows.map((p) => serializePolicy(p, nameMap.get(p.customerId))));
});

router.post("/policies", async (req, res) => {
  const parsed = CreatePolicyBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input" });
    return;
  }
  const name = await customerName(parsed.data.customerId);
  if (!name) {
    res.status(400).json({ error: "Customer does not exist" });
    return;
  }
  const policyNumber = await nextId("policies", "policy_number", "POL");
  const [created] = await db
    .insert(policiesTable)
    .values({
      policyNumber,
      customerId: parsed.data.customerId,
      lineOfBusiness: "Auto",
      effectiveDate: parsed.data.effectiveDate,
      expiryDate: parsed.data.expiryDate,
      premiumAmount: "0",
      deductible: String(parsed.data.deductible),
      status: "Draft",
      vehicleMake: parsed.data.vehicleMake,
      vehicleModel: parsed.data.vehicleModel,
      vehicleYear: parsed.data.vehicleYear,
      vehicleVin: parsed.data.vehicleVin ?? null,
      coverageType: parsed.data.coverageType,
      coverageLimit: String(parsed.data.coverageLimit),
      underwritingNotes: parsed.data.underwritingNotes ?? null,
    })
    .returning();
  res.status(201).json(serializePolicy(created, name));
});

async function getPolicyOr404(policyNumber: string) {
  const [p] = await db
    .select()
    .from(policiesTable)
    .where(eq(policiesTable.policyNumber, policyNumber));
  return p;
}

router.get("/policies/:policyNumber", async (req, res) => {
  const policy = await getPolicyOr404(req.params.policyNumber);
  if (!policy) {
    res.status(404).json({ error: "Policy not found" });
    return;
  }
  const name = await customerName(policy.customerId);
  const claims = await db
    .select()
    .from(claimsTable)
    .where(eq(claimsTable.policyNumber, policy.policyNumber))
    .orderBy(desc(claimsTable.id));
  res.json({
    ...serializePolicy(policy, name),
    claims: claims.map((c) => serializeClaim(c, name)),
  });
});

router.patch("/policies/:policyNumber/status", async (req, res) => {
  const parsed = UpdatePolicyStatusBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid status" });
    return;
  }
  const [updated] = await db
    .update(policiesTable)
    .set({ status: parsed.data.status })
    .where(eq(policiesTable.policyNumber, req.params.policyNumber))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "Policy not found" });
    return;
  }
  res.json(serializePolicy(updated, await customerName(updated.customerId)));
});

async function transition(
  policyNumber: string,
  allowedFrom: string[],
  newStatus: string,
  errorMsg: string,
  mutate?: (p: typeof policiesTable.$inferSelect) => Record<string, unknown>,
): Promise<{ ok: true; policy: typeof policiesTable.$inferSelect } | { ok: false; status: number; error: string }> {
  const policy = await getPolicyOr404(policyNumber);
  if (!policy) return { ok: false, status: 404, error: "Policy not found" };
  if (!allowedFrom.includes(policy.status))
    return { ok: false, status: 400, error: errorMsg };
  const extra = mutate ? mutate(policy) : {};
  const [updated] = await db
    .update(policiesTable)
    .set({ status: newStatus, ...extra })
    .where(eq(policiesTable.policyNumber, policyNumber))
    .returning();
  return { ok: true, policy: updated };
}

async function respond(
  res: import("express").Response,
  result: Awaited<ReturnType<typeof transition>>,
) {
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json(
    serializePolicy(result.policy, await customerName(result.policy.customerId)),
  );
}

router.post("/policies/:policyNumber/quote", async (req, res) => {
  const result = await transition(
    req.params.policyNumber,
    ["Draft", "Quoted"],
    "Quoted",
    "Only draft policies can be quoted",
    (p) => ({
      premiumAmount: String(
        computePremium(Number(p.coverageLimit ?? 0), Number(p.deductible ?? 0)),
      ),
    }),
  );
  await respond(res, result);
});

router.post("/policies/:policyNumber/bind", async (req, res) => {
  const result = await transition(
    req.params.policyNumber,
    ["Quoted"],
    "Bound",
    "Only quoted policies can be bound",
  );
  await respond(res, result);
});

router.post("/policies/:policyNumber/issue", async (req, res) => {
  const result = await transition(
    req.params.policyNumber,
    ["Bound"],
    "Issued",
    "Policy cannot be issued unless it is bound",
  );
  await respond(res, result);
});

router.post("/policies/:policyNumber/renew", async (req, res) => {
  const result = await transition(
    req.params.policyNumber,
    ["Issued", "Active", "Expired", "Renewed"],
    "Renewed",
    "Only issued, active or expired policies can be renewed",
  );
  await respond(res, result);
});

router.post("/policies/:policyNumber/cancel", async (req, res) => {
  const result = await transition(
    req.params.policyNumber,
    ["Draft", "Quoted", "Bound", "Issued", "Active", "Renewed"],
    "Cancelled",
    "Policy is already cancelled or expired",
  );
  await respond(res, result);
});

router.post("/policies/:policyNumber/endorsement", async (req, res) => {
  const parsed = EndorsePolicyBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input" });
    return;
  }
  const policy = await getPolicyOr404(req.params.policyNumber);
  if (!policy) {
    res.status(404).json({ error: "Policy not found" });
    return;
  }
  if (["Cancelled", "Expired"].includes(policy.status)) {
    res.status(400).json({ error: "Cannot endorse a cancelled or expired policy" });
    return;
  }
  const existingNotes = policy.underwritingNotes ?? "";
  const stamp = new Date().toISOString().slice(0, 10);
  const newPremium =
    parsed.data.premiumDelta != null
      ? Number(policy.premiumAmount) + parsed.data.premiumDelta
      : Number(policy.premiumAmount);
  const [updated] = await db
    .update(policiesTable)
    .set({
      premiumAmount: String(Math.max(0, newPremium)),
      coverageLimit:
        parsed.data.coverageLimit != null
          ? String(parsed.data.coverageLimit)
          : policy.coverageLimit,
      deductible:
        parsed.data.deductible != null
          ? String(parsed.data.deductible)
          : policy.deductible,
      underwritingNotes:
        `${existingNotes}\n[Endorsement ${stamp}] ${parsed.data.description}`.trim(),
    })
    .where(eq(policiesTable.policyNumber, req.params.policyNumber))
    .returning();
  res.json(serializePolicy(updated, await customerName(updated.customerId)));
});

export default router;

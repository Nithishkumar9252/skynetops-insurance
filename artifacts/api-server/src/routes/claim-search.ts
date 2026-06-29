import { Router, type IRouter } from "express";
import { db, claimsTable, customersTable } from "@workspace/db";
import { eq, or, ilike, desc, and } from "drizzle-orm";
import { serializeClaim } from "../lib/serializers";
import { isClaimSearchAvailable } from "../lib/ops";

const router: IRouter = Router();

// This router emulates a dedicated, independently scalable claim-search-service.
// When the simulated deployment is scaled to 0 replicas, every endpoint returns
// HTTP 503 so the UI can demonstrate graceful degradation and AI/Ops recovery.
router.use("/claim-search", (_req, res, next) => {
  if (!isClaimSearchAvailable()) {
    res.status(503).json({
      error:
        "Claim Search API is currently unavailable. AI/Ops recommendation: validate claim-search-service pod health and restore service replicas.",
    });
    return;
  }
  next();
});

async function nameMap(): Promise<Map<string, string>> {
  const customers = await db.select().from(customersTable);
  return new Map(
    customers.map((c) => [c.customerId, `${c.firstName} ${c.lastName}`]),
  );
}

router.get("/claim-search", async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const rows = q
    ? await db
        .select()
        .from(claimsTable)
        .where(
          or(
            ilike(claimsTable.claimNumber, `%${q}%`),
            ilike(claimsTable.policyNumber, `%${q}%`),
            ilike(claimsTable.customerId, `%${q}%`),
            ilike(claimsTable.lossType, `%${q}%`),
            ilike(claimsTable.status, `%${q}%`),
            ilike(claimsTable.adjuster, `%${q}%`),
          ),
        )
        .orderBy(desc(claimsTable.id))
    : await db.select().from(claimsTable).orderBy(desc(claimsTable.id));
  const names = await nameMap();
  res.json(rows.map((c) => serializeClaim(c, names.get(c.customerId))));
});

router.get("/claim-search/by-policy/:policyNumber", async (req, res) => {
  const rows = await db
    .select()
    .from(claimsTable)
    .where(eq(claimsTable.policyNumber, req.params.policyNumber))
    .orderBy(desc(claimsTable.id));
  const names = await nameMap();
  res.json(rows.map((c) => serializeClaim(c, names.get(c.customerId))));
});

router.get("/claim-search/by-customer/:customerId", async (req, res) => {
  const rows = await db
    .select()
    .from(claimsTable)
    .where(eq(claimsTable.customerId, req.params.customerId))
    .orderBy(desc(claimsTable.id));
  const names = await nameMap();
  res.json(rows.map((c) => serializeClaim(c, names.get(c.customerId))));
});

router.get("/claim-search/status/:status", async (req, res) => {
  const rows = await db
    .select()
    .from(claimsTable)
    .where(eq(claimsTable.status, req.params.status))
    .orderBy(desc(claimsTable.id));
  const names = await nameMap();
  res.json(rows.map((c) => serializeClaim(c, names.get(c.customerId))));
});

router.get("/claim-search/:claimNumber", async (req, res) => {
  const rows = await db
    .select()
    .from(claimsTable)
    .where(
      and(ilike(claimsTable.claimNumber, `%${req.params.claimNumber}%`)),
    )
    .orderBy(desc(claimsTable.id));
  const names = await nameMap();
  res.json(rows.map((c) => serializeClaim(c, names.get(c.customerId))));
});

export default router;

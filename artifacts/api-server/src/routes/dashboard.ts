import { Router, type IRouter } from "express";
import { db, policiesTable, claimsTable, customersTable } from "@workspace/db";
import { desc } from "drizzle-orm";
import { GetDashboardSummaryResponse } from "@workspace/api-zod";
import { serializePolicy, serializeClaim } from "../lib/serializers";

const router: IRouter = Router();

const ACTIVE_POLICY = ["Issued", "Active", "Renewed"];
const OPEN_CLAIM = ["New", "Open", "Investigating", "Payment Issued"];

router.get("/dashboard/summary", async (_req, res) => {
  const policies = await db
    .select()
    .from(policiesTable)
    .orderBy(desc(policiesTable.id));
  const claims = await db
    .select()
    .from(claimsTable)
    .orderBy(desc(claimsTable.id));
  const customers = await db.select().from(customersTable);
  const nameMap = new Map(
    customers.map((c) => [c.customerId, `${c.firstName} ${c.lastName}`]),
  );

  const activePolicies = policies.filter((p) =>
    ACTIVE_POLICY.includes(p.status),
  );
  const openClaims = claims.filter((c) => OPEN_CLAIM.includes(c.status));
  const claimsPendingDocuments = claims.filter((c) =>
    ["New", "Open"].includes(c.status),
  ).length;
  const totalPremium = activePolicies.reduce(
    (sum, p) => sum + Number(p.premiumAmount),
    0,
  );
  const totalReserve = claims.reduce(
    (sum, c) => sum + Number(c.reserveAmount),
    0,
  );

  const breakdown = (
    rows: Array<{ status: string }>,
  ): Array<{ status: string; count: number }> => {
    const counts = new Map<string, number>();
    for (const r of rows) counts.set(r.status, (counts.get(r.status) ?? 0) + 1);
    return [...counts.entries()].map(([status, count]) => ({ status, count }));
  };

  const data = GetDashboardSummaryResponse.parse({
    activePolicies: activePolicies.length,
    openClaims: openClaims.length,
    claimsPendingDocuments,
    totalPremium,
    totalReserve,
    recentPolicies: policies
      .slice(0, 5)
      .map((p) => serializePolicy(p, nameMap.get(p.customerId))),
    recentClaims: claims
      .slice(0, 5)
      .map((c) => serializeClaim(c, nameMap.get(c.customerId))),
    policyStatusBreakdown: breakdown(policies),
    claimStatusBreakdown: breakdown(claims),
  });
  res.json(data);
});

export default router;

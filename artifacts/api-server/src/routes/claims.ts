import { Router, type IRouter } from "express";
import {
  db,
  claimsTable,
  claimNotesTable,
  claimDocumentsTable,
  policiesTable,
  customersTable,
} from "@workspace/db";
import { eq, or, ilike, desc, and } from "drizzle-orm";
import {
  CreateClaimBody,
  UpdateClaimStatusBody,
  AssignAdjusterBody,
  AddClaimNoteBody,
  SetClaimReserveBody,
  AddClaimPaymentBody,
} from "@workspace/api-zod";
import {
  serializeClaim,
  serializeClaimNote,
  serializeClaimDocument,
} from "../lib/serializers";
import { nextId } from "../lib/ids";

const router: IRouter = Router();

async function nameMap(): Promise<Map<string, string>> {
  const customers = await db.select().from(customersTable);
  return new Map(
    customers.map((c) => [c.customerId, `${c.firstName} ${c.lastName}`]),
  );
}

router.get("/claims", async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const status = typeof req.query.status === "string" ? req.query.status : "";
  const conditions = [];
  if (q) {
    conditions.push(
      or(
        ilike(claimsTable.claimNumber, `%${q}%`),
        ilike(claimsTable.policyNumber, `%${q}%`),
        ilike(claimsTable.lossType, `%${q}%`),
        ilike(claimsTable.adjuster, `%${q}%`),
      ),
    );
  }
  if (status) conditions.push(eq(claimsTable.status, status));
  const rows = await db
    .select()
    .from(claimsTable)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(claimsTable.id));
  const names = await nameMap();
  res.json(rows.map((c) => serializeClaim(c, names.get(c.customerId))));
});

router.post("/claims", async (req, res) => {
  const parsed = CreateClaimBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input" });
    return;
  }
  const [policy] = await db
    .select()
    .from(policiesTable)
    .where(eq(policiesTable.policyNumber, parsed.data.policyNumber));
  if (!policy) {
    res.status(400).json({ error: "Claim cannot be created: policy does not exist" });
    return;
  }
  if (["Cancelled", "Expired"].includes(policy.status)) {
    res.status(400).json({
      error: "Claim cannot be created against a cancelled or expired policy",
    });
    return;
  }
  if (!["Issued", "Active", "Renewed"].includes(policy.status)) {
    res.status(400).json({
      error: "Claim can only be created against an active policy",
    });
    return;
  }
  const claimNumber = await nextId("claims", "claim_number", "CLM");
  const reportedDate = new Date().toISOString().slice(0, 10);
  const [created] = await db
    .insert(claimsTable)
    .values({
      claimNumber,
      policyNumber: policy.policyNumber,
      customerId: policy.customerId,
      incidentDate: parsed.data.incidentDate,
      reportedDate,
      lossType: parsed.data.lossType,
      lossDescription: parsed.data.lossDescription ?? null,
      claimAmount: String(parsed.data.claimAmount),
      reserveAmount: "0",
      paidAmount: "0",
      status: "New",
    })
    .returning();
  const names = await nameMap();
  res.status(201).json(serializeClaim(created, names.get(created.customerId)));
});

async function getClaimOr404(claimNumber: string) {
  const [c] = await db
    .select()
    .from(claimsTable)
    .where(eq(claimsTable.claimNumber, claimNumber));
  return c;
}

router.get("/claims/:claimNumber", async (req, res) => {
  const claim = await getClaimOr404(req.params.claimNumber);
  if (!claim) {
    res.status(404).json({ error: "Claim not found" });
    return;
  }
  const notes = await db
    .select()
    .from(claimNotesTable)
    .where(eq(claimNotesTable.claimNumber, claim.claimNumber))
    .orderBy(desc(claimNotesTable.id));
  const documents = await db
    .select()
    .from(claimDocumentsTable)
    .where(eq(claimDocumentsTable.claimNumber, claim.claimNumber))
    .orderBy(desc(claimDocumentsTable.id));
  const names = await nameMap();
  res.json({
    ...serializeClaim(claim, names.get(claim.customerId)),
    notes: notes.map(serializeClaimNote),
    documents: documents.map(serializeClaimDocument),
  });
});

function isClosed(status: string): boolean {
  return status === "Closed";
}

async function sendClaim(
  res: import("express").Response,
  claim: typeof claimsTable.$inferSelect,
) {
  const names = await nameMap();
  res.json(serializeClaim(claim, names.get(claim.customerId)));
}

router.patch("/claims/:claimNumber/status", async (req, res) => {
  const parsed = UpdateClaimStatusBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid status" });
    return;
  }
  const claim = await getClaimOr404(req.params.claimNumber);
  if (!claim) {
    res.status(404).json({ error: "Claim not found" });
    return;
  }
  if (isClosed(claim.status)) {
    res.status(400).json({ error: "Closed claims are read-only except for notes" });
    return;
  }
  const [updated] = await db
    .update(claimsTable)
    .set({ status: parsed.data.status })
    .where(eq(claimsTable.claimNumber, claim.claimNumber))
    .returning();
  await sendClaim(res, updated);
});

router.post("/claims/:claimNumber/assign-adjuster", async (req, res) => {
  const parsed = AssignAdjusterBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Adjuster is required" });
    return;
  }
  const claim = await getClaimOr404(req.params.claimNumber);
  if (!claim) {
    res.status(404).json({ error: "Claim not found" });
    return;
  }
  if (isClosed(claim.status)) {
    res.status(400).json({ error: "Closed claims are read-only except for notes" });
    return;
  }
  const [updated] = await db
    .update(claimsTable)
    .set({
      adjuster: parsed.data.adjuster,
      status: claim.status === "New" ? "Open" : claim.status,
    })
    .where(eq(claimsTable.claimNumber, claim.claimNumber))
    .returning();
  await sendClaim(res, updated);
});

router.post("/claims/:claimNumber/notes", async (req, res) => {
  const parsed = AddClaimNoteBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Note text is required" });
    return;
  }
  const claim = await getClaimOr404(req.params.claimNumber);
  if (!claim) {
    res.status(404).json({ error: "Claim not found" });
    return;
  }
  const [note] = await db
    .insert(claimNotesTable)
    .values({
      claimNumber: claim.claimNumber,
      author: parsed.data.author?.trim() || "Operator",
      text: parsed.data.text,
    })
    .returning();
  res.status(201).json(serializeClaimNote(note));
});

router.post("/claims/:claimNumber/reserve", async (req, res) => {
  const parsed = SetClaimReserveBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Reserve amount is required" });
    return;
  }
  const claim = await getClaimOr404(req.params.claimNumber);
  if (!claim) {
    res.status(404).json({ error: "Claim not found" });
    return;
  }
  if (isClosed(claim.status)) {
    res.status(400).json({ error: "Closed claims are read-only except for notes" });
    return;
  }
  if (parsed.data.reserveAmount < 0) {
    res.status(400).json({ error: "Reserve amount cannot be negative" });
    return;
  }
  const [updated] = await db
    .update(claimsTable)
    .set({ reserveAmount: String(parsed.data.reserveAmount) })
    .where(eq(claimsTable.claimNumber, claim.claimNumber))
    .returning();
  await sendClaim(res, updated);
});

router.post("/claims/:claimNumber/payment", async (req, res) => {
  const parsed = AddClaimPaymentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Payment amount is required" });
    return;
  }
  const claim = await getClaimOr404(req.params.claimNumber);
  if (!claim) {
    res.status(404).json({ error: "Claim not found" });
    return;
  }
  if (isClosed(claim.status)) {
    res.status(400).json({ error: "Closed claims are read-only except for notes" });
    return;
  }
  if (parsed.data.amount <= 0) {
    res.status(400).json({ error: "Payment amount must be greater than zero" });
    return;
  }
  const newPaid = Number(claim.paidAmount) + parsed.data.amount;
  if (newPaid > Number(claim.claimAmount)) {
    res.status(400).json({
      error: "Payment cannot exceed the approved claim amount",
    });
    return;
  }
  const [updated] = await db
    .update(claimsTable)
    .set({ paidAmount: String(newPaid), status: "Payment Issued" })
    .where(eq(claimsTable.claimNumber, claim.claimNumber))
    .returning();
  await sendClaim(res, updated);
});

router.post("/claims/:claimNumber/close", async (req, res) => {
  const claim = await getClaimOr404(req.params.claimNumber);
  if (!claim) {
    res.status(404).json({ error: "Claim not found" });
    return;
  }
  if (isClosed(claim.status)) {
    res.status(400).json({ error: "Claim is already closed" });
    return;
  }
  const [updated] = await db
    .update(claimsTable)
    .set({ status: "Closed" })
    .where(eq(claimsTable.claimNumber, claim.claimNumber))
    .returning();
  await sendClaim(res, updated);
});

export default router;

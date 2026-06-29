import { Router, type IRouter } from "express";
import { db, customersTable, policiesTable, claimsTable } from "@workspace/db";
import { eq, or, ilike, desc } from "drizzle-orm";
import { CreateCustomerBody, UpdateCustomerBody } from "@workspace/api-zod";
import {
  serializeCustomer,
  serializePolicy,
  serializeClaim,
} from "../lib/serializers";
import { nextId } from "../lib/ids";

const router: IRouter = Router();

router.get("/customers", async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const rows = q
    ? await db
        .select()
        .from(customersTable)
        .where(
          or(
            ilike(customersTable.firstName, `%${q}%`),
            ilike(customersTable.lastName, `%${q}%`),
            ilike(customersTable.email, `%${q}%`),
            ilike(customersTable.customerId, `%${q}%`),
          ),
        )
        .orderBy(desc(customersTable.id))
    : await db.select().from(customersTable).orderBy(desc(customersTable.id));
  res.json(rows.map(serializeCustomer));
});

router.post("/customers", async (req, res) => {
  const parsed = CreateCustomerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input" });
    return;
  }
  const customerId = await nextId("customers", "customer_id", "CUST");
  const [created] = await db
    .insert(customersTable)
    .values({ ...parsed.data, customerId })
    .returning();
  res.status(201).json(serializeCustomer(created));
});

router.get("/customers/:customerId", async (req, res) => {
  const { customerId } = req.params;
  const [customer] = await db
    .select()
    .from(customersTable)
    .where(eq(customersTable.customerId, customerId));
  if (!customer) {
    res.status(404).json({ error: "Customer not found" });
    return;
  }
  const policies = await db
    .select()
    .from(policiesTable)
    .where(eq(policiesTable.customerId, customerId))
    .orderBy(desc(policiesTable.id));
  const claims = await db
    .select()
    .from(claimsTable)
    .where(eq(claimsTable.customerId, customerId))
    .orderBy(desc(claimsTable.id));
  const name = `${customer.firstName} ${customer.lastName}`;
  res.json({
    ...serializeCustomer(customer),
    policies: policies.map((p) => serializePolicy(p, name)),
    claims: claims.map((c) => serializeClaim(c, name)),
  });
});

router.put("/customers/:customerId", async (req, res) => {
  const { customerId } = req.params;
  const parsed = UpdateCustomerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input" });
    return;
  }
  const [updated] = await db
    .update(customersTable)
    .set(parsed.data)
    .where(eq(customersTable.customerId, customerId))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "Customer not found" });
    return;
  }
  res.json(serializeCustomer(updated));
});

export default router;

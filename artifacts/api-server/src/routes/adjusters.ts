import { Router, type IRouter } from "express";
import { db, adjustersTable } from "@workspace/db";
import { asc } from "drizzle-orm";
import { serializeAdjuster } from "../lib/serializers";

const router: IRouter = Router();

router.get("/adjusters", async (_req, res) => {
  const rows = await db
    .select()
    .from(adjustersTable)
    .orderBy(asc(adjustersTable.id));
  res.json(rows.map(serializeAdjuster));
});

export default router;

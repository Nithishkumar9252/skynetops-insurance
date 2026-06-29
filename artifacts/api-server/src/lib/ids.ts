import { db } from "@workspace/db";
import { sql } from "drizzle-orm";

// Generates the next sequential business identifier for an entity using a
// prefix + zero-padded counter, e.g. CUST-0011, POL-0011, CLM-0011.
export async function nextId(
  table: string,
  column: string,
  prefix: string,
): Promise<string> {
  const result = await db.execute(
    sql.raw(
      `SELECT COALESCE(MAX(CAST(SUBSTRING(${column} FROM '[0-9]+$') AS INTEGER)), 0) + 1 AS next FROM ${table}`,
    ),
  );
  const rows = (result as unknown as { rows: Array<{ next: number }> }).rows;
  const next = rows?.[0]?.next ?? 1;
  return `${prefix}-${String(next).padStart(4, "0")}`;
}

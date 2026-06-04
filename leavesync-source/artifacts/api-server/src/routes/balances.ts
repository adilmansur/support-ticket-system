import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, leaveBalancesTable, leaveTypesTable } from "@workspace/db";
import {
  GetEmployeeBalancesParams,
  GetEmployeeBalancesResponse,
  UpdateLeaveBalanceParams,
  UpdateLeaveBalanceBody,
  UpdateLeaveBalanceResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/employees/:id/balances", async (req, res): Promise<void> => {
  const params = GetEmployeeBalancesParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const balances = await db.select().from(leaveBalancesTable).where(eq(leaveBalancesTable.employeeId, params.data.id));
  const enriched = await Promise.all(
    balances.map(async (b) => {
      const [lt] = await db.select().from(leaveTypesTable).where(eq(leaveTypesTable.id, b.leaveTypeId));
      return {
        ...b,
        leaveTypeName: lt?.name ?? null,
        leaveTypeColor: lt?.color ?? null,
        remainingDays: b.totalDays - b.usedDays,
      };
    })
  );

  res.json(GetEmployeeBalancesResponse.parse(enriched));
});

router.patch("/employees/:id/balances/:leaveTypeId", async (req, res): Promise<void> => {
  const params = UpdateLeaveBalanceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateLeaveBalanceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [balance] = await db
    .select()
    .from(leaveBalancesTable)
    .where(and(eq(leaveBalancesTable.employeeId, params.data.id), eq(leaveBalancesTable.leaveTypeId, params.data.leaveTypeId)));

  if (!balance) {
    res.status(404).json({ error: "Balance not found" });
    return;
  }

  const [updated] = await db
    .update(leaveBalancesTable)
    .set({ totalDays: parsed.data.totalDays })
    .where(eq(leaveBalancesTable.id, balance.id))
    .returning();

  const [lt] = await db.select().from(leaveTypesTable).where(eq(leaveTypesTable.id, updated.leaveTypeId));
  const enriched = {
    ...updated,
    leaveTypeName: lt?.name ?? null,
    leaveTypeColor: lt?.color ?? null,
    remainingDays: updated.totalDays - updated.usedDays,
  };

  res.json(UpdateLeaveBalanceResponse.parse(enriched));
});

export default router;

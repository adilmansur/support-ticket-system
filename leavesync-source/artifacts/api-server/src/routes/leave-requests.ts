import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, leaveRequestsTable, employeesTable, leaveTypesTable, leaveBalancesTable } from "@workspace/db";
import {
  CreateLeaveRequestBody,
  GetLeaveRequestParams,
  GetLeaveRequestResponse,
  UpdateLeaveRequestParams,
  UpdateLeaveRequestBody,
  UpdateLeaveRequestResponse,
  DeleteLeaveRequestParams,
  ListLeaveRequestsQueryParams,
  ListLeaveRequestsResponse,
  ApproveLeaveRequestParams,
  ApproveLeaveRequestBody,
  ApproveLeaveRequestResponse,
  RejectLeaveRequestParams,
  RejectLeaveRequestBody,
  RejectLeaveRequestResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function enrichRequest(req: typeof leaveRequestsTable.$inferSelect) {
  const [employee] = await db.select().from(employeesTable).where(eq(employeesTable.id, req.employeeId));
  const [leaveType] = await db.select().from(leaveTypesTable).where(eq(leaveTypesTable.id, req.leaveTypeId));
  return {
    ...req,
    employeeName: employee?.name ?? null,
    leaveTypeName: leaveType?.name ?? null,
    leaveTypeColor: leaveType?.color ?? null,
    reviewedAt: req.reviewedAt ? req.reviewedAt.toISOString() : null,
    createdAt: req.createdAt.toISOString(),
  };
}

router.get("/leave-requests", async (req, res): Promise<void> => {
  const query = ListLeaveRequestsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const conditions = [];
  if (query.data.status) conditions.push(eq(leaveRequestsTable.status, query.data.status));
  if (query.data.employeeId) conditions.push(eq(leaveRequestsTable.employeeId, query.data.employeeId));

  const requests = await db
    .select()
    .from(leaveRequestsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(leaveRequestsTable.createdAt);

  const enriched = await Promise.all(requests.map(enrichRequest));
  res.json(ListLeaveRequestsResponse.parse(enriched));
});

router.post("/leave-requests", async (req, res): Promise<void> => {
  const parsed = CreateLeaveRequestBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [request] = await db.insert(leaveRequestsTable).values(parsed.data).returning();
  const enriched = await enrichRequest(request);
  res.status(201).json(GetLeaveRequestResponse.parse(enriched));
});

router.get("/leave-requests/:id", async (req, res): Promise<void> => {
  const params = GetLeaveRequestParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [request] = await db.select().from(leaveRequestsTable).where(eq(leaveRequestsTable.id, params.data.id));
  if (!request) {
    res.status(404).json({ error: "Leave request not found" });
    return;
  }
  const enriched = await enrichRequest(request);
  res.json(GetLeaveRequestResponse.parse(enriched));
});

router.patch("/leave-requests/:id", async (req, res): Promise<void> => {
  const params = UpdateLeaveRequestParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateLeaveRequestBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [request] = await db.update(leaveRequestsTable).set(parsed.data).where(eq(leaveRequestsTable.id, params.data.id)).returning();
  if (!request) {
    res.status(404).json({ error: "Leave request not found" });
    return;
  }
  const enriched = await enrichRequest(request);
  res.json(UpdateLeaveRequestResponse.parse(enriched));
});

router.delete("/leave-requests/:id", async (req, res): Promise<void> => {
  const params = DeleteLeaveRequestParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [request] = await db.delete(leaveRequestsTable).where(eq(leaveRequestsTable.id, params.data.id)).returning();
  if (!request) {
    res.status(404).json({ error: "Leave request not found" });
    return;
  }
  res.sendStatus(204);
});

router.post("/leave-requests/:id/approve", async (req, res): Promise<void> => {
  const params = ApproveLeaveRequestParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = ApproveLeaveRequestBody.safeParse(req.body ?? {});
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [existing] = await db.select().from(leaveRequestsTable).where(eq(leaveRequestsTable.id, params.data.id));
  if (!existing) {
    res.status(404).json({ error: "Leave request not found" });
    return;
  }

  const [request] = await db
    .update(leaveRequestsTable)
    .set({
      status: "approved",
      reviewNote: body.data.reviewNote ?? null,
      reviewedBy: body.data.reviewedBy ?? null,
      reviewedAt: new Date(),
    })
    .where(eq(leaveRequestsTable.id, params.data.id))
    .returning();

  // Update leave balance — increment usedDays
  const [balance] = await db
    .select()
    .from(leaveBalancesTable)
    .where(and(eq(leaveBalancesTable.employeeId, existing.employeeId), eq(leaveBalancesTable.leaveTypeId, existing.leaveTypeId)));

  if (balance) {
    await db
      .update(leaveBalancesTable)
      .set({ usedDays: balance.usedDays + existing.totalDays })
      .where(eq(leaveBalancesTable.id, balance.id));
  }

  const enriched = await enrichRequest(request);
  res.json(ApproveLeaveRequestResponse.parse(enriched));
});

router.post("/leave-requests/:id/reject", async (req, res): Promise<void> => {
  const params = RejectLeaveRequestParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = RejectLeaveRequestBody.safeParse(req.body ?? {});
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [request] = await db
    .update(leaveRequestsTable)
    .set({
      status: "rejected",
      reviewNote: body.data.reviewNote ?? null,
      reviewedBy: body.data.reviewedBy ?? null,
      reviewedAt: new Date(),
    })
    .where(eq(leaveRequestsTable.id, params.data.id))
    .returning();

  if (!request) {
    res.status(404).json({ error: "Leave request not found" });
    return;
  }

  const enriched = await enrichRequest(request);
  res.json(RejectLeaveRequestResponse.parse(enriched));
});

export default router;

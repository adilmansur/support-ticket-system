import { Router, type IRouter } from "express";
import { eq, and, gte, lte, sql } from "drizzle-orm";
import { db, leaveRequestsTable, employeesTable, leaveTypesTable } from "@workspace/db";
import {
  GetDashboardSummaryResponse,
  GetUpcomingLeavesResponse,
  GetPendingRequestsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0];
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split("T")[0];
  const today = now.toISOString().split("T")[0];

  const [{ count: totalEmployees }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(employeesTable);

  const [{ count: pendingRequests }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(leaveRequestsTable)
    .where(eq(leaveRequestsTable.status, "pending"));

  const [{ count: approvedThisMonth }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(leaveRequestsTable)
    .where(
      and(
        eq(leaveRequestsTable.status, "approved"),
        gte(leaveRequestsTable.startDate, monthStart),
        lte(leaveRequestsTable.startDate, monthEnd)
      )
    );

  const [{ count: rejectedThisMonth }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(leaveRequestsTable)
    .where(
      and(
        eq(leaveRequestsTable.status, "rejected"),
        gte(leaveRequestsTable.startDate, monthStart),
        lte(leaveRequestsTable.startDate, monthEnd)
      )
    );

  const [{ count: onLeaveToday }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(leaveRequestsTable)
    .where(
      and(
        eq(leaveRequestsTable.status, "approved"),
        lte(leaveRequestsTable.startDate, today),
        gte(leaveRequestsTable.endDate, today)
      )
    );

  // Leave by type
  const leaveTypes = await db.select().from(leaveTypesTable);
  const leaveByType = await Promise.all(
    leaveTypes.map(async (lt) => {
      const [{ count }] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(leaveRequestsTable)
        .where(eq(leaveRequestsTable.leaveTypeId, lt.id));
      return {
        leaveTypeName: lt.name,
        count: Number(count),
        color: lt.color,
      };
    })
  );

  res.json(
    GetDashboardSummaryResponse.parse({
      totalEmployees: Number(totalEmployees),
      pendingRequests: Number(pendingRequests),
      approvedThisMonth: Number(approvedThisMonth),
      rejectedThisMonth: Number(rejectedThisMonth),
      onLeaveToday: Number(onLeaveToday),
      leaveByType,
    })
  );
});

router.get("/dashboard/upcoming", async (_req, res): Promise<void> => {
  const today = new Date().toISOString().split("T")[0];

  const requests = await db
    .select()
    .from(leaveRequestsTable)
    .where(and(eq(leaveRequestsTable.status, "approved"), gte(leaveRequestsTable.startDate, today)))
    .orderBy(leaveRequestsTable.startDate)
    .limit(20);

  const enriched = await Promise.all(
    requests.map(async (r) => {
      const [emp] = await db.select().from(employeesTable).where(eq(employeesTable.id, r.employeeId));
      const [lt] = await db.select().from(leaveTypesTable).where(eq(leaveTypesTable.id, r.leaveTypeId));
      return {
        ...r,
        employeeName: emp?.name ?? null,
        leaveTypeName: lt?.name ?? null,
        leaveTypeColor: lt?.color ?? null,
        reviewedAt: r.reviewedAt ? r.reviewedAt.toISOString() : null,
        createdAt: r.createdAt.toISOString(),
      };
    })
  );

  res.json(GetUpcomingLeavesResponse.parse(enriched));
});

router.get("/dashboard/pending", async (_req, res): Promise<void> => {
  const requests = await db
    .select()
    .from(leaveRequestsTable)
    .where(eq(leaveRequestsTable.status, "pending"))
    .orderBy(leaveRequestsTable.createdAt);

  const enriched = await Promise.all(
    requests.map(async (r) => {
      const [emp] = await db.select().from(employeesTable).where(eq(employeesTable.id, r.employeeId));
      const [lt] = await db.select().from(leaveTypesTable).where(eq(leaveTypesTable.id, r.leaveTypeId));
      return {
        ...r,
        employeeName: emp?.name ?? null,
        leaveTypeName: lt?.name ?? null,
        leaveTypeColor: lt?.color ?? null,
        reviewedAt: r.reviewedAt ? r.reviewedAt.toISOString() : null,
        createdAt: r.createdAt.toISOString(),
      };
    })
  );

  res.json(GetPendingRequestsResponse.parse(enriched));
});

export default router;

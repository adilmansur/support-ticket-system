import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, leaveTypesTable } from "@workspace/db";
import {
  CreateLeaveTypeBody,
  UpdateLeaveTypeParams,
  UpdateLeaveTypeBody,
  UpdateLeaveTypeResponse,
  DeleteLeaveTypeParams,
  ListLeaveTypesResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/leave-types", async (_req, res): Promise<void> => {
  const types = await db.select().from(leaveTypesTable).orderBy(leaveTypesTable.name);
  res.json(ListLeaveTypesResponse.parse(types));
});

router.post("/leave-types", async (req, res): Promise<void> => {
  const parsed = CreateLeaveTypeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [leaveType] = await db.insert(leaveTypesTable).values(parsed.data).returning();
  res.status(201).json(leaveType);
});

router.patch("/leave-types/:id", async (req, res): Promise<void> => {
  const params = UpdateLeaveTypeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateLeaveTypeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [leaveType] = await db.update(leaveTypesTable).set(parsed.data).where(eq(leaveTypesTable.id, params.data.id)).returning();
  if (!leaveType) {
    res.status(404).json({ error: "Leave type not found" });
    return;
  }
  res.json(UpdateLeaveTypeResponse.parse(leaveType));
});

router.delete("/leave-types/:id", async (req, res): Promise<void> => {
  const params = DeleteLeaveTypeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [leaveType] = await db.delete(leaveTypesTable).where(eq(leaveTypesTable.id, params.data.id)).returning();
  if (!leaveType) {
    res.status(404).json({ error: "Leave type not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;

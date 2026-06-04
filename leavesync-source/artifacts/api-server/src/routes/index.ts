import { Router, type IRouter } from "express";
import healthRouter from "./health";
import employeesRouter from "./employees";
import leaveTypesRouter from "./leave-types";
import leaveRequestsRouter from "./leave-requests";
import balancesRouter from "./balances";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(employeesRouter);
router.use(leaveTypesRouter);
router.use(leaveRequestsRouter);
router.use(balancesRouter);
router.use(dashboardRouter);

export default router;

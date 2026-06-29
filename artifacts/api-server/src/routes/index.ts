import { Router, type IRouter } from "express";
import healthRouter from "./health";
import opsRouter from "./ops";
import dashboardRouter from "./dashboard";
import customersRouter from "./customers";
import policiesRouter from "./policies";
import claimsRouter from "./claims";
import claimSearchRouter from "./claim-search";
import adjustersRouter from "./adjusters";
import aiRouter from "./ai";

const router: IRouter = Router();

router.use(healthRouter);
router.use(opsRouter);
router.use(dashboardRouter);
router.use(customersRouter);
router.use(policiesRouter);
router.use(claimsRouter);
router.use(claimSearchRouter);
router.use(adjustersRouter);
router.use(aiRouter);

export default router;

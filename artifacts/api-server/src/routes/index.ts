import { Router, type IRouter } from "express";
import authRouter from "./auth";
import familyAccountsRouter from "./familyAccounts";
import healthRouter from "./health";
import familyContentRouter from "./familyContent";
import familyUpdatesRouter from "./familyUpdates";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(familyAccountsRouter);
router.use(familyContentRouter);
router.use(familyUpdatesRouter);

export default router;

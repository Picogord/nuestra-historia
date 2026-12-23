import { Router, type IRouter } from "express";
import authRouter from "./auth";
import familyAccountsRouter from "./familyAccounts";
import healthRouter from "./health";
import familyContentRouter from "./familyContent";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(familyAccountsRouter);
router.use(familyContentRouter);

export default router;

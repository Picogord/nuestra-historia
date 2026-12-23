import { Router, type IRouter } from "express";
import authRouter from "./auth";
import familyAccountsRouter from "./familyAccounts";
import healthRouter from "./health";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(familyAccountsRouter);

export default router;

import { Router, type IRouter } from "express";
import authRouter from "./auth";
import familyAccountsRouter from "./familyAccounts";
import healthRouter from "./health";
import familyContentRouter from "./familyContent";
import familyUpdatesRouter from "./familyUpdates";
import familyDictionaryRouter from "./familyDictionary";
import familyPushRouter from "./familyPush";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(familyAccountsRouter);
router.use(familyContentRouter);
router.use(familyUpdatesRouter);
router.use(familyDictionaryRouter);
router.use(familyPushRouter);

export default router;

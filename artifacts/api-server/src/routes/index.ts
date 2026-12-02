import { Router, type IRouter } from "express";
import healthRouter from "./health";
import accessibilityRouter from "./accessibility";
import storageRouter from "./storage";
import pushNotificationsRouter from "./pushNotifications";

const router: IRouter = Router();

router.use(healthRouter);
router.use(accessibilityRouter);
router.use(storageRouter);
router.use(pushNotificationsRouter);

export default router;

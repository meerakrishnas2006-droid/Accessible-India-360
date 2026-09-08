import { Router, type IRouter } from "express";
import healthRouter from "./health";
import accessibilityRouter from "./accessibility";
import storageRouter from "./storage";

const router: IRouter = Router();

router.use(healthRouter);
router.use(accessibilityRouter);
router.use(storageRouter);

export default router;

import { Router } from "express";
import { healthRouter } from "../modules/health/health.routes.js";
import { v1Router } from "./v1.js";

export const apiRouter = Router();

apiRouter.use("/", healthRouter);
apiRouter.use("/api/v1", v1Router);

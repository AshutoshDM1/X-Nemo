import { Router } from "express";
import { getHealth, getWelcome } from "./health.controller.js";

export const healthRouter = Router();

healthRouter.get("/", getWelcome);
healthRouter.get("/health", getHealth);

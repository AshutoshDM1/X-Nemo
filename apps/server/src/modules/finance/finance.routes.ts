import { Router } from "express";
import { requireAuth } from "../../middleware/require-auth.js";
import { validateBody } from "../../middleware/validate.js";
import {
  completeOnboardingHandler,
  getProfileHandler,
  saveOnboardingHandler,
  updateProfileHandler,
} from "./finance.controller.js";
import {
  completeOnboardingSchema,
  updateOnboardingSchema,
  updateProfileSchema,
} from "./finance.schema.js";

export const financeRouter = Router();

financeRouter.use(requireAuth);
financeRouter.get("/profile", getProfileHandler);
financeRouter.put("/profile", validateBody(updateProfileSchema), updateProfileHandler);
financeRouter.put("/onboarding", validateBody(updateOnboardingSchema), saveOnboardingHandler);
financeRouter.post(
  "/onboarding/complete",
  validateBody(completeOnboardingSchema),
  completeOnboardingHandler,
);

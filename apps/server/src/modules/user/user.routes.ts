import { Router } from "express";
import { requireAuth } from "../../middleware/require-auth.js";
import { validateBody } from "../../middleware/validate.js";
import {
  getCurrentUser,
  getPreferencesHandler,
  getUsers,
  updateCurrentUserHandler,
  updatePreferencesHandler,
} from "./user.controller.js";
import { updateUserPreferencesSchema, updateUserProfileSchema } from "./user.schema.js";

export const userRouter = Router();

userRouter.get("/", getUsers);
userRouter.get("/me", requireAuth, getCurrentUser);
userRouter.patch(
  "/me",
  requireAuth,
  validateBody(updateUserProfileSchema),
  updateCurrentUserHandler,
);
userRouter.get("/preferences", requireAuth, getPreferencesHandler);
userRouter.patch(
  "/preferences",
  requireAuth,
  validateBody(updateUserPreferencesSchema),
  updatePreferencesHandler,
);

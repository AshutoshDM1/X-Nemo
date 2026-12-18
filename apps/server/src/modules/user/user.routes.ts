import { Router } from "express";
import { requireAuth } from "../../middleware/require-auth.js";
import { getCurrentUser, getUsers } from "./user.controller.js";

export const userRouter = Router();

userRouter.get("/", getUsers);
userRouter.get("/me", requireAuth, getCurrentUser);

import { Router } from "express";
import { requireAuth } from "../../middleware/require-auth.js";
import { validateBody } from "../../middleware/validate.js";
import {
  clearConversationsHandler,
  createConversationHandler,
  deleteConversationHandler,
  getConversationHandler,
  listConversationsHandler,
} from "./conversations.controller.js";
import { createConversationSchema } from "./conversations.schema.js";

export const conversationsRouter = Router();

conversationsRouter.use(requireAuth);
conversationsRouter.get("/", listConversationsHandler);
conversationsRouter.delete("/", clearConversationsHandler);
conversationsRouter.post("/", validateBody(createConversationSchema), createConversationHandler);
conversationsRouter.get("/:id", getConversationHandler);
conversationsRouter.delete("/:id", deleteConversationHandler);

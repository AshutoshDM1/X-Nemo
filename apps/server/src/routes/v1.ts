import { Router } from "express";
import { aiRouter } from "../modules/ai/ai.routes.js";
import { conversationsRouter } from "../modules/conversations/conversations.routes.js";
import { financeRouter } from "../modules/finance/finance.routes.js";
import { mcpKeysRouter } from "../modules/mcp/mcp.routes.js";
import { memoryRouter } from "../modules/memory/memory.routes.js";
import { notificationsRouter } from "../modules/notifications/notifications.routes.js";
import { statementsRouter } from "../modules/statements/statements.routes.js";
import { userRouter } from "../modules/user/user.routes.js";

export const v1Router = Router();

v1Router.use("/user", userRouter);
v1Router.use("/ai", aiRouter);
v1Router.use("/conversations", conversationsRouter);
v1Router.use("/finance", financeRouter);
v1Router.use("/mcp", mcpKeysRouter);
v1Router.use("/memories", memoryRouter);
v1Router.use("/notifications", notificationsRouter);
v1Router.use("/statements", statementsRouter);

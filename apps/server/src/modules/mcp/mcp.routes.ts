import { Router } from "express";
import { requireAuth } from "../../middleware/require-auth.js";
import { validateBody } from "../../middleware/validate.js";
import {
  createMcpKeyHandler,
  getMcpInfoHandler,
  handleMcpDelete,
  handleMcpInfo,
  handleMcpPost,
  listMcpKeysHandler,
  revokeMcpKeyHandler,
} from "./mcp.controller.js";
import { createMcpKeySchema } from "./mcp.schema.js";

const mcpRouter = Router();

mcpRouter.post("/mcp", handleMcpPost);
mcpRouter.get("/mcp", handleMcpInfo);
mcpRouter.delete("/mcp", handleMcpDelete);

const mcpKeysRouter = Router();

mcpKeysRouter.use(requireAuth);
mcpKeysRouter.get("/info", getMcpInfoHandler);
mcpKeysRouter.get("/keys", listMcpKeysHandler);
mcpKeysRouter.post("/keys", validateBody(createMcpKeySchema), createMcpKeyHandler);
mcpKeysRouter.delete("/keys/:id", revokeMcpKeyHandler);

export { mcpKeysRouter, mcpRouter };

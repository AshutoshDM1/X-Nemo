import { Router } from "express";
import { handleMcpDelete, handleMcpInfo, handleMcpPost } from "./mcp.controller.js";

const mcpRouter = Router();

mcpRouter.post("/mcp", handleMcpPost);
mcpRouter.get("/mcp", handleMcpInfo);
mcpRouter.delete("/mcp", handleMcpDelete);

export { mcpRouter };

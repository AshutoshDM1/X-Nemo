import "./config/env.js";
import { toNodeHandler } from "better-auth/node";
import cors from "cors";
import express, { type Express } from "express";
import { auth, trustedOrigins } from "./auth/index.js";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.js";
import { mcpRouter } from "./modules/mcp/mcp.routes.js";
import { apiRouter } from "./routes/index.js";

/**
 * Builds and configures the modular Express application instance.
 */
export function createApp(): Express {
  const app = express();

  app.use(
    cors({
      origin: trustedOrigins,
      credentials: true,
    }),
  );

  // Mount Better Auth endpoints (/api/auth/{*splat}) before JSON body parsing
  app.all("/api/auth/{*splat}", toNodeHandler(auth));

  app.use(express.json());

  app.use(mcpRouter);
  app.use(apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

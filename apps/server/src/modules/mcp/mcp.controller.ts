import { fromNodeHeaders } from "better-auth/node";
import type { NextFunction, Request, Response } from "express";
import { auth } from "../../auth/index.js";
import { and, db, eq, gt, session as sessionTable, user } from "../../db/index.js";
import { AppError } from "../../middleware/error-handler.js";
import { handleMcpRpc, type JsonRpcRequest } from "./mcp.service.js";

async function resolveMcpUserId(req: Request): Promise<string> {
  const configuredApiKey = process.env.NEMO_MCP_API_KEY?.trim();
  const authHeader = req.headers.authorization;
  const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;

  if (configuredApiKey && bearerToken && bearerToken === configuredApiKey) {
    const headerUserId = req.headers["x-nemo-user-id"];
    if (typeof headerUserId === "string" && headerUserId.trim()) {
      const [found] = await db
        .select({ id: user.id })
        .from(user)
        .where(eq(user.id, headerUserId.trim()))
        .limit(1);
      if (!found) {
        throw new AppError(401, "UNAUTHORIZED", "Invalid x-nemo-user-id for MCP request.");
      }
      return found.id;
    }
    throw new AppError(
      400,
      "MISSING_USER_ID",
      "Provide x-nemo-user-id header when authenticating with NEMO_MCP_API_KEY.",
    );
  }

  if (bearerToken) {
    const [tokenSession] = await db
      .select({ userId: sessionTable.userId })
      .from(sessionTable)
      .where(and(eq(sessionTable.token, bearerToken), gt(sessionTable.expiresAt, new Date())))
      .limit(1);

    if (tokenSession) {
      return tokenSession.userId;
    }
  }

  const session = await auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });

  if (!session) {
    throw new AppError(401, "UNAUTHORIZED", "MCP authentication required.");
  }

  return session.user.id;
}

export async function handleMcpPost(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = await resolveMcpUserId(req);
    const payload = req.body as JsonRpcRequest | JsonRpcRequest[];

    if (Array.isArray(payload)) {
      const responses = (
        await Promise.all(payload.map((item) => handleMcpRpc(userId, item)))
      ).filter((item): item is NonNullable<typeof item> => item !== null);
      if (responses.length === 0) {
        res.status(202).end();
        return;
      }
      res.status(200).json(responses);
      return;
    }

    const result = await handleMcpRpc(userId, payload ?? {});
    if (result === null) {
      res.status(202).end();
      return;
    }
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export function handleMcpInfo(_req: Request, res: Response) {
  res.status(200).json({
    name: "nemo-finance-mcp",
    version: "1.0.0",
    transport: "streamable-http",
    endpoint: "/mcp",
  });
}

export function handleMcpDelete(_req: Request, res: Response) {
  res.status(204).end();
}

import { timingSafeEqual } from "node:crypto";
import { fromNodeHeaders } from "better-auth/node";
import type { NextFunction, Request, Response } from "express";
import { auth } from "../../auth/index.js";
import { and, db, eq, gt, session as sessionTable, user } from "../../db/index.js";
import { AppError } from "../../middleware/error-handler.js";
import { getAuthSession } from "../../middleware/require-auth.js";
import { getValidatedBody } from "../../middleware/validate.js";
import { type CreateMcpKeyInput, mcpKeyIdParamSchema } from "./mcp.schema.js";
import {
  authenticateMcpApiKey,
  createUserMcpKey,
  getMcpServerMetadata,
  handleMcpRpc,
  type JsonRpcRequest,
  listUserMcpKeys,
  revokeUserMcpKey,
} from "./mcp.service.js";

function constantTimeEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

function extractMcpToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  const apiKeyHeader = req.headers["x-api-key"];
  if (typeof apiKeyHeader === "string" && apiKeyHeader.trim()) {
    return apiKeyHeader.trim();
  }
  return null;
}

async function resolveMcpUserId(req: Request): Promise<string> {
  const configuredApiKey = process.env.NEMO_MCP_API_KEY?.trim();
  const candidateToken = extractMcpToken(req);

  if (configuredApiKey && candidateToken && constantTimeEquals(candidateToken, configuredApiKey)) {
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

  if (candidateToken) {
    const keyUserId = await authenticateMcpApiKey(candidateToken);
    if (keyUserId) {
      return keyUserId;
    }

    const [tokenSession] = await db
      .select({ userId: sessionTable.userId })
      .from(sessionTable)
      .where(and(eq(sessionTable.token, candidateToken), gt(sessionTable.expiresAt, new Date())))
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
  const meta = getMcpServerMetadata();
  res.status(200).json({
    name: meta.name,
    version: meta.version,
    transport: meta.transport,
    endpoint: meta.endpoint,
  });
}

export function handleMcpDelete(_req: Request, res: Response) {
  res.status(204).end();
}

export function getMcpInfoHandler(_req: Request, res: Response): void {
  res.json(getMcpServerMetadata());
}

export async function listMcpKeysHandler(req: Request, res: Response): Promise<void> {
  const { user: authUser } = getAuthSession(req);
  const keys = await listUserMcpKeys(authUser.id);
  res.json({ keys });
}

export async function createMcpKeyHandler(req: Request, res: Response): Promise<void> {
  const { user: authUser } = getAuthSession(req);
  const { name } = getValidatedBody<CreateMcpKeyInput>(req);
  const created = await createUserMcpKey(authUser.id, name);
  res.status(201).json(created);
}

export async function revokeMcpKeyHandler(req: Request, res: Response): Promise<void> {
  const { user: authUser } = getAuthSession(req);
  const { id } = mcpKeyIdParamSchema.parse(req.params);
  const deleted = await revokeUserMcpKey(authUser.id, id);
  res.json({ deleted: true, id: deleted.id });
}

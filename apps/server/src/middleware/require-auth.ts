import { fromNodeHeaders } from "better-auth/node";
import type { NextFunction, Request, Response } from "express";
import { auth } from "../auth/index.js";
import { db, eq, user } from "../db/index.js";
import { AppError } from "./error-handler.js";

type AuthSession = NonNullable<Awaited<ReturnType<typeof auth.api.getSession>>>;

const requestSessions = new WeakMap<Request, AuthSession>();

/**
 * Verifies the Better Auth session (via cookie or Bearer token) and attaches it to the request.
 */
export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const session = await auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });

  if (!session) {
    next(new AppError(401, "UNAUTHORIZED", "Authentication required"));
    return;
  }

  const [existingUser] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.id, session.user.id))
    .limit(1);

  if (!existingUser) {
    next(new AppError(401, "UNAUTHORIZED", "Session expired. Please sign in again."));
    return;
  }

  requestSessions.set(req, session);
  next();
}

/**
 * Retrieves the authenticated session previously attached by `requireAuth`.
 */
export function getAuthSession(req: Request): AuthSession {
  const session = requestSessions.get(req);
  if (!session) {
    throw new AppError(401, "UNAUTHORIZED", "Authentication required");
  }
  return session;
}

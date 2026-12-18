import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { ZodType } from "zod";
import { AppError } from "./error-handler.js";

const validatedBodies = new WeakMap<Request, unknown>();

/**
 * Validates `req.body` against a Zod schema and stores the parsed value for downstream handlers.
 */
export function validateBody<T>(schema: ZodType<T>): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.body ?? {});
    if (!parsed.success) {
      next(parsed.error);
      return;
    }

    validatedBodies.set(req, parsed.data);
    next();
  };
}

/**
 * Retrieves the parsed request body previously stored by `validateBody`.
 */
export function getValidatedBody<T>(req: Request): T {
  if (!validatedBodies.has(req)) {
    throw new AppError(
      500,
      "INTERNAL_SERVER_ERROR",
      "Validated body requested before validateBody middleware executed",
    );
  }
  return validatedBodies.get(req) as T;
}

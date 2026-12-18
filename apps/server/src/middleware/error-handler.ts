import { AISDKError, APICallError, LoadAPIKeyError } from "ai";
import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { isProduction } from "../config/env.js";

/**
 * Operational application error carrying an HTTP status code and machine-readable code.
 */
export class AppError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(statusCode: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

/**
 * Fallback handler for unmatched API routes.
 */
export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: `Route not found: ${req.method} ${req.originalUrl}`,
    },
  });
}

/**
 * Centralized Express error handler converting domain, validation, and AI SDK errors
 * into consistent JSON payloads.
 */
export function errorHandler(err: unknown, _req: Request, res: Response, next: NextFunction): void {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
      },
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid request payload",
        details: err.issues,
      },
    });
    return;
  }

  if (err instanceof Error && err.message.startsWith("Missing required environment variable:")) {
    res.status(503).json({
      error: {
        code: "SERVICE_UNAVAILABLE",
        message: err.message,
      },
    });
    return;
  }

  if (LoadAPIKeyError.isInstance(err)) {
    res.status(503).json({
      error: {
        code: "AI_NOT_CONFIGURED",
        message: err.message,
      },
    });
    return;
  }

  if (APICallError.isInstance(err)) {
    const statusCode = err.statusCode && err.statusCode >= 400 ? err.statusCode : 502;
    res.status(statusCode).json({
      error: {
        code: "AI_PROVIDER_ERROR",
        message: err.message,
      },
    });
    return;
  }

  if (AISDKError.isInstance(err)) {
    res.status(502).json({
      error: {
        code: "AI_SDK_ERROR",
        message: err.message,
      },
    });
    return;
  }

  const message = err instanceof Error ? err.message : "Internal server error";
  console.error("Unhandled API Error:", err);

  res.status(500).json({
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: isProduction ? "Internal server error" : message,
    },
  });
}

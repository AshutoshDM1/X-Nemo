import type { Request, Response } from "express";

export function getWelcome(_req: Request, res: Response): void {
  res.json({
    message: "Welcome to the Nemo Express API (Node.js)!",
    status: "healthy",
  });
}

export function getHealth(_req: Request, res: Response): void {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
  });
}

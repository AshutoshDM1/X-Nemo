import type { Request, Response } from "express";
import { AppError } from "../../middleware/error-handler.js";
import { getAuthSession } from "../../middleware/require-auth.js";
import { getValidatedBody } from "../../middleware/validate.js";
import type { ConfirmStatementInput } from "./statements.schema.js";
import { confirmStatementTransactions, parseBankStatementPdf } from "./statements.service.js";

export async function parseStatementHandler(req: Request, res: Response): Promise<void> {
  getAuthSession(req);

  const file = req.file;
  if (!file) {
    throw new AppError(400, "MISSING_FILE", "Please attach a PDF bank statement file.");
  }

  const isPdf =
    file.mimetype === "application/pdf" || file.originalname.toLowerCase().endsWith(".pdf");
  if (!isPdf) {
    throw new AppError(400, "INVALID_FILE_TYPE", "Only PDF bank statements are supported.");
  }

  const result = await parseBankStatementPdf(file.buffer, file.originalname);
  res.json(result);
}

export async function confirmStatementHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const input = getValidatedBody<ConfirmStatementInput>(req);
  const result = await confirmStatementTransactions(user.id, input);
  res.status(201).json(result);
}

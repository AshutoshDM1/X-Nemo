import { Router } from "express";
import multer from "multer";
import { requireAuth } from "../../middleware/require-auth.js";
import { validateBody } from "../../middleware/validate.js";
import { confirmStatementHandler, parseStatementHandler } from "./statements.controller.js";
import { confirmStatementSchema } from "./statements.schema.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
  },
});

export const statementsRouter = Router();

statementsRouter.use(requireAuth);
statementsRouter.post("/parse", upload.single("file"), parseStatementHandler);
statementsRouter.post("/confirm", validateBody(confirmStatementSchema), confirmStatementHandler);

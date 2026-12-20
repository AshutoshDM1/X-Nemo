import { Router } from "express";
import { requireAuth } from "../../middleware/require-auth.js";
import { validateBody } from "../../middleware/validate.js";
import {
  clearMemoriesHandler,
  createMemoryHandler,
  deleteMemoryHandler,
  listMemoriesHandler,
  updateMemoryHandler,
} from "./memory.controller.js";
import { createMemorySchema, updateMemorySchema } from "./memory.schema.js";

export const memoryRouter = Router();

memoryRouter.use(requireAuth);
memoryRouter.get("/", listMemoriesHandler);
memoryRouter.post("/", validateBody(createMemorySchema), createMemoryHandler);
memoryRouter.patch("/:id", validateBody(updateMemorySchema), updateMemoryHandler);
memoryRouter.delete("/:id", deleteMemoryHandler);
memoryRouter.delete("/", clearMemoriesHandler);

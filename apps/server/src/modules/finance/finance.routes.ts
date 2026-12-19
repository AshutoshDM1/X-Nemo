import { Router } from "express";
import { requireAuth } from "../../middleware/require-auth.js";
import { validateBody } from "../../middleware/validate.js";
import {
  completeOnboardingHandler,
  contributeGoalHandler,
  createGoalHandler,
  createIncomeHandler,
  createTransactionHandler,
  deleteBudgetHandler,
  deleteGoalHandler,
  deleteIncomeHandler,
  deleteTransactionHandler,
  getInsightsHandler,
  getProfileHandler,
  getSummaryHandler,
  listBudgetsHandler,
  listGoalsHandler,
  listIncomesHandler,
  listTransactionsHandler,
  saveOnboardingHandler,
  updateGoalHandler,
  updateIncomeHandler,
  updateProfileHandler,
  updateTransactionHandler,
  upsertBudgetHandler,
} from "./finance.controller.js";
import {
  completeOnboardingSchema,
  contributeGoalSchema,
  createGoalSchema,
  createIncomeSchema,
  createTransactionSchema,
  updateGoalSchema,
  updateIncomeSchema,
  updateOnboardingSchema,
  updateProfileSchema,
  updateTransactionSchema,
  upsertBudgetSchema,
} from "./finance.schema.js";

export const financeRouter = Router();

financeRouter.use(requireAuth);

// Profile & Onboarding
financeRouter.get("/profile", getProfileHandler);
financeRouter.put("/profile", validateBody(updateProfileSchema), updateProfileHandler);
financeRouter.put("/onboarding", validateBody(updateOnboardingSchema), saveOnboardingHandler);
financeRouter.post(
  "/onboarding/complete",
  validateBody(completeOnboardingSchema),
  completeOnboardingHandler,
);

// Dashboard Summary & Insights
financeRouter.get("/summary", getSummaryHandler);
financeRouter.get("/insights", getInsightsHandler);

// Incomes
financeRouter.get("/incomes", listIncomesHandler);
financeRouter.post("/incomes", validateBody(createIncomeSchema), createIncomeHandler);
financeRouter.patch("/incomes/:id", validateBody(updateIncomeSchema), updateIncomeHandler);
financeRouter.delete("/incomes/:id", deleteIncomeHandler);

// Transactions
financeRouter.get("/transactions", listTransactionsHandler);
financeRouter.post(
  "/transactions",
  validateBody(createTransactionSchema),
  createTransactionHandler,
);
financeRouter.patch(
  "/transactions/:id",
  validateBody(updateTransactionSchema),
  updateTransactionHandler,
);
financeRouter.delete("/transactions/:id", deleteTransactionHandler);

// Budgets
financeRouter.get("/budgets", listBudgetsHandler);
financeRouter.post("/budgets", validateBody(upsertBudgetSchema), upsertBudgetHandler);
financeRouter.delete("/budgets/:id", deleteBudgetHandler);

// Savings Goals
financeRouter.get("/goals", listGoalsHandler);
financeRouter.post("/goals", validateBody(createGoalSchema), createGoalHandler);
financeRouter.patch("/goals/:id", validateBody(updateGoalSchema), updateGoalHandler);
financeRouter.post(
  "/goals/:id/contribute",
  validateBody(contributeGoalSchema),
  contributeGoalHandler,
);
financeRouter.delete("/goals/:id", deleteGoalHandler);

import type { Request, Response } from "express";
import { getAuthSession } from "../../middleware/require-auth.js";
import { getValidatedBody } from "../../middleware/validate.js";
import {
  type CompleteOnboardingInput,
  type ContributeGoalInput,
  type CreateGoalInput,
  type CreateIncomeInput,
  type CreateTransactionInput,
  summaryQuerySchema,
  transactionsQuerySchema,
  type UpdateGoalInput,
  type UpdateIncomeInput,
  type UpdateOnboardingInput,
  type UpdateProfileInput,
  type UpdateTransactionInput,
  type UpsertBudgetInput,
  uuidParamSchema,
} from "./finance.schema.js";
import {
  completeOnboarding,
  contributeToGoal,
  createGoal,
  createIncome,
  createTransaction,
  deleteBudget,
  deleteGoal,
  deleteIncome,
  deleteTransaction,
  getFinanceSummary,
  getFinancialInsights,
  getHydratedFinancialProfile,
  listBudgets,
  listGoals,
  listIncomes,
  listTransactions,
  saveOnboardingProgress,
  updateFinancialProfile,
  updateGoal,
  updateIncome,
  updateTransaction,
  upsertBudget,
} from "./finance.service.js";

export async function getProfileHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const profile = await getHydratedFinancialProfile(user.id);
  res.json({ profile });
}

export async function updateProfileHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const input = getValidatedBody<UpdateProfileInput>(req);
  const profile = await updateFinancialProfile(user.id, input);
  res.json({ profile });
}

export async function saveOnboardingHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const input = getValidatedBody<UpdateOnboardingInput>(req);
  const profile = await saveOnboardingProgress(user.id, input);
  res.json({ profile });
}

export async function completeOnboardingHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const input = getValidatedBody<CompleteOnboardingInput>(req);
  const profile = await completeOnboarding(user.id, input);
  res.json({ profile });
}

export async function getSummaryHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const { month } = summaryQuerySchema.parse(req.query);
  const summary = await getFinanceSummary(user.id, month);
  res.json(summary);
}

export async function getInsightsHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const insights = await getFinancialInsights(user.id);
  res.json({ insights });
}

export async function listIncomesHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const items = await listIncomes(user.id);
  res.json({ incomes: items });
}

export async function createIncomeHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const input = getValidatedBody<CreateIncomeInput>(req);
  const income = await createIncome(user.id, input);
  res.status(201).json({ income });
}

export async function updateIncomeHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const { id } = uuidParamSchema.parse(req.params);
  const input = getValidatedBody<UpdateIncomeInput>(req);
  const income = await updateIncome(user.id, id, input);
  res.json({ income });
}

export async function deleteIncomeHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const { id } = uuidParamSchema.parse(req.params);
  await deleteIncome(user.id, id);
  res.json({ deleted: true, id });
}

export async function listTransactionsHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const query = transactionsQuerySchema.parse(req.query);
  const items = await listTransactions(user.id, query);
  res.json({ transactions: items });
}

export async function createTransactionHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const input = getValidatedBody<CreateTransactionInput>(req);
  const result = await createTransaction(user.id, input);
  res.status(201).json(result);
}

export async function updateTransactionHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const { id } = uuidParamSchema.parse(req.params);
  const input = getValidatedBody<UpdateTransactionInput>(req);
  const transaction = await updateTransaction(user.id, id, input);
  res.json({ transaction });
}

export async function deleteTransactionHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const { id } = uuidParamSchema.parse(req.params);
  await deleteTransaction(user.id, id);
  res.json({ deleted: true, id });
}

export async function listBudgetsHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const items = await listBudgets(user.id);
  res.json({ budgets: items });
}

export async function upsertBudgetHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const input = getValidatedBody<UpsertBudgetInput>(req);
  const budget = await upsertBudget(user.id, input);
  res.status(201).json({ budget });
}

export async function deleteBudgetHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const { id } = uuidParamSchema.parse(req.params);
  await deleteBudget(user.id, id);
  res.json({ deleted: true, id });
}

export async function listGoalsHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const items = await listGoals(user.id);
  res.json({ goals: items });
}

export async function createGoalHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const input = getValidatedBody<CreateGoalInput>(req);
  const goal = await createGoal(user.id, input);
  res.status(201).json({ goal });
}

export async function updateGoalHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const { id } = uuidParamSchema.parse(req.params);
  const input = getValidatedBody<UpdateGoalInput>(req);
  const goal = await updateGoal(user.id, id, input);
  res.json({ goal });
}

export async function contributeGoalHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const { id } = uuidParamSchema.parse(req.params);
  const input = getValidatedBody<ContributeGoalInput>(req);
  const goal = await contributeToGoal(user.id, id, input);
  res.json({ goal });
}

export async function deleteGoalHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const { id } = uuidParamSchema.parse(req.params);
  await deleteGoal(user.id, id);
  res.json({ deleted: true, id });
}

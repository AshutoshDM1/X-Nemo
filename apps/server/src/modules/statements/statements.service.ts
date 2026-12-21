import { Output } from "ai";
import { extractText } from "unpdf";
import { generateTextWithFallback } from "../../ai/index.js";
import { and, db, eq, incomes, transactions } from "../../db/index.js";
import { AppError } from "../../middleware/error-handler.js";
import { getFinanceSummary } from "../finance/finance.service.js";
import {
  notifyBudgetAndCashflowEvents,
  notifyStatementImported,
} from "../notifications/notifications.service.js";
import {
  type ConfirmStatementInput,
  type StatementExtractionResult,
  statementExtractionSchema,
} from "./statements.schema.js";

const MAX_STATEMENT_CHARS = 60_000;

export async function parseBankStatementPdf(
  buffer: Buffer,
  fileName: string,
): Promise<StatementExtractionResult & { fileName: string; pageCount: number }> {
  const header = buffer.subarray(0, 5).toString("ascii");
  if (!header.startsWith("%PDF-")) {
    throw new AppError(
      422,
      "UNPROCESSABLE_STATEMENT",
      "The uploaded file does not appear to be a valid PDF document.",
    );
  }

  let extractedText = "";
  let pageCount = 0;

  try {
    const result = await extractText(new Uint8Array(buffer), { mergePages: true });
    pageCount = result.totalPages;
    extractedText = (Array.isArray(result.text) ? result.text.join("\n") : result.text).trim();
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    if (/password|encrypt/i.test(message)) {
      throw new AppError(
        422,
        "ENCRYPTED_STATEMENT",
        "This PDF is password-protected. Please upload an unlocked bank statement or enter your details manually.",
      );
    }
    throw new AppError(
      422,
      "UNPROCESSABLE_STATEMENT",
      "We couldn't read this PDF file. Please try another statement or continue manually.",
    );
  }

  if (extractedText.length < 40) {
    throw new AppError(
      422,
      "SCANNED_OR_EMPTY_STATEMENT",
      "No readable text was found in this PDF (it may be a scanned image). Please upload a text-based bank statement or enter your details manually.",
    );
  }

  const clippedText =
    extractedText.length > MAX_STATEMENT_CHARS
      ? `${extractedText.slice(0, MAX_STATEMENT_CHARS)}\n[TRUNCATED]`
      : extractedText;

  const { result: parseRes } = await generateTextWithFallback(
    {
      output: Output.object({ schema: statementExtractionSchema }),
      system: [
        "You are a precise financial data extractor for Nemo.",
        "Extract all individual bank transactions from the provided bank statement text.",
        "Rules:",
        "- Convert all dates to YYYY-MM-DD (if year is missing, infer from statement period).",
        "- Amounts must always be positive numbers; use `type: 'income'` for credits/deposits/salary and `type: 'expense'` for debits/purchases/bills/withdrawals.",
        "- Categorize each transaction accurately by merchant/source into one of: housing, groceries, transportation, utilities, shopping, entertainment, subscriptions, healthcare, income, other.",
        "- Merchant categorization hints: Amazon/Flipkart/Myntra/e-commerce/retail -> shopping; Swiggy/Zomato/BigBasket/Blinkit/supermarkets -> groceries; electricity/water/gas/broadband/mobile recharge -> utilities; rent/landlord -> housing; Netflix/Spotify/Apple/SaaS -> subscriptions; Uber/Ola/metro/fuel -> transportation.",
        "- For `suggestedIncomeSources`, include ONLY clear non-UPI company/employer salary or payroll direct deposits (e.g., 'ACME CORP SALARY', 'NEFT PAYROLL'). NEVER include any UPI transaction (e.g. 'UPI/...', '@ok...', '@ybl...', peer-to-peer transfers, or refunds).",
        "- Ignore running balance columns, headers, footers, and page numbers.",
        "- Compute summary totals accurately from the extracted transactions, list top spending categories, detect recurring subscriptions if any, and write a concise 1-2 sentence summary note.",
      ].join("\n"),
      prompt: `File: ${fileName}\nPages: ${pageCount}\n\nStatement Text:\n${clippedText}`,
    },
    "StatementParse",
  );
  const output = parseRes.output as StatementExtractionResult;

  const filteredSuggestedIncomeSources = (output.suggestedIncomeSources ?? []).filter(
    (s) => !/\bupi\b|@/i.test(s.source) && !/\bupi\b|@/i.test(s.reason),
  );

  return {
    fileName,
    pageCount,
    transactions: output.transactions,
    suggestedIncomeSources: filteredSuggestedIncomeSources,
    summary: output.summary,
  };
}

export async function confirmStatementTransactions(userId: string, input: ConfirmStatementInput) {
  const result = await db.transaction(async (tx) => {
    if (input.replaceOnboardingEstimates) {
      await tx
        .delete(transactions)
        .where(and(eq(transactions.userId, userId), eq(transactions.source, "onboarding")));
    }

    const rowsToInsert = input.transactions.map((item) => {
      const parsedDate = new Date(item.date);
      const validDate = Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate;

      return {
        userId,
        type: item.type,
        amount: item.amount,
        category: item.category.trim().toLowerCase(),
        description: item.description,
        date: validDate,
        isEstimated: false,
        source: "statement" as const,
      };
    });

    const inserted = await tx.insert(transactions).values(rowsToInsert).returning();

    if (input.confirmedIncomeSources.length > 0) {
      await tx.insert(incomes).values(
        input.confirmedIncomeSources.map((inc) => ({
          userId,
          source: inc.source,
          amount: inc.amount,
          frequency: "monthly",
          isEstimated: false,
        })),
      );
    }

    return {
      importedCount: inserted.length,
    };
  });

  await notifyStatementImported(userId, result.importedCount);
  const summary = await getFinanceSummary(userId);
  await notifyBudgetAndCashflowEvents(userId, {
    currency: summary.currency,
    totalMonthlyIncome: summary.totalMonthlyIncome,
    availableBalance: summary.availableBalance,
    budgetStatus: summary.budgetStatus,
  });

  return result;
}

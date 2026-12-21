import type { Tool } from "ai";

const DEFAULT_TOOL_TIMEOUT_MS = 15_000;
const DEFAULT_MAX_RETRIES = 1;

// Write/mutation tools that must never be automatically retried after a timeout or error
// to prevent duplicate records, double contributions, or false 404s on deletes.
const NON_RETRYABLE_TOOLS = new Set([
  "createTransaction",
  "createIncome",
  "createGoal",
  "contributeToGoal",
  "deleteTransaction",
  "deleteIncome",
  "deleteBudget",
  "deleteGoal",
  "saveMemory",
  "deleteMemory",
]);

async function runWithTimeout<T>(
  fn: () => Promise<T>,
  timeoutMs: number,
  toolName: string,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      fn(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error(`Tool "${toolName}" timed out after ${Math.round(timeoutMs / 1000)}s`));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Wraps every tool's `execute` handler with a strict execution timeout and a
 * one-time automatic retry on failure or timeout for read-only / idempotent tools.
 * Non-idempotent write tools are never auto-retried.
 */
export function withToolTimeoutAndRetry<T extends Record<string, Tool<any, any>>>(
  tools: T,
  options?: { timeoutMs?: number; maxRetries?: number },
): T {
  const timeoutMs = options?.timeoutMs ?? DEFAULT_TOOL_TIMEOUT_MS;
  const maxRetries = options?.maxRetries ?? DEFAULT_MAX_RETRIES;

  const wrapped: Record<string, Tool<any, any>> = {};

  for (const [name, toolDef] of Object.entries(tools)) {
    const originalExecute = toolDef.execute;
    if (typeof originalExecute !== "function") {
      wrapped[name] = toolDef;
      continue;
    }

    const effectiveRetries = NON_RETRYABLE_TOOLS.has(name) ? 0 : maxRetries;

    wrapped[name] = {
      ...toolDef,
      execute: async (input: unknown, execOptions: unknown) => {
        let lastError: unknown;
        for (let attempt = 0; attempt <= effectiveRetries; attempt += 1) {
          try {
            return await runWithTimeout(
              () =>
                Promise.resolve(
                  (originalExecute as (i: unknown, o: unknown) => unknown)(input, execOptions),
                ),
              timeoutMs,
              name,
            );
          } catch (err) {
            lastError = err;
            console.warn(
              `[AI Tool] "${name}" attempt ${attempt + 1}/${effectiveRetries + 1} failed:`,
              err instanceof Error ? err.message : err,
            );
          }
        }
        throw lastError instanceof Error
          ? lastError
          : new Error(`Tool "${name}" failed after ${effectiveRetries + 1} attempts.`);
      },
    };
  }

  return wrapped as T;
}

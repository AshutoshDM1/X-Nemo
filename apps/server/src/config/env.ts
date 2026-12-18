import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const candidateEnvPaths = [
  path.resolve(currentDir, "../../.env"),
  path.resolve(currentDir, "../.env"),
];

const envPath = candidateEnvPaths.find((candidate) => fs.existsSync(candidate));
if (envPath) {
  config({ path: envPath });
}

/**
 * Reads a required environment variable without fallback defaults.
 * Throws immediately at runtime if the variable is unset or blank.
 */
export function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const isProduction = process.env.NODE_ENV === "production";

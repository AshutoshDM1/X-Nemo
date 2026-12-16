import { config } from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const libDir = path.dirname(fileURLToPath(import.meta.url));
const packageRoot = path.resolve(libDir, '../..');
config({ path: path.join(packageRoot, '.env') });

const rawClientUrl = process.env.CLIENT_URL;
if (!rawClientUrl) {
  throw new Error('Missing required environment variable: CLIENT_URL');
}

const betterAuthUrl = process.env.BETTER_AUTH_URL;
if (!betterAuthUrl) {
  throw new Error(
    'Missing required environment variable: BETTER_AUTH_URL',
  );
}

/**
 * Parse client URLs from environment variable (supports JSON array or comma-separated list)
 */
function parseClientUrls(clientUrlInput: string): string[] {
  try {
    const trimmed = clientUrlInput.trim();
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.map((url) => String(url).trim()).filter(Boolean);
      }
    }
    return trimmed
      .split(',')
      .map((url) => url.trim())
      .filter(Boolean);
  } catch {
    return [clientUrlInput.trim()];
  }
}

const clientUrls = parseClientUrls(rawClientUrl);

/**
 * Allowed trusted origins for CORS and Better Auth callbacks
 */
export const origins = Array.from(new Set([...clientUrls, betterAuthUrl]));
export const trustedOrigins = origins;

export const isProduction = process.env.NODE_ENV === 'production';

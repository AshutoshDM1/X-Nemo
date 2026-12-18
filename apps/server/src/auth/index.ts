/**
 * Centralized Better Auth Server Exports
 * Configured in src/lib/auth.ts and src/lib/origins.ts
 */
export { type Auth, auth } from "./lib/auth.js";
export { isProduction, origins, trustedOrigins } from "./lib/origins.js";

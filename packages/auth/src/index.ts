/**
 * Centralized Better Auth Server Exports
 * Configured in src/lib/auth.ts and src/lib/origins.ts
 */
export { auth, type Auth } from './lib/auth.js';
export { origins, trustedOrigins, isProduction } from './lib/origins.js';

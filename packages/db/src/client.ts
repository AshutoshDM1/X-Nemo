import { config } from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema/index.js';

const srcDir = path.dirname(fileURLToPath(import.meta.url));
const workspaceRoot = path.resolve(srcDir, '../../..');
const packageRoot = path.resolve(srcDir, '..');
config({ path: path.join(workspaceRoot, '.env') });
config({ path: path.join(packageRoot, '.env'), override: true });

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL environment variable is required');
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export const db = drizzle({ client: pool, schema } as any);
export type Database = typeof db;

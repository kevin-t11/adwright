import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { env } from "@/config/env";
import * as schema from "./schema";

const store = globalThis as typeof globalThis & { __pgPool?: Pool };

const pool = (store.__pgPool ??= new Pool({
  connectionString: env.DATABASE_URL,
  max: env.DATABASE_POOL_SIZE,
  ssl: env.DATABASE_SSL ? { rejectUnauthorized: false } : undefined,
}));

export const db = drizzle(pool, { schema });
export { schema };

import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { db, schema } from "@/db/client";
import { AppError, notFound } from "@/modules/core/errors";
import { newId } from "@/modules/core/ids";

const MAX_ACTIVE_KEYS = 20;
const hashKey = (key: string) => createHash("sha256").update(key).digest("hex");

export async function createApiKey(accountId: string, name: string) {
  const active = await db.query.apiKeys.findMany({
    where: and(eq(schema.apiKeys.accountId, accountId), isNull(schema.apiKeys.revokedAt)),
  });
  if (active.length >= MAX_ACTIVE_KEYS)
    throw new AppError("conflict", `An account can hold ${MAX_ACTIVE_KEYS} active keys.`);
  const key = `aw_live_${randomBytes(24).toString("base64url")}`;
  const id = newId("key");
  await db
    .insert(schema.apiKeys)
    .values({ id, accountId, name, prefix: key.slice(0, 12), hash: hashKey(key) });
  return { id, name, key, prefix: key.slice(0, 12) };
}

export async function listApiKeys(accountId: string) {
  const rows = await db.query.apiKeys.findMany({
    where: eq(schema.apiKeys.accountId, accountId),
    orderBy: (t, { desc }) => desc(t.createdAt),
  });
  return rows.map((k) => ({
    id: k.id,
    name: k.name,
    prefix: k.prefix,
    last_used_at: k.lastUsedAt,
    revoked_at: k.revokedAt,
    created_at: k.createdAt,
  }));
}

export async function revokeApiKey(accountId: string, keyId: string) {
  const updated = await db
    .update(schema.apiKeys)
    .set({ revokedAt: new Date() })
    .where(and(eq(schema.apiKeys.id, keyId), eq(schema.apiKeys.accountId, accountId)))
    .returning();
  if (updated.length === 0) throw notFound("API key");
}

export async function accountIdForApiKey(key: string): Promise<string | null> {
  const row = await db.query.apiKeys.findFirst({
    where: and(eq(schema.apiKeys.hash, hashKey(key)), isNull(schema.apiKeys.revokedAt)),
  });
  if (!row) return null;
  await db
    .update(schema.apiKeys)
    .set({ lastUsedAt: new Date() })
    .where(eq(schema.apiKeys.id, row.id));
  return row.accountId;
}

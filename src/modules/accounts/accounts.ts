import "server-only";
import { eq, sql } from "drizzle-orm";
import { env } from "@/config/env";
import { db, schema } from "@/db/client";
import { AppError } from "@/modules/core/errors";
import { newId } from "@/modules/core/ids";

export type Account = typeof schema.accounts.$inferSelect;

export async function ensureAccount(clerkUserId: string, email?: string | null): Promise<Account> {
  const existing = await db.query.accounts.findFirst({
    where: eq(schema.accounts.clerkUserId, clerkUserId),
  });
  if (existing) return existing;
  const id = newId("acct");
  await db
    .insert(schema.accounts)
    .values({ id, clerkUserId, email: email ?? null, credits: 0 })
    .onConflictDoNothing();
  const account = await db.query.accounts.findFirst({
    where: eq(schema.accounts.clerkUserId, clerkUserId),
  });
  if (!account) throw new AppError("internal", "Could not create account");
  if (account.id === id && env.SIGNUP_CREDITS > 0) {
    await grantCredits(account.id, env.SIGNUP_CREDITS, "signup_grant");
    return { ...account, credits: env.SIGNUP_CREDITS };
  }
  return account;
}

export async function getAccount(accountId: string): Promise<Account> {
  const account = await db.query.accounts.findFirst({ where: eq(schema.accounts.id, accountId) });
  if (!account) throw new AppError("unauthorized", "Account not found");
  return account;
}

export async function grantCredits(
  accountId: string,
  amount: number,
  reason: string,
  refId?: string,
) {
  await db.transaction(async (tx) => {
    await tx
      .update(schema.accounts)
      .set({ credits: sql`${schema.accounts.credits} + ${amount}` })
      .where(eq(schema.accounts.id, accountId));
    await tx
      .insert(schema.creditEntries)
      .values({ id: newId("cred"), accountId, amount, reason, refId });
  });
}

export async function spendCredits(
  accountId: string,
  amount: number,
  reason: string,
  refId: string,
) {
  if (amount <= 0) return;
  const updated = await db
    .update(schema.accounts)
    .set({ credits: sql`${schema.accounts.credits} - ${amount}` })
    .where(sql`${schema.accounts.id} = ${accountId} and ${schema.accounts.credits} >= ${amount}`)
    .returning({ credits: schema.accounts.credits });
  if (updated.length === 0) {
    const { credits } = await getAccount(accountId);
    throw new AppError(
      "insufficient_credits",
      `This needs ${amount} credits and the account has ${credits}.`,
      { required: amount, available: credits },
    );
  }
  await db
    .insert(schema.creditEntries)
    .values({ id: newId("cred"), accountId, amount: -amount, reason, refId });
}

export async function creditBalance(accountId: string) {
  const { credits } = await getAccount(accountId);
  const [row] = await db
    .select({ granted: sql<number>`coalesce(sum(${schema.creditEntries.amount}), 0)::int` })
    .from(schema.creditEntries)
    .where(
      sql`${schema.creditEntries.accountId} = ${accountId} and ${schema.creditEntries.reason} like '%grant%'`,
    );
  return {
    object: "credit_balance" as const,
    credits,
    granted: Math.max(row?.granted ?? 0, credits),
    usd_per_credit: 0.01,
  };
}

export async function creditHistory(accountId: string, limit = 50) {
  const rows = await db.query.creditEntries.findMany({
    where: eq(schema.creditEntries.accountId, accountId),
    orderBy: (t, { desc }) => desc(t.createdAt),
    limit,
  });
  return rows.map((r) => ({
    id: r.id,
    amount: r.amount,
    reason: r.reason,
    ref_id: r.refId,
    created_at: r.createdAt,
  }));
}

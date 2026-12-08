import "server-only";
import { createHmac, randomBytes } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db/client";
import { notFound } from "@/modules/core/errors";
import { newId } from "@/modules/core/ids";

export const WEBHOOK_EVENTS = ["asset.ready", "asset.failed", "brand.created"] as const;
export type WebhookEvent = (typeof WEBHOOK_EVENTS)[number];

export const webhookInput = z.object({
  url: z.string().url(),
  events: z
    .array(z.enum(WEBHOOK_EVENTS))
    .min(1)
    .default([...WEBHOOK_EVENTS]),
});

type WebhookRow = typeof schema.webhooks.$inferSelect;
const serialize = (w: WebhookRow) => ({
  id: w.id,
  object: "webhook" as const,
  url: w.url,
  events: w.events,
  created_at: w.createdAt,
});

export async function createWebhook(accountId: string, input: z.infer<typeof webhookInput>) {
  const secret = `whsec_${randomBytes(24).toString("base64url")}`;
  const [row] = await db
    .insert(schema.webhooks)
    .values({ id: newId("wh"), accountId, url: input.url, events: input.events, secret })
    .returning();
  return { ...serialize(row), secret };
}

export async function listWebhooks(accountId: string) {
  const rows = await db.query.webhooks.findMany({
    where: eq(schema.webhooks.accountId, accountId),
  });
  return rows.map(serialize);
}

async function getRow(accountId: string, id: string) {
  const row = await db.query.webhooks.findFirst({
    where: and(eq(schema.webhooks.id, id), eq(schema.webhooks.accountId, accountId)),
  });
  if (!row) throw notFound("Webhook");
  return row;
}

export async function getWebhook(accountId: string, id: string) {
  const row = await getRow(accountId, id);
  const deliveries = await db
    .select()
    .from(schema.webhookDeliveries)
    .where(eq(schema.webhookDeliveries.webhookId, id))
    .orderBy(desc(schema.webhookDeliveries.createdAt))
    .limit(20);
  return {
    ...serialize(row),
    recent_deliveries: deliveries.map((d) => ({
      id: d.id,
      event: d.event,
      status: d.status,
      error: d.error,
      duration_ms: d.durationMs,
      created_at: d.createdAt,
    })),
  };
}

export async function deleteWebhook(accountId: string, id: string) {
  await getRow(accountId, id);
  await db.delete(schema.webhooks).where(eq(schema.webhooks.id, id));
  return { id, object: "webhook" as const, deleted: true };
}

export function signPayload(secret: string, timestamp: number, body: string) {
  return createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
}

export async function emitEvent(accountId: string, event: WebhookEvent, data: unknown) {
  const hooks = await db.query.webhooks.findMany({
    where: eq(schema.webhooks.accountId, accountId),
  });
  const body = JSON.stringify({
    id: newId("evt"),
    type: event,
    created_at: new Date().toISOString(),
    data,
  });
  await Promise.all(
    hooks
      .filter((h) => h.events.includes(event))
      .map(async (hook) => {
        const timestamp = Math.floor(Date.now() / 1000);
        const started = performance.now();
        let status: number | null = null;
        let error: string | null = null;
        for (let attempt = 0; attempt < 3; attempt++) {
          try {
            const res = await fetch(hook.url, {
              method: "POST",
              headers: {
                "content-type": "application/json",
                "x-adwright-event": event,
                "x-adwright-timestamp": String(timestamp),
                "x-adwright-signature": `v1=${signPayload(hook.secret, timestamp, body)}`,
              },
              body,
              signal: AbortSignal.timeout(10000),
            });
            status = res.status;
            error = res.ok ? null : `HTTP ${res.status}`;
            if (res.ok) break;
          } catch (e) {
            error = e instanceof Error ? e.message : "delivery failed";
          }
          await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
        }
        await db.insert(schema.webhookDeliveries).values({
          id: newId("whd"),
          webhookId: hook.id,
          event,
          status,
          error,
          durationMs: Math.round(performance.now() - started),
        });
      }),
  );
}

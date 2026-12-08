import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db/client";
import type { AssetKind, AssetVersion } from "@/db/schema";
import { grantCredits, spendCredits } from "@/modules/accounts/accounts";
import { getBrand } from "@/modules/brands/brands";
import { AppError, notFound } from "@/modules/core/errors";
import { newId } from "@/modules/core/ids";
import { nowIso } from "@/modules/core/time";
import { getProduct, getProductRow } from "@/modules/products/products";
import { publicUrl } from "@/modules/storage/storage";
import { getUploadRows } from "@/modules/uploads/uploads";
import { emitEvent } from "@/modules/webhooks/webhooks";
import { ASPECT_RATIOS, CREDITS, type AspectRatio } from "./formats";
import {
  COPY_PLATFORMS,
  generateCopyAsset,
  generateGraphicAsset,
  generateImageAsset,
  generateVoiceoverAsset,
  VOICES,
  type GenerationContext,
  type GenerationResult,
} from "./generators";

type AssetRow = typeof schema.assets.$inferSelect;

const store = globalThis as typeof globalThis & { __assetJobs?: Map<string, Promise<Asset>> };
const pending = (store.__assetJobs ??= new Map());

const common = {
  brand_id: z.string().optional(),
  product_id: z.string().optional(),
  reference_ids: z.array(z.string()).max(6).default([]).describe("Upload ids to use as references"),
};

export const createAssetInput = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("image"),
    prompt: z.string().min(3).max(4000),
    aspect_ratio: z.enum(ASPECT_RATIOS).default("1:1"),
    ...common,
  }),
  z.object({
    type: z.literal("graphic"),
    prompt: z
      .string()
      .min(3)
      .max(4000)
      .describe("What the graphic says and shows; text is drawn exactly as written"),
    aspect_ratio: z.enum(ASPECT_RATIOS).default("1:1"),
    transparent: z.boolean().default(false),
    ...common,
  }),
  z.object({
    type: z.literal("voiceover"),
    script: z.string().min(1).max(4000),
    voice_id: z.enum(VOICES.map((v) => v.id) as [string, ...string[]]).default("marin"),
    direction: z.string().max(500).optional().describe("How to read it, e.g. warm and slow"),
    brand_id: z.string().optional(),
  }),
  z.object({
    type: z.literal("copy"),
    prompt: z.string().min(3).max(4000),
    platform: z.enum(COPY_PLATFORMS).default("meta"),
    count: z.number().int().min(1).max(6).default(3),
    ...common,
  }),
]);
export type CreateAssetInput = z.infer<typeof createAssetInput>;

const generators: Record<AssetKind, (ctx: GenerationContext) => Promise<GenerationResult>> = {
  image: generateImageAsset,
  graphic: generateGraphicAsset,
  voiceover: generateVoiceoverAsset,
  copy: generateCopyAsset,
};

export function serializeAsset(a: AssetRow) {
  const latestReady = [...a.versions].reverse().find((v) => v.status === "ready");
  const latest = a.versions.at(-1);
  return {
    id: a.id,
    object: "asset" as const,
    type: a.kind,
    status: a.status,
    name: a.name,
    aspect_ratio: a.aspectRatio,
    brand_id: a.brandId,
    product_id: a.productId,
    versions: a.versions.length,
    credits_per_version: a.creditsPerVersion,
    output: latestReady
      ? {
          url: latestReady.storageKey ? publicUrl(latestReady.storageKey) : null,
          mime_type: latestReady.mimeType ?? null,
          width: latestReady.width ?? null,
          height: latestReady.height ?? null,
          duration_seconds: latestReady.durationSeconds ?? null,
          data: latestReady.data ?? null,
        }
      : null,
    failure_reason: latest?.status === "failed" ? latest.failureReason : undefined,
    created_at: a.createdAt,
    updated_at: a.updatedAt,
  };
}
export type Asset = ReturnType<typeof serializeAsset>;

const STALE_MS = 10 * 60 * 1000;

async function getRow(accountId: string, id: string): Promise<AssetRow> {
  const row = await db.query.assets.findFirst({
    where: and(eq(schema.assets.id, id), eq(schema.assets.accountId, accountId)),
  });
  if (!row) throw notFound("Asset");
  const stale =
    row.status === "generating" &&
    !pending.has(id) &&
    Date.now() - row.updatedAt.getTime() > STALE_MS;
  return stale ? failStale(row) : row;
}

async function failStale(row: AssetRow) {
  const versions = row.versions.map((v) =>
    v.status === "generating"
      ? { ...v, status: "failed" as const, failureReason: "Generation was interrupted" }
      : v,
  );
  await grantCredits(row.accountId, row.creditsPerVersion, "refund_interrupted_generation", row.id);
  const [updated] = await db
    .update(schema.assets)
    .set({
      versions,
      status: versions.some((v) => v.status === "ready") ? "ready" : "failed",
      updatedAt: new Date(),
    })
    .where(eq(schema.assets.id, row.id))
    .returning();
  return updated;
}

async function buildContext(
  row: AssetRow,
  prompt: string,
  previous: AssetVersion | null,
): Promise<GenerationContext> {
  const referenceIds = (row.options.reference_ids as string[] | undefined) ?? [];
  const product = row.productId ? await getProduct(row.accountId, row.productId) : null;
  const references = await getUploadRows(row.accountId, [
    ...new Set([...(product?.image_ids ?? []), ...referenceIds]),
  ]);
  return {
    accountId: row.accountId,
    prompt,
    aspectRatio: (row.aspectRatio ?? "1:1") as AspectRatio,
    options: row.options,
    brand: row.brandId ? await getBrand(row.accountId, row.brandId) : null,
    product,
    references,
    previous,
  };
}

async function runGeneration(assetId: string, accountId: string, versionIndex: number) {
  const row = await getRow(accountId, assetId);
  const version = row.versions[versionIndex];
  const previous =
    versionIndex > 0
      ? (row.versions
          .slice(0, versionIndex)
          .reverse()
          .find((v) => v.status === "ready") ?? null)
      : null;
  let patch: Partial<AssetVersion>;
  try {
    const result = await generators[row.kind](await buildContext(row, version.prompt, previous));
    patch = { ...result, status: "ready" };
  } catch (error) {
    console.error(`[assets] ${row.kind} ${assetId} failed`, error);
    const reason =
      error instanceof AppError
        ? error.message
        : `The ${row.kind} couldn't be made. Your credits were refunded; try again.`;
    patch = { status: "failed", failureReason: reason };
    await grantCredits(accountId, row.creditsPerVersion, "refund_failed_generation", assetId);
  }
  const fresh = await getRow(accountId, assetId);
  const versions = fresh.versions.map((v, i) => (i === versionIndex ? { ...v, ...patch } : v));
  const hasReady = versions.some((v) => v.status === "ready");
  const name =
    fresh.versions.length === 1 &&
    patch.status === "ready" &&
    (patch.data as { name?: string })?.name
      ? (patch.data as { name: string }).name
      : fresh.name;
  const [updated] = await db
    .update(schema.assets)
    .set({ versions, name, status: hasReady ? "ready" : "failed", updatedAt: new Date() })
    .where(eq(schema.assets.id, assetId))
    .returning();
  const asset = serializeAsset(updated);
  await emitEvent(
    accountId,
    patch.status === "ready" ? "asset.ready" : "asset.failed",
    asset,
  ).catch((e) => console.error("[webhooks] emit failed", e));
  return asset;
}

function start(assetId: string, accountId: string, versionIndex: number) {
  const job = runGeneration(assetId, accountId, versionIndex).finally(() =>
    pending.delete(assetId),
  );
  pending.set(assetId, job);
  return job;
}

function defaultName(input: CreateAssetInput) {
  const text = input.type === "voiceover" ? input.script : input.prompt;
  const words = text.split(/\s+/).slice(0, 5).join(" ");
  return words.length > 40 ? `${words.slice(0, 40)}…` : words;
}

export async function createAsset(accountId: string, input: CreateAssetInput, waitMs = 0) {
  if ("brand_id" in input && input.brand_id) await getBrand(accountId, input.brand_id);
  if ("product_id" in input && input.product_id) await getProductRow(accountId, input.product_id);
  if ("reference_ids" in input) await getUploadRows(accountId, input.reference_ids);

  const id = newId("asset");
  const credits = CREDITS[input.type];
  await spendCredits(accountId, credits, `create_${input.type}`, id);
  const { type, ...options } = input;
  const prompt = input.type === "voiceover" ? input.script : input.prompt;
  await db.insert(schema.assets).values({
    id,
    accountId,
    kind: type,
    status: "generating",
    name: defaultName(input),
    brandId: ("brand_id" in input && input.brand_id) || null,
    productId: ("product_id" in input && input.product_id) || null,
    aspectRatio: "aspect_ratio" in input ? input.aspect_ratio : null,
    options,
    versions: [{ prompt, status: "generating", createdAt: nowIso() }],
    creditsPerVersion: credits,
  });
  const job = start(id, accountId, 0);
  return waitFor(accountId, id, job, waitMs);
}

export const reviseAssetInput = z.object({
  message: z.string().min(2).max(2000).describe("What to change, in plain words"),
  script: z.string().max(4000).optional().describe("Voiceovers: the new script"),
  voice_id: z.string().optional(),
});

export async function reviseAsset(
  accountId: string,
  assetId: string,
  input: z.infer<typeof reviseAssetInput>,
  waitMs = 0,
) {
  const row = await getRow(accountId, assetId);
  if (row.status === "generating" || pending.has(assetId))
    throw new AppError("conflict", "This asset is still generating. Check it again shortly.");
  if (!row.versions.some((v) => v.status === "ready"))
    throw new AppError("conflict", "Only an asset with a finished version can be revised.");
  await spendCredits(accountId, row.creditsPerVersion, `revise_${row.kind}`, assetId);
  const options = { ...row.options };
  if (row.kind === "voiceover") {
    if (input.script) options.script = input.script;
    if (input.voice_id) options.voice_id = input.voice_id;
    options.direction = input.message;
  }
  const versions: AssetVersion[] = [
    ...row.versions,
    { prompt: input.message, status: "generating", createdAt: nowIso() },
  ];
  await db
    .update(schema.assets)
    .set({ versions, options, status: "generating", updatedAt: new Date() })
    .where(eq(schema.assets.id, assetId));
  const job = start(assetId, accountId, versions.length - 1);
  return waitFor(accountId, assetId, job, waitMs);
}

async function waitFor(accountId: string, assetId: string, job: Promise<Asset>, waitMs: number) {
  if (waitMs <= 0) return serializeAsset(await getRow(accountId, assetId));
  const timeout = new Promise<null>((r) => setTimeout(() => r(null), waitMs));
  return (await Promise.race([job, timeout])) ?? serializeAsset(await getRow(accountId, assetId));
}

export async function getAsset(accountId: string, assetId: string, waitMs = 0) {
  const job = pending.get(assetId);
  if (job && waitMs > 0) {
    await getRow(accountId, assetId);
    return waitFor(accountId, assetId, job, waitMs);
  }
  return serializeAsset(await getRow(accountId, assetId));
}

export async function listAssets(
  accountId: string,
  opts: { limit?: number; type?: AssetKind } = {},
) {
  const rows = await db
    .select()
    .from(schema.assets)
    .where(
      opts.type
        ? and(eq(schema.assets.accountId, accountId), eq(schema.assets.kind, opts.type))
        : eq(schema.assets.accountId, accountId),
    )
    .orderBy(desc(schema.assets.createdAt))
    .limit(Math.min(opts.limit ?? 30, 100));
  return rows.map(serializeAsset);
}

export { VOICES, CREDITS };

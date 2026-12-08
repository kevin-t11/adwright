import "server-only";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db/client";
import type { BrandProfile } from "@/db/schema";
import { generateObject } from "@/modules/ai/models";
import { notFound } from "@/modules/core/errors";
import { newId } from "@/modules/core/ids";
import { emitEvent } from "@/modules/webhooks/webhooks";
import { readWebsite } from "./read-website";

type BrandRow = typeof schema.brands.$inferSelect;

export const brandInput = z.object({
  name: z.string().min(1).max(120),
  description: z.string().min(1).max(2000).describe("What the business does and sells"),
  tagline: z.string().max(200).optional(),
  industry: z.string().max(120).optional(),
  tone_of_voice: z.string().max(300).optional(),
  target_audience: z.string().max(500).optional(),
  value_proposition: z.string().max(500).optional(),
  key_messaging: z.array(z.string().max(200)).max(8).optional(),
  colors: z
    .array(z.string().regex(/^#[0-9a-fA-F]{6}$/))
    .max(6)
    .optional(),
  phone: z.string().max(40).optional(),
  address: z.string().max(300).optional(),
  website_url: z.string().url().optional(),
});
export type BrandInput = z.infer<typeof brandInput>;

export function serializeBrand(b: BrandRow) {
  const p = b.profile;
  return {
    id: b.id,
    object: "brand" as const,
    name: b.name,
    description: b.description,
    website_url: b.websiteUrl,
    tagline: p.tagline ?? null,
    industry: p.industry ?? null,
    tone_of_voice: p.toneOfVoice ?? null,
    target_audience: p.targetAudience ?? null,
    value_proposition: p.valueProposition ?? null,
    key_messaging: p.keyMessaging ?? [],
    colors: p.colors ?? [],
    logo_url: p.logoUrl ?? null,
    phone: p.phone ?? null,
    address: p.address ?? null,
    created_at: b.createdAt,
  };
}
export type Brand = ReturnType<typeof serializeBrand>;

const toProfile = (i: BrandInput, extra: Partial<BrandProfile> = {}): BrandProfile => ({
  tagline: i.tagline,
  industry: i.industry,
  toneOfVoice: i.tone_of_voice,
  targetAudience: i.target_audience,
  valueProposition: i.value_proposition,
  keyMessaging: i.key_messaging,
  colors: i.colors,
  phone: i.phone,
  address: i.address,
  ...extra,
});

export async function createBrand(
  accountId: string,
  input: BrandInput,
  extra?: Partial<BrandProfile>,
) {
  const id = newId("brand");
  const [row] = await db
    .insert(schema.brands)
    .values({
      id,
      accountId,
      name: input.name,
      description: input.description,
      websiteUrl: input.website_url ?? null,
      profile: toProfile(input, extra),
    })
    .returning();
  const brand = serializeBrand(row);
  await emitEvent(accountId, "brand.created", brand).catch((e) =>
    console.error("[webhooks] emit failed", e),
  );
  return brand;
}

const extracted = brandInput.omit({ website_url: true }).extend({
  products: z
    .array(
      z.object({
        name: z.string(),
        description: z.string(),
        price: z.string().optional(),
        page_url: z.string().optional(),
        image_url: z.string().optional(),
      }),
    )
    .max(8)
    .describe("The main products or services, if the site lists them"),
});

export async function createBrandFromUrl(accountId: string, url: string) {
  const normalized = new URL(url.includes("://") ? url : `https://${url}`);
  const existing = await db.query.brands.findMany({
    where: eq(schema.brands.accountId, accountId),
  });
  const same = existing.find((b) => b.websiteUrl && new URL(b.websiteUrl).host === normalized.host);
  if (same) return { brand: serializeBrand(same), created: false, products: [] };

  const site = await readWebsite(normalized.toString());
  const result = await generateObject({
    schema: extracted,
    system:
      "You are a brand strategist. From a business's website, extract a precise brand profile for making ads. Use only facts on the page; leave fields out rather than guess. Colors must be the brand's real hex colors from the CSS candidates, primary first.",
    prompt: `URL: ${site.url}\nTitle: ${site.title}\nDescription: ${site.description}\nColor candidates (by frequency): ${site.colors.join(", ")}\nImage candidates: ${site.images.slice(0, 20).join("\n")}\n\nPage text:\n${site.text}`,
  });
  const { products, ...raw } = result;
  const brand = Object.fromEntries(
    Object.entries(raw).filter(([, v]) => v !== "" && v !== null),
  ) as typeof raw;
  const created = await createBrand(
    accountId,
    {
      ...brand,
      colors: brand.colors?.length ? brand.colors : site.colors.slice(0, 3),
      website_url: site.url,
    },
    { logoUrl: site.logo ?? undefined },
  );
  return { brand: created, created: true, products };
}

export async function listBrands(accountId: string) {
  const rows = await db.query.brands.findMany({
    where: eq(schema.brands.accountId, accountId),
    orderBy: (t, { asc }) => asc(t.createdAt),
  });
  return rows.map(serializeBrand);
}

export async function getBrandRow(accountId: string, brandId: string) {
  const row = await db.query.brands.findFirst({
    where: and(eq(schema.brands.id, brandId), eq(schema.brands.accountId, accountId)),
  });
  if (!row) throw notFound("Brand");
  return row;
}

export async function getBrand(accountId: string, brandId: string) {
  return serializeBrand(await getBrandRow(accountId, brandId));
}

export async function deleteBrand(accountId: string, brandId: string) {
  const deleted = await db
    .delete(schema.brands)
    .where(and(eq(schema.brands.id, brandId), eq(schema.brands.accountId, accountId)))
    .returning();
  if (deleted.length === 0) throw notFound("Brand");
  return { id: brandId, object: "brand" as const, deleted: true };
}

export function describeBrandForPrompt(b: Brand) {
  return [
    `Brand: ${b.name}${b.tagline ? ` — ${b.tagline}` : ""}`,
    `What they do: ${b.description}`,
    b.industry && `Industry: ${b.industry}`,
    b.target_audience && `Audience: ${b.target_audience}`,
    b.tone_of_voice && `Tone: ${b.tone_of_voice}`,
    b.value_proposition && `Value proposition: ${b.value_proposition}`,
    b.key_messaging.length && `Key messages: ${b.key_messaging.join("; ")}`,
    b.colors.length && `Brand colors: ${b.colors.join(", ")}`,
    b.phone && `Phone: ${b.phone}`,
    b.address && `Address: ${b.address}`,
    b.website_url && `Website: ${b.website_url}`,
  ]
    .filter(Boolean)
    .join("\n");
}

import "server-only";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db/client";
import { getBrandRow } from "@/modules/brands/brands";
import { notFound } from "@/modules/core/errors";
import { newId } from "@/modules/core/ids";
import { publicUrl } from "@/modules/storage/storage";
import { getUploadRows } from "@/modules/uploads/uploads";

type ProductRow = typeof schema.products.$inferSelect;

export const productInput = z.object({
  brand_id: z.string(),
  name: z.string().min(1).max(160),
  description: z.string().min(1).max(2000),
  price: z.string().max(40).optional(),
  page_url: z.string().url().optional(),
  image_ids: z.array(z.string()).max(10).default([]).describe("Upload ids of the product's photos"),
});

async function serializeProduct(accountId: string, p: ProductRow) {
  const images = await getUploadRows(accountId, p.imageIds).catch(() => []);
  return {
    id: p.id,
    object: "product" as const,
    brand_id: p.brandId,
    name: p.name,
    description: p.description,
    price: p.price,
    page_url: p.pageUrl,
    image_ids: p.imageIds,
    image_urls: images.map((i) => publicUrl(i.storageKey)),
    created_at: p.createdAt,
  };
}
export type Product = Awaited<ReturnType<typeof serializeProduct>>;

export async function createProduct(accountId: string, input: z.infer<typeof productInput>) {
  await getBrandRow(accountId, input.brand_id);
  await getUploadRows(accountId, input.image_ids);
  const [row] = await db
    .insert(schema.products)
    .values({
      id: newId("prod"),
      accountId,
      brandId: input.brand_id,
      name: input.name,
      description: input.description,
      price: input.price ?? null,
      pageUrl: input.page_url ?? null,
      imageIds: input.image_ids,
    })
    .returning();
  return serializeProduct(accountId, row);
}

export async function listProducts(accountId: string, brandId?: string) {
  const rows = await db.query.products.findMany({
    where: brandId
      ? and(eq(schema.products.accountId, accountId), eq(schema.products.brandId, brandId))
      : eq(schema.products.accountId, accountId),
    orderBy: (t, { desc }) => desc(t.createdAt),
  });
  return Promise.all(rows.map((r) => serializeProduct(accountId, r)));
}

export async function getProductRow(accountId: string, productId: string) {
  const row = await db.query.products.findFirst({
    where: and(eq(schema.products.id, productId), eq(schema.products.accountId, accountId)),
  });
  if (!row) throw notFound("Product");
  return row;
}

export async function getProduct(accountId: string, productId: string) {
  return serializeProduct(accountId, await getProductRow(accountId, productId));
}

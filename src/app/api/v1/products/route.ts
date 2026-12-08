import { z } from "zod";
import { api, parseBody, parseQuery } from "@/modules/http/api";
import { createProduct, listProducts, productInput } from "@/modules/products/products";

export const GET = api(async ({ req, caller }) => {
  const { brand_id } = parseQuery(req, z.object({ brand_id: z.string().optional() }));
  return { object: "list", data: await listProducts(caller.accountId, brand_id) };
});

export const POST = api(
  async ({ req, caller }) => createProduct(caller.accountId, await parseBody(req, productInput)),
  { status: 201, idempotent: true },
);

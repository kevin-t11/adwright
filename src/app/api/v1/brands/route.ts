import { z } from "zod";
import { brandInput, createBrand, createBrandFromUrl, listBrands } from "@/modules/brands/brands";
import { api, parseBody } from "@/modules/http/api";

export const GET = api(async ({ caller }) => ({
  object: "list",
  data: await listBrands(caller.accountId),
}));

const createInput = z.union([z.object({ url: z.string().min(3) }).strict(), brandInput]);

export const POST = api(
  async ({ req, caller }) => {
    const input = await parseBody(req, createInput);
    if ("url" in input && !("name" in input))
      return createBrandFromUrl(caller.accountId, input.url);
    return {
      brand: await createBrand(caller.accountId, input as z.infer<typeof brandInput>),
      created: true,
    };
  },
  { status: 201, idempotent: true },
);

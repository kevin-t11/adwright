import { z } from "zod";
import { createAsset, createAssetInput, listAssets } from "@/modules/assets/assets";
import { api, parseBody, parseQuery } from "@/modules/http/api";

export const GET = api(async ({ req, caller }) => {
  const q = parseQuery(
    req,
    z.object({
      type: z.enum(["image", "graphic", "voiceover", "copy"]).optional(),
      limit: z.coerce.number().int().optional(),
    }),
  );
  return { object: "list", data: await listAssets(caller.accountId, q) };
});

export const POST = api(
  async ({ req, caller }) => {
    const input = await parseBody(req, createAssetInput);
    const wait = new URL(req.url).searchParams.get("wait") === "true";
    return createAsset(caller.accountId, input, wait ? 55_000 : 0);
  },
  { status: 202, idempotent: true },
);

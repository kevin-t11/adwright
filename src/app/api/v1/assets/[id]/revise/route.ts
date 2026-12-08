import { reviseAsset, reviseAssetInput } from "@/modules/assets/assets";
import { api, parseBody } from "@/modules/http/api";

export const POST = api(
  async ({ req, caller, params }) =>
    reviseAsset(caller.accountId, params.id, await parseBody(req, reviseAssetInput)),
  { status: 202, idempotent: true },
);

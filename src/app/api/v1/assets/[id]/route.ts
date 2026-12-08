import { getAsset } from "@/modules/assets/assets";
import { api } from "@/modules/http/api";

export const GET = api(({ req, caller, params }) => {
  const wait = new URL(req.url).searchParams.get("wait") === "true";
  return getAsset(caller.accountId, params.id, wait ? 40_000 : 0);
});

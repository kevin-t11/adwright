import { revokeApiKey } from "@/modules/accounts/api-keys";
import { AppError } from "@/modules/core/errors";
import { api } from "@/modules/http/api";

export const DELETE = api(async ({ caller, params }) => {
  if (caller.via !== "session")
    throw new AppError("forbidden", "Manage API keys from the dashboard");
  await revokeApiKey(caller.accountId, params.id);
  return { id: params.id, revoked: true };
});

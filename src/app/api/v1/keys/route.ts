import { z } from "zod";
import { createApiKey, listApiKeys } from "@/modules/accounts/api-keys";
import { AppError } from "@/modules/core/errors";
import { api, parseBody } from "@/modules/http/api";

const sessionOnly = (via: string) => {
  if (via !== "session") throw new AppError("forbidden", "Manage API keys from the dashboard");
};

export const GET = api(async ({ caller }) => {
  sessionOnly(caller.via);
  return { object: "list", data: await listApiKeys(caller.accountId) };
});

export const POST = api(
  async ({ req, caller }) => {
    sessionOnly(caller.via);
    const { name } = await parseBody(req, z.object({ name: z.string().min(1).max(60) }));
    return createApiKey(caller.accountId, name);
  },
  { status: 201 },
);

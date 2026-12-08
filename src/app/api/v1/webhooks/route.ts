import { api, parseBody } from "@/modules/http/api";
import { createWebhook, listWebhooks, webhookInput } from "@/modules/webhooks/webhooks";

export const GET = api(async ({ caller }) => ({
  object: "list",
  data: await listWebhooks(caller.accountId),
}));
export const POST = api(
  async ({ req, caller }) => createWebhook(caller.accountId, await parseBody(req, webhookInput)),
  { status: 201 },
);

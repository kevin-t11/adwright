import { api } from "@/modules/http/api";
import { deleteWebhook, getWebhook } from "@/modules/webhooks/webhooks";

export const GET = api(({ caller, params }) => getWebhook(caller.accountId, params.id));
export const DELETE = api(({ caller, params }) => deleteWebhook(caller.accountId, params.id));

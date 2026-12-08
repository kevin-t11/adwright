import { ensureAccount } from "@/modules/accounts/accounts";
import { createApiKey } from "@/modules/accounts/api-keys";

const clerkUserId = process.argv[2] ?? "local_dev_user";
const account = await ensureAccount(clerkUserId, null);
const key = await createApiKey(account.id, process.argv[3] ?? "CLI");
console.log(JSON.stringify({ account_id: account.id, credits: account.credits, key: key.key }));

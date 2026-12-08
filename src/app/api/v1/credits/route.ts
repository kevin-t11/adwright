import { creditBalance, creditHistory } from "@/modules/accounts/accounts";
import { CREDITS } from "@/modules/assets/assets";
import { api } from "@/modules/http/api";

export const GET = api(async ({ caller }) => ({
  ...(await creditBalance(caller.accountId)),
  prices: CREDITS,
  recent: await creditHistory(caller.accountId, 20),
}));

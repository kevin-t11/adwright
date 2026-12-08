import "server-only";
import { auth, currentUser } from "@clerk/nextjs/server";
import { AppError } from "@/modules/core/errors";
import { ensureAccount } from "./accounts";
import { accountIdForApiKey } from "./api-keys";

export type Caller = { accountId: string; via: "api_key" | "session" };

export async function callerFromBearer(header: string | null): Promise<Caller | null> {
  const token = header?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim();
  if (!token) return null;
  const accountId = await accountIdForApiKey(token);
  return accountId ? { accountId, via: "api_key" } : null;
}

export async function callerFromSession(): Promise<Caller | null> {
  const { userId } = await auth();
  if (!userId) return null;
  const user = await currentUser();
  const account = await ensureAccount(userId, user?.primaryEmailAddress?.emailAddress);
  return { accountId: account.id, via: "session" };
}

export async function authenticate(req: Request): Promise<Caller> {
  const header = req.headers.get("authorization");
  if (header) {
    const caller = await callerFromBearer(header);
    if (!caller) throw new AppError("unauthorized", "Invalid or revoked API key");
    return caller;
  }
  const caller = await callerFromSession();
  if (!caller) throw new AppError("unauthorized", "Send Authorization: Bearer <api key>");
  return caller;
}

import { createUIMessageStreamResponse, toUIMessageStream, type UIMessage } from "ai";
import { callerFromSession } from "@/modules/accounts/authenticate";
import { streamAgent } from "@/modules/agent/agent";

export const maxDuration = 300;

export async function POST(req: Request) {
  const caller = await callerFromSession();
  if (!caller) return new Response("Sign in first", { status: 401 });
  const { messages }: { messages: UIMessage[] } = await req.json();
  const result = await streamAgent(caller.accountId, messages);
  return createUIMessageStreamResponse({ stream: toUIMessageStream({ stream: result.stream }) });
}

import { createMcpHandler, withMcpAuth } from "mcp-handler";
import { accountIdForApiKey } from "@/modules/accounts/api-keys";
import { AppError } from "@/modules/core/errors";
import { SERVER_INSTRUCTIONS, tools } from "@/modules/tools/registry";

const handler = createMcpHandler(
  (server) => {
    for (const tool of tools) {
      server.registerTool(
        tool.name,
        {
          title: tool.title,
          description: tool.description,
          inputSchema: tool.inputSchema,
          annotations: {
            readOnlyHint: tool.name.startsWith("list_") || tool.name.startsWith("check_"),
          },
        },
        async (input, ctx) => {
          const accountId = ctx.http?.authInfo?.extra?.accountId;
          if (typeof accountId !== "string")
            return { isError: true, content: [{ type: "text", text: "Not signed in" }] };
          try {
            const result = await tool.run(accountId, input);
            return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
          } catch (error) {
            const message = error instanceof AppError ? error.message : "Something went wrong";
            if (!(error instanceof AppError)) console.error(`[mcp] ${tool.name}`, error);
            return { isError: true, content: [{ type: "text", text: message }] };
          }
        },
      );
    }
  },
  {
    serverInfo: { name: "adwright", version: "1.0.0" },
    instructions: SERVER_INSTRUCTIONS,
  },
);

const authed = withMcpAuth(
  handler,
  async (_req, token) => {
    if (!token) return undefined;
    const accountId = await accountIdForApiKey(token);
    if (!accountId) return undefined;
    return { token, clientId: "api_key", scopes: ["assets"], extra: { accountId } };
  },
  { required: true },
);

export { authed as GET, authed as POST, authed as DELETE };

import "server-only";
import {
  convertToModelMessages,
  stepCountIs,
  streamText,
  tool,
  type ToolSet,
  type UIMessage,
} from "ai";
import { creditBalance } from "@/modules/accounts/accounts";
import { models } from "@/modules/ai/models";
import { listBrands } from "@/modules/brands/brands";
import { AppError } from "@/modules/core/errors";
import { SERVER_INSTRUCTIONS, tools } from "@/modules/tools/registry";

function toolSet(accountId: string): ToolSet {
  return Object.fromEntries(
    tools.map((t) => [
      t.name,
      tool({
        description: t.description,
        inputSchema: t.inputSchema,
        execute: async (input: unknown) => {
          try {
            return await t.run(accountId, input as never);
          } catch (error) {
            if (error instanceof AppError) return { error: error.message };
            throw error;
          }
        },
      }),
    ]),
  );
}

export async function streamAgent(accountId: string, messages: UIMessage[]) {
  const [brands, credits] = await Promise.all([listBrands(accountId), creditBalance(accountId)]);
  const system = `You are Adwright, a marketing agent for small businesses. You make on-brand images, graphics, voiceovers and ad copy, and you speak plainly and briefly, like a sharp creative director.

${SERVER_INSTRUCTIONS}

Working style:
- If the person has no brand yet, ask for their website and save it before making things.
- Make the thing when the request is clear; ask one short question only when something essential is missing.
- After a tool returns an image, graphic or voiceover, don't paste its URL; the app shows it. Say what you made in one line and offer one useful next step.
- For copy, the app shows the copy too; summarise the angles in a line.

Account now: ${credits.credits} credits. Brands: ${
    brands.length ? brands.map((b) => `${b.name} (${b.id})`).join(", ") : "none yet"
  }.`;

  return streamText({
    model: models.agent,
    system,
    messages: await convertToModelMessages(messages),
    tools: toolSet(accountId),
    stopWhen: stepCountIs(12),
  });
}

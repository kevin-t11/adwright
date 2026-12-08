import "server-only";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createOpenAI } from "@ai-sdk/openai";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { generateText, Output, type LanguageModel } from "ai";
import type { z } from "zod";
import { env } from "@/config/env";
import { AppError } from "@/modules/core/errors";

const anthropic = createAnthropic({ apiKey: env.ANTHROPIC_API_KEY });
const openai = createOpenAI({ apiKey: env.OPENAI_API_KEY });
const openrouter = env.OPENROUTER_API_KEY
  ? createOpenRouter({ apiKey: env.OPENROUTER_API_KEY })
  : null;

export const models = {
  agent: anthropic(env.AGENT_MODEL),
  fast: anthropic(env.FAST_MODEL),
  image: openai.image(env.IMAGE_MODEL),
  speech: openai.speech(env.SPEECH_MODEL),
  fallback: openrouter ? openrouter(env.FALLBACK_MODEL) : null,
};

type GenerateObjectArgs<T extends z.ZodType> = {
  schema: T;
  system: string;
  prompt: string;
  model?: LanguageModel;
};

export async function generateObject<T extends z.ZodType>({
  schema,
  system,
  prompt,
  model = models.fast,
}: GenerateObjectArgs<T>): Promise<z.infer<T>> {
  const candidates = [model, models.fallback].filter((m): m is LanguageModel => m !== null);
  let lastError: unknown;
  for (const candidate of candidates) {
    try {
      const { output } = await generateText({
        model: candidate,
        system,
        prompt,
        output: Output.object({ schema }),
      });
      return output as z.infer<T>;
    } catch (error) {
      lastError = error;
      console.error("[ai] structured generation failed", error);
    }
  }
  throw new AppError(
    "upstream_failed",
    `The language model failed: ${lastError instanceof Error ? lastError.message : "unknown error"}`,
  );
}

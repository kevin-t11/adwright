import "server-only";
import { z } from "zod";

const schema = z.object({
  ANTHROPIC_API_KEY: z.string().min(1),
  OPENAI_API_KEY: z.string().min(1),
  OPENROUTER_API_KEY: z.string().optional(),
  DATABASE_URL: z.string().default("postgres://adwright:adwright@localhost:5433/adwright"),
  DATABASE_SSL: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  DATABASE_POOL_SIZE: z.coerce.number().int().default(10),
  STORAGE_DIR: z.string().default("./data/files"),
  S3_BUCKET: z.string().optional(),
  S3_REGION: z.string().default("us-east-1"),
  S3_ENDPOINT: z.string().url().optional(),
  S3_PUBLIC_URL: z.string().url().optional(),
  AWS_ACCESS_KEY_ID: z.string().optional(),
  AWS_SECRET_ACCESS_KEY: z.string().optional(),
  APP_URL: z.string().url().default("http://localhost:3000"),
  AGENT_MODEL: z.string().default("claude-sonnet-5-5"),
  FAST_MODEL: z.string().default("claude-haiku-5-5"),
  IMAGE_MODEL: z.string().default("gpt-image-2"),
  SPEECH_MODEL: z.string().default("gpt-4o-mini-tts"),
  FALLBACK_MODEL: z.string().default("openai/gpt-5-mini"),
  IMAGE_FALLBACK_MODEL: z.string().default("google/gemini-3.1-flash-image"),
  SPEECH_FALLBACK_MODEL: z.string().default("openai/gpt-audio-mini"),
  SIGNUP_CREDITS: z.coerce.number().int().default(1000),
});

export const env = schema.parse(process.env);

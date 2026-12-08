import "server-only";
import { generateImage, generateSpeech } from "ai";
import { env } from "@/config/env";
import type { AspectRatio } from "@/modules/assets/formats";
import { imageSize } from "@/modules/assets/formats";
import { models } from "./models";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const COOLDOWN_MS = 10 * 60 * 1000;
const cooldown = { image: 0, speech: 0 };

type Media = { bytes: Uint8Array; mimeType: string };

async function withFallback(
  kind: keyof typeof cooldown,
  primary: () => Promise<Media>,
  fallback: (() => Promise<Media>) | null,
) {
  if (!fallback) return primary();
  if (Date.now() > cooldown[kind]) {
    try {
      return await primary();
    } catch (error) {
      console.error(`[media] ${kind} primary failed, using OpenRouter`, error);
      cooldown[kind] = Date.now() + COOLDOWN_MS;
    }
  }
  return fallback();
}

async function openrouter(body: Record<string, unknown>) {
  const res = await fetch(OPENROUTER_URL, {
    method: "POST",
    headers: {
      authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(120_000),
  });
  if (!res.ok) throw new Error(`OpenRouter ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res;
}

const dataUrl = (bytes: Uint8Array, mime = "image/png") =>
  `data:${mime};base64,${Buffer.from(bytes).toString("base64")}`;

export async function createImage(opts: {
  prompt: string;
  images: Uint8Array[];
  aspectRatio: AspectRatio;
}) {
  return withFallback(
    "image",
    async () => {
      const { image } = await generateImage({
        model: models.image,
        prompt: opts.images.length ? { text: opts.prompt, images: opts.images } : opts.prompt,
        size: imageSize[opts.aspectRatio],
        maxRetries: 1,
        providerOptions: { openai: { quality: "high", outputFormat: "png" } },
      });
      return { bytes: image.uint8Array, mimeType: "image/png" };
    },
    env.OPENROUTER_API_KEY
      ? async () => {
          const res = await openrouter({
            model: env.IMAGE_FALLBACK_MODEL,
            modalities: ["image", "text"],
            image_config: { aspect_ratio: opts.aspectRatio },
            messages: [
              {
                role: "user",
                content: [
                  ...opts.images.map((img) => ({
                    type: "image_url",
                    image_url: { url: dataUrl(img) },
                  })),
                  { type: "text", text: opts.prompt },
                ],
              },
            ],
          });
          const json = await res.json();
          const url: string | undefined = json.choices?.[0]?.message?.images?.[0]?.image_url?.url;
          if (!url?.startsWith("data:")) throw new Error("The image model returned no image");
          const [, mimeType, b64] = url.match(/^data:([^;]+);base64,(.+)$/) ?? [];
          return { bytes: new Uint8Array(Buffer.from(b64, "base64")), mimeType };
        }
      : null,
  );
}

function pcm16ToWav(pcm: Buffer, sampleRate = 24000) {
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return new Uint8Array(Buffer.concat([header, pcm]));
}

const CHAT_AUDIO_VOICES = new Set([
  "alloy",
  "ash",
  "ballad",
  "coral",
  "echo",
  "sage",
  "shimmer",
  "verse",
  "marin",
  "cedar",
]);

export async function createSpeech(opts: { text: string; voice: string; direction?: string }) {
  return withFallback(
    "speech",
    async () => {
      const { audio } = await generateSpeech({
        model: models.speech,
        text: opts.text,
        voice: opts.voice,
        instructions: opts.direction,
        outputFormat: "mp3",
        maxRetries: 1,
      });
      return { bytes: audio.uint8Array, mimeType: "audio/mpeg" };
    },
    env.OPENROUTER_API_KEY
      ? async () => {
          const res = await openrouter({
            model: env.SPEECH_FALLBACK_MODEL,
            stream: true,
            modalities: ["text", "audio"],
            audio: {
              voice: CHAT_AUDIO_VOICES.has(opts.voice) ? opts.voice : "marin",
              format: "pcm16",
            },
            messages: [
              {
                role: "system",
                content: `You are a voice actor. Read the user's message aloud exactly as written, word for word. Say nothing else.${
                  opts.direction ? ` Delivery: ${opts.direction}.` : ""
                }`,
              },
              { role: "user", content: opts.text },
            ],
          });
          const chunks: string[] = [];
          const decoder = new TextDecoder();
          let buffer = "";
          for await (const part of res.body as unknown as AsyncIterable<Uint8Array>) {
            buffer += decoder.decode(part, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() ?? "";
            for (const line of lines) {
              if (!line.startsWith("data:") || line.includes("[DONE]")) continue;
              try {
                const data = JSON.parse(line.slice(5))?.choices?.[0]?.delta?.audio?.data;
                if (data) chunks.push(data);
              } catch {}
            }
          }
          if (chunks.length === 0) throw new Error("The voice model returned no audio");
          return {
            bytes: pcm16ToWav(Buffer.from(chunks.join(""), "base64")),
            mimeType: "audio/wav",
          };
        }
      : null,
  );
}

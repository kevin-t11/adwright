import "server-only";
import { generateText, Output } from "ai";
import { createImage, createSpeech } from "@/modules/ai/media";
import { z } from "zod";
import type { AssetVersion } from "@/db/schema";
import { generateObject, models } from "@/modules/ai/models";
import { describeBrandForPrompt, type Brand } from "@/modules/brands/brands";
import type { Product } from "@/modules/products/products";
import { putFile } from "@/modules/storage/storage";
import { readUploadBytes } from "@/modules/uploads/uploads";
import type { schema } from "@/db/client";
import { FONT_FAMILIES } from "./fonts";
import { graphicSize, type AspectRatio } from "./formats";
import { measureOverflow, renderGraphic } from "./render-graphic";
import { getFile } from "@/modules/storage/storage";

type UploadRow = typeof schema.uploads.$inferSelect;

export type GenerationContext = {
  accountId: string;
  prompt: string;
  aspectRatio: AspectRatio;
  options: Record<string, unknown>;
  brand: Brand | null;
  product: Product | null;
  references: UploadRow[];
  previous: AssetVersion | null;
};

export type GenerationResult = Omit<AssetVersion, "prompt" | "status" | "createdAt">;

function imageDimensions(bytes: Uint8Array) {
  const view = Buffer.from(bytes);
  if (view.toString("ascii", 1, 4) === "PNG")
    return { width: view.readUInt32BE(16), height: view.readUInt32BE(20) };
  for (let i = 2; i < view.length - 9;) {
    if (view[i] !== 0xff) break;
    const marker = view[i + 1];
    const len = view.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xc3)
      return { height: view.readUInt16BE(i + 5), width: view.readUInt16BE(i + 7) };
    i += 2 + len;
  }
  return { width: undefined, height: undefined };
}

const context = (ctx: GenerationContext) =>
  [
    ctx.brand && describeBrandForPrompt(ctx.brand),
    ctx.product &&
      `Product: ${ctx.product.name}${ctx.product.price ? ` (${ctx.product.price})` : ""} — ${ctx.product.description}`,
  ]
    .filter(Boolean)
    .join("\n\n");

export async function generateImageAsset(ctx: GenerationContext): Promise<GenerationResult> {
  const images: Uint8Array[] = [];
  if (ctx.previous?.storageKey) images.push((await getFile(ctx.previous.storageKey)).bytes);
  for (const ref of ctx.references.filter((r) => r.kind === "image").slice(0, 4))
    images.push(await readUploadBytes(ref));

  const brief = ctx.previous
    ? `Edit the first image: ${ctx.prompt}. Keep everything else the same.`
    : [
        ctx.prompt,
        images.length
          ? "Use the attached product photos exactly as they look; do not redesign the product."
          : "",
        "Commercial advertising photography, high detail, no watermarks. Do not render text unless the brief asks for it.",
        context(ctx) &&
          `Context (for mood and subject, not to be written on the image):\n${context(ctx)}`,
      ]
        .filter(Boolean)
        .join("\n\n");

  const image = await createImage({ prompt: brief, images, aspectRatio: ctx.aspectRatio });
  const { width, height } = await imageDimensions(image.bytes);
  const storageKey = await putFile(ctx.accountId, image.bytes, image.mimeType);
  return { storageKey, mimeType: image.mimeType, width, height, source: brief };
}

const graphicSchema = z.object({
  name: z.string().describe("A short label for the media library, 2-5 words"),
  markup: z
    .string()
    .describe("The graphic as HTML with inline styles only, following the rendering rules exactly"),
});

const GRAPHIC_RULES = `Rendering rules (the HTML is rendered by Satori, a strict subset of CSS):
- Inline style attributes only. No <style>, no classes, no scripts, no external CSS.
- Every element with more than one child MUST have style display:flex (use flexDirection column for stacks).
- Supported: flex layout, absolute positioning, padding, margin, border, borderRadius, background (colors, linear-gradient, radial-gradient), boxShadow, opacity, transform, fontSize, fontWeight, lineHeight, letterSpacing, textAlign, textTransform, color, <img> with absolute src.
- Not supported: grid, calc(), CSS variables, em/rem (use px), filters, z-index, ::before.
- Fonts available (fontFamily): ${FONT_FAMILIES.map((f) => `"${f.family}" (weights ${f.weights.join("/")})`).join(", ")}.
- Include every line of text the brief gives, word for word; never drop text to make room, shrink it instead. Check spelling. Large, legible type with strong contrast.
- The root element you return fills the canvas: give it width:100%, height:100% and generous padding (at least 72px on 1080px wide canvases).
- No element, decorative shapes included, may extend past the canvas edges.
- Budget the vertical space before choosing font sizes: every line of text must fit inside the canvas with the padding intact. Prefer fewer, larger elements over cramming. Use justifyContent:space-between on the root column to anchor the footer.`;

const reviewSchema = z.object({
  ok: z.boolean().describe("true only if nothing is clipped, overlapping or misspelled"),
  problems: z.array(z.string()).describe("Each concrete problem and how to fix it"),
});

async function reviewGraphic(png: Uint8Array, brief: string) {
  try {
    const { output } = await generateText({
      model: models.fast,
      output: Output.object({ schema: reviewSchema }),
      messages: [
        {
          role: "user",
          content: [
            { type: "image", image: png, mediaType: "image/png" },
            {
              type: "text",
              text: `Check this ad graphic against its brief. Report text that is cut off at an edge, runs outside the canvas, overlaps other elements, is illegible, or differs from the brief's wording. Ignore taste.\n\nBrief: ${brief}`,
            },
          ],
        },
      ],
    });
    return output;
  } catch (error) {
    console.error("[graphic] review failed", error);
    return { ok: true, problems: [] };
  }
}

export async function generateGraphicAsset(ctx: GenerationContext): Promise<GenerationResult> {
  const [width, height] = graphicSize[ctx.aspectRatio];
  const transparent = ctx.options.transparent === true;
  const imageRefs = ctx.references.filter((r) => r.kind === "image").slice(0, 4);
  const imageUrls = await Promise.all(
    imageRefs.map(async (r) => {
      const bytes = await readUploadBytes(r);
      return `data:${r.mimeType};base64,${Buffer.from(bytes).toString("base64")}`;
    }),
  );
  const placeholders = imageUrls.map((_, i) => `IMAGE_${i + 1}`);
  const logo = ctx.brand?.logo_url;

  const system = `You are a senior graphic designer who designs ad graphics and social posts in HTML.\nCanvas: ${width}x${height}px. ${
    transparent
      ? "The background must be fully transparent (no background on the root): this is an overlay for a video, so keep text legible with shadows or solid pills."
      : "Fill the whole canvas with a designed background."
  }\n\n${GRAPHIC_RULES}`;
  const prompt = [
    ctx.previous?.source
      ? `Here is the current graphic:\n${ctx.previous.source}\n\nChange it: ${ctx.prompt}\nKeep everything not mentioned the same.`
      : `Brief: ${ctx.prompt}`,
    context(ctx) && `Brand context (use its colors and tone):\n${context(ctx)}`,
    placeholders.length &&
      `Images you can place with <img src="IMAGE_n" style="width:...px;height:...px;objectFit:cover">: ${placeholders.join(", ")}.`,
    logo && `The brand logo is at ${logo} (use it small if it fits the design).`,
  ]
    .filter(Boolean)
    .join("\n\n");

  const render = async (feedback?: string) => {
    const result = await generateObject({
      model: models.agent,
      schema: graphicSchema,
      system,
      prompt: feedback
        ? `${prompt}\n\nYour previous attempt had these problems; fix every one:\n${feedback}`
        : prompt,
    });
    const markup = placeholders.reduce(
      (html, ph, i) =>
        html.replaceAll(`"${ph}"`, `"${imageUrls[i]}"`).replaceAll(`'${ph}'`, `'${imageUrls[i]}'`),
      result.markup,
    );
    const overflow = await measureOverflow(markup, width, height);
    return { result, markup, overflow };
  };

  const problemsOf = async (a: Awaited<ReturnType<typeof render>>) => {
    const problems: string[] = [];
    if (a.overflow.bottom > 0)
      problems.push(
        `Content runs ${a.overflow.bottom}px past the bottom edge of the ${height}px canvas. Reduce font sizes, gaps and padding so everything fits with the padding intact.`,
      );
    if (a.overflow.right > 0)
      problems.push(
        `Content runs ${a.overflow.right}px past the right edge. Make it narrower or let text wrap.`,
      );
    if (problems.length === 0) {
      const review = await reviewGraphic(
        await renderGraphic(a.markup, width, height, transparent),
        ctx.prompt,
      );
      if (!review.ok) problems.push(...review.problems);
    }
    return problems;
  };

  let attempt = await render();
  for (let round = 0; round < 2; round++) {
    const problems = await problemsOf(attempt);
    if (problems.length === 0) break;
    attempt = await render(problems.join("\n"));
  }
  const { result } = attempt;
  const png = await renderGraphic(attempt.markup, width, height, transparent);
  const storageKey = await putFile(ctx.accountId, png, "image/png");
  return {
    storageKey,
    mimeType: "image/png",
    width,
    height,
    source: result.markup,
    data: { name: result.name },
  };
}

export const VOICES = [
  { id: "alloy", gender: "neutral", description: "Balanced, neutral" },
  { id: "ash", gender: "male", description: "Warm, conversational" },
  { id: "ballad", gender: "male", description: "Soft, expressive British" },
  { id: "coral", gender: "female", description: "Bright, friendly" },
  { id: "echo", gender: "male", description: "Clear, even" },
  { id: "fable", gender: "male", description: "Storyteller, British" },
  { id: "nova", gender: "female", description: "Energetic, youthful" },
  { id: "onyx", gender: "male", description: "Deep, authoritative" },
  { id: "sage", gender: "female", description: "Calm, reassuring" },
  { id: "shimmer", gender: "female", description: "Light, upbeat" },
  { id: "verse", gender: "male", description: "Dynamic, punchy" },
  { id: "marin", gender: "female", description: "Natural, polished" },
  { id: "cedar", gender: "male", description: "Natural, grounded" },
] as const;

export async function generateVoiceoverAsset(ctx: GenerationContext): Promise<GenerationResult> {
  const voice = String(ctx.options.voice_id ?? "marin");
  const script = String(ctx.options.script ?? ctx.prompt);
  const direction = ctx.options.direction ? String(ctx.options.direction) : undefined;
  const audio = await createSpeech({
    text: script,
    voice,
    direction: direction ?? ctx.brand?.tone_of_voice ?? undefined,
  });
  const storageKey = await putFile(ctx.accountId, audio.bytes, audio.mimeType);
  const words = script.trim().split(/\s+/).length;
  return {
    storageKey,
    mimeType: audio.mimeType,
    durationSeconds: Math.round((words / 2.6) * 10) / 10,
    source: script,
    data: { voice_id: voice, direction },
  };
}

export const COPY_PLATFORMS = ["meta", "google_search", "tiktok", "social_post", "email"] as const;
export type CopyPlatform = (typeof COPY_PLATFORMS)[number];

const copySchemas = {
  meta: z.object({
    variants: z.array(
      z.object({
        angle: z.string(),
        primary_text: z.string().describe("Up to 125 characters before 'See more'"),
        headline: z.string().describe("Max 40 characters"),
        description: z.string().describe("Max 30 characters"),
        call_to_action: z.enum([
          "SHOP_NOW",
          "LEARN_MORE",
          "SIGN_UP",
          "BOOK_NOW",
          "CONTACT_US",
          "GET_OFFER",
          "ORDER_NOW",
          "CALL_NOW",
        ]),
      }),
    ),
  }),
  google_search: z.object({
    headlines: z.array(z.string()).describe("Up to 15, each max 30 characters"),
    descriptions: z.array(z.string()).describe("Up to 4, each max 90 characters"),
    keywords: z.array(z.string()).describe("10-20 high-intent search keywords"),
    negative_keywords: z.array(z.string()).describe("Searches to exclude, e.g. free, jobs"),
    sitelinks: z.array(z.object({ text: z.string(), description: z.string() })).max(4),
  }),
  tiktok: z.object({
    variants: z.array(
      z.object({
        hook: z.string().describe("The first 2 seconds, said or shown"),
        ad_text: z.string().describe("Max 100 characters"),
        script: z.string().describe("A 15-30 second talking-head script"),
        call_to_action: z.string(),
      }),
    ),
  }),
  social_post: z.object({
    instagram: z.object({ caption: z.string(), hashtags: z.array(z.string()) }),
    facebook: z.object({ caption: z.string() }),
    tiktok: z.object({ caption: z.string(), hashtags: z.array(z.string()) }),
    youtube: z.object({ title: z.string(), description: z.string() }),
    linkedin: z.object({ caption: z.string() }),
  }),
  email: z.object({
    variants: z.array(
      z.object({
        subject: z.string(),
        preview_text: z.string(),
        body: z.string(),
        follow_up: z.string(),
      }),
    ),
  }),
} satisfies Record<CopyPlatform, z.ZodType>;

const limits = { headline: 40, description: 30, ad_text: 100 } as const;

function enforceLimits(platform: CopyPlatform, data: Record<string, unknown>) {
  if (platform === "google_search") {
    const d = data as z.infer<(typeof copySchemas)["google_search"]>;
    return {
      ...d,
      headlines: d.headlines.filter((h) => h.length <= 30).slice(0, 15),
      descriptions: d.descriptions.filter((h) => h.length <= 90).slice(0, 4),
    };
  }
  if (platform === "meta" || platform === "tiktok") {
    const d = data as { variants: Record<string, string>[] };
    return {
      variants: d.variants.map((v) => {
        const warnings = Object.entries(limits)
          .filter(([k, max]) => typeof v[k] === "string" && v[k].length > max)
          .map(([k, max]) => `${k} is over ${max} characters`);
        return warnings.length ? { ...v, warnings } : v;
      }),
    };
  }
  return data;
}

export async function generateCopyAsset(ctx: GenerationContext): Promise<GenerationResult> {
  const platform = (ctx.options.platform ?? "meta") as CopyPlatform;
  const count = Math.min(Number(ctx.options.count ?? 3), 6);
  const data = await generateObject({
    model: models.agent,
    schema: copySchemas[platform],
    system:
      "You are a direct-response copywriter for small businesses. Write specific, concrete copy that names the offer, the audience and the next step. No clichés, no emojis unless the platform expects them, never invent prices, discounts or claims that are not in the brief or brand.",
    prompt: [
      ctx.previous?.data
        ? `Current copy:\n${JSON.stringify(ctx.previous.data, null, 2)}\n\nRevise it: ${ctx.prompt}`
        : `Brief: ${ctx.prompt}`,
      `Platform: ${platform}. Write ${count} distinct variants (different angles) where the format has variants. Respect every character limit exactly.`,
      context(ctx) && `Brand context:\n${context(ctx)}`,
    ]
      .filter(Boolean)
      .join("\n\n"),
  });
  return {
    data: { platform, ...enforceLimits(platform, data as Record<string, unknown>) },
    source: ctx.prompt,
  };
}

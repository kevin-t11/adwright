import "server-only";
import { z } from "zod";
import { creditBalance } from "@/modules/accounts/accounts";
import {
  createAsset,
  CREDITS,
  getAsset,
  listAssets,
  reviseAsset,
  reviseAssetInput,
  VOICES,
} from "@/modules/assets/assets";
import { ASPECT_RATIOS } from "@/modules/assets/formats";
import { COPY_PLATFORMS } from "@/modules/assets/generators";
import { brandInput, createBrand, createBrandFromUrl, listBrands } from "@/modules/brands/brands";
import { createProduct, listProducts, productInput } from "@/modules/products/products";
import { checkUploadLink, createUploadLink } from "@/modules/uploads/upload-links";
import { listUploads, uploadFromUrl } from "@/modules/uploads/uploads";

const WAIT_MS = 40_000;

export type ToolDefinition<S extends z.ZodObject = z.ZodObject> = {
  name: string;
  title: string;
  description: string;
  inputSchema: S;
  spendsCredits?: boolean;
  run: (accountId: string, input: z.infer<S>) => Promise<unknown>;
};

const define = <S extends z.ZodObject>(tool: ToolDefinition<S>) =>
  tool as unknown as ToolDefinition;

const common = {
  brand_id: z.string().optional().describe("Brand id from list_brands; keeps it on brand"),
  product_id: z.string().optional().describe("Product id from list_products; uses its photos"),
  reference_ids: z.array(z.string()).max(6).optional().describe("Upload ids to use as references"),
};

export const tools: ToolDefinition[] = [
  define({
    name: "list_brands",
    title: "List brands",
    description:
      "List the brands saved on this account, the main brand first. A brand gives everything you make its tone, audience, colors and products, so check here before making anything.",
    inputSchema: z.object({}),
    run: async (accountId) => ({ brands: await listBrands(accountId) }),
  }),
  define({
    name: "create_brand_from_url",
    title: "Save a brand from its website",
    description:
      "Read a business's website and save it as a brand: name, what they do, tone, audience, colors and logo. It also returns products the site lists (save them with create_product). Do this once per business; the same website again returns the saved brand.",
    inputSchema: z.object({ url: z.string().describe("The business's website, e.g. acme.com") }),
    run: (accountId, { url }) => createBrandFromUrl(accountId, url),
  }),
  define({
    name: "create_brand",
    title: "Save a brand",
    description:
      "Save a brand without a website: name, what it does, who it is for and its tone. Use create_brand_from_url when there is a site.",
    inputSchema: brandInput,
    run: (accountId, input) => createBrand(accountId, input),
  }),
  define({
    name: "list_products",
    title: "List products",
    description:
      "The products saved on this account with ids, prices and photos. Pass brand_id for one brand's.",
    inputSchema: z.object({ brand_id: z.string().optional() }),
    run: async (accountId, { brand_id }) => ({ products: await listProducts(accountId, brand_id) }),
  }),
  define({
    name: "create_product",
    title: "Save a product",
    description:
      "Save a product to a brand so images and graphics can show it by id: name, description, optional price, page and photos (upload ids from add_reference_from_url or check_uploads).",
    inputSchema: productInput,
    run: (accountId, input) => createProduct(accountId, input),
  }),
  define({
    name: "add_reference_from_url",
    title: "Add a file from a URL",
    description:
      "Fetch a public image, video or audio file by URL and store it. Returns an upload id for reference_ids or create_product's image_ids.",
    inputSchema: z.object({ url: z.string().url(), file_name: z.string().optional() }),
    run: (accountId, { url, file_name }) => uploadFromUrl(accountId, url, file_name),
  }),
  define({
    name: "get_upload_link",
    title: "Get an upload link",
    description:
      "A link the person opens on their computer or phone to add up to 10 of their own photos, videos or audio files (no sign-in, works for an hour). Use it for files pasted into the chat, which this server cannot receive. When they say they're done, call check_uploads.",
    inputSchema: z.object({}),
    run: (accountId) => createUploadLink(accountId),
  }),
  define({
    name: "check_uploads",
    title: "Check an upload link",
    description:
      "The files the person added through a link from get_upload_link, each with an upload id.",
    inputSchema: z.object({ link_id: z.string() }),
    run: (accountId, { link_id }) => checkUploadLink(accountId, link_id),
  }),
  define({
    name: "list_uploads",
    title: "List uploads",
    description:
      "The files in the account's library, newest first, optionally filtered by name or type.",
    inputSchema: z.object({
      query: z.string().optional(),
      type: z.enum(["image", "video", "audio"]).optional(),
      limit: z.number().int().min(1).max(100).optional(),
    }),
    run: async (accountId, input) => ({ uploads: await listUploads(accountId, input) }),
  }),
  define({
    name: "list_voices",
    title: "List voices",
    description: "Narration voices with ids for create_voiceover's voice_id.",
    inputSchema: z.object({}),
    run: async () => ({ voices: VOICES }),
  }),
  define({
    name: "check_credits",
    title: "Check credits",
    description: `How many credits the account has, and what each thing costs: image ${CREDITS.image}, graphic ${CREDITS.graphic}, voiceover ${CREDITS.voiceover}, ad copy ${CREDITS.copy}.`,
    inputSchema: z.object({}),
    run: async (accountId) => ({ ...(await creditBalance(accountId)), prices: CREDITS }),
  }),
  define({
    name: "create_image",
    title: "Make an image",
    description: `Make a photographic or illustrated image (product shot, lifestyle scene, background) with no designed text. ${CREDITS.image} credits. With a product_id or image reference_ids it keeps the real product. Usually returns finished in the same call; otherwise call check_asset.`,
    spendsCredits: true,
    inputSchema: z.object({
      prompt: z.string().describe("What the image shows: subject, setting, light, mood, framing"),
      aspect_ratio: z.enum(ASPECT_RATIOS).optional(),
      ...common,
    }),
    run: (accountId, input) =>
      createAsset(
        accountId,
        { type: "image", aspect_ratio: "1:1", reference_ids: [], ...input },
        WAIT_MS,
      ),
  }),
  define({
    name: "create_graphic",
    title: "Make a graphic",
    description: `Make a designed graphic with words on it: social posts, offer and price cards, flyers, announcements, quote cards. Text is drawn exactly as written. ${CREDITS.graphic} credits. transparent: true gives a see-through PNG to lay over a video. Usually returns finished in the same call.`,
    spendsCredits: true,
    inputSchema: z.object({
      prompt: z.string().describe("Every word that should appear, plus layout and style direction"),
      aspect_ratio: z.enum(ASPECT_RATIOS).optional(),
      transparent: z.boolean().optional(),
      ...common,
    }),
    run: (accountId, input) =>
      createAsset(
        accountId,
        { type: "graphic", aspect_ratio: "1:1", transparent: false, reference_ids: [], ...input },
        WAIT_MS,
      ),
  }),
  define({
    name: "create_voiceover",
    title: "Make a voiceover",
    description: `Read a script aloud as an MP3 in one of list_voices' voices. ${CREDITS.voiceover} credits.`,
    spendsCredits: true,
    inputSchema: z.object({
      script: z.string().describe("Exactly what is said"),
      voice_id: z.string().optional(),
      direction: z.string().optional().describe("How to read it, e.g. warm, calm, upbeat"),
      brand_id: z.string().optional(),
    }),
    run: (accountId, input) =>
      createAsset(accountId, { type: "voiceover", voice_id: "marin", ...input }, WAIT_MS),
  }),
  define({
    name: "write_ad_copy",
    title: "Write ad copy",
    description: `Write ready-to-paste copy for a platform: meta (primary text, headline, description, CTA), google_search (responsive search ad headlines, descriptions, keywords, negatives, sitelinks), tiktok (hook, ad text, script), social_post (captions for Instagram, Facebook, TikTok, YouTube, LinkedIn) or email (cold outreach with follow-up). ${CREDITS.copy} credits.`,
    spendsCredits: true,
    inputSchema: z.object({
      prompt: z.string().describe("The offer, audience and angle"),
      platform: z.enum(COPY_PLATFORMS),
      count: z.number().int().min(1).max(6).optional(),
      brand_id: z.string().optional(),
      product_id: z.string().optional(),
    }),
    run: (accountId, input) =>
      createAsset(accountId, { type: "copy", count: 3, reference_ids: [], ...input }, WAIT_MS),
  }),
  define({
    name: "check_asset",
    title: "Check an asset",
    description:
      "Status and download link of an image, graphic, voiceover or copy. Waits up to ~40 seconds for it to finish.",
    inputSchema: z.object({ asset_id: z.string() }),
    run: (accountId, { asset_id }) => getAsset(accountId, asset_id, WAIT_MS),
  }),
  define({
    name: "revise_asset",
    title: "Revise an asset",
    description:
      'Change something you made, in plain words ("make the price bigger", "dark background", "shorter headlines"). Makes a new version at the same price as a new one; the earlier version stays.',
    spendsCredits: true,
    inputSchema: reviseAssetInput.extend({ asset_id: z.string() }),
    run: (accountId, { asset_id, ...input }) => reviseAsset(accountId, asset_id, input, WAIT_MS),
  }),
  define({
    name: "list_assets",
    title: "List assets",
    description: "The images, graphics, voiceovers and copy made on this account, newest first.",
    inputSchema: z.object({
      type: z.enum(["image", "graphic", "voiceover", "copy"]).optional(),
      limit: z.number().int().min(1).max(100).optional(),
    }),
    run: async (accountId, input) => ({ assets: await listAssets(accountId, input) }),
  }),
];

export const SERVER_INSTRUCTIONS = `Adwright makes marketing content for a business: AI images, designed graphics with exact text, voiceovers and ready-to-paste ad copy for Meta, Google, TikTok, social posts and cold email.

Start with list_brands (or create_brand_from_url for a new business) and pass the brand_id to everything you make, so it is on brand.

Costs: image ${CREDITS.image} credits, graphic ${CREDITS.graphic}, voiceover ${CREDITS.voiceover}, ad copy ${CREDITS.copy}; a revision costs the same as a new one. Tell the person the price before making several at once, and check_credits when unsure.

create_graphic for anything with words on it (posts, offers, prices, flyers; transparent when it goes over a video). create_image for pictures without designed text. write_ad_copy for the words of an ad. Change anything with revise_asset.

The person's own photos: call get_upload_link and give them the link; when they're done, check_uploads returns upload ids to pass as reference_ids or as a product's image_ids. A file already on the web: add_reference_from_url.`;

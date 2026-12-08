import {
  index,
  integer,
  jsonb,
  pgTable,
  real,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

const id = () => text("id").primaryKey();
const time = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });
const createdAt = () => time("created_at").notNull().defaultNow();
const json = <T>(name: string) => jsonb(name).$type<T>();

export const accounts = pgTable("accounts", {
  id: id(),
  clerkUserId: text("clerk_user_id").notNull().unique(),
  email: text("email"),
  credits: integer("credits").notNull().default(0),
  createdAt: createdAt(),
});

export const creditEntries = pgTable(
  "credit_entries",
  {
    id: id(),
    accountId: text("account_id").notNull(),
    amount: integer("amount").notNull(),
    reason: text("reason").notNull(),
    refId: text("ref_id"),
    createdAt: createdAt(),
  },
  (t) => [index("credit_entries_idx").on(t.accountId, t.createdAt)],
);

export const apiKeys = pgTable("api_keys", {
  id: id(),
  accountId: text("account_id").notNull(),
  name: text("name").notNull(),
  prefix: text("prefix").notNull(),
  hash: text("hash").notNull().unique(),
  lastUsedAt: time("last_used_at"),
  revokedAt: time("revoked_at"),
  createdAt: createdAt(),
});

export type BrandProfile = {
  tagline?: string;
  industry?: string;
  toneOfVoice?: string;
  targetAudience?: string;
  valueProposition?: string;
  keyMessaging?: string[];
  colors?: string[];
  fonts?: string[];
  logoUrl?: string;
  phone?: string;
  address?: string;
};

export const brands = pgTable(
  "brands",
  {
    id: id(),
    accountId: text("account_id").notNull(),
    name: text("name").notNull(),
    description: text("description").notNull(),
    websiteUrl: text("website_url"),
    profile: json<BrandProfile>("profile").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("brands_idx").on(t.accountId, t.createdAt)],
);

export const products = pgTable(
  "products",
  {
    id: id(),
    accountId: text("account_id").notNull(),
    brandId: text("brand_id").notNull(),
    name: text("name").notNull(),
    description: text("description").notNull(),
    price: text("price"),
    pageUrl: text("page_url"),
    imageIds: json<string[]>("image_ids").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("products_idx").on(t.accountId, t.createdAt)],
);

export const uploads = pgTable(
  "uploads",
  {
    id: id(),
    accountId: text("account_id").notNull(),
    kind: text("kind").$type<"image" | "video" | "audio">().notNull(),
    fileName: text("file_name").notNull(),
    mimeType: text("mime_type").notNull(),
    storageKey: text("storage_key").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    sourceUrl: text("source_url"),
    createdAt: createdAt(),
  },
  (t) => [index("uploads_idx").on(t.accountId, t.createdAt)],
);

export type AssetKind = "image" | "graphic" | "voiceover" | "copy";
export type AssetStatus = "generating" | "ready" | "failed";
export type AssetVersion = {
  prompt: string;
  status: AssetStatus;
  storageKey?: string;
  mimeType?: string;
  width?: number;
  height?: number;
  durationSeconds?: number;
  source?: string;
  data?: unknown;
  failureReason?: string;
  createdAt: string;
};

export const assets = pgTable(
  "assets",
  {
    id: id(),
    accountId: text("account_id").notNull(),
    kind: text("kind").$type<AssetKind>().notNull(),
    status: text("status").$type<AssetStatus>().notNull(),
    name: text("name").notNull(),
    brandId: text("brand_id"),
    productId: text("product_id"),
    aspectRatio: text("aspect_ratio"),
    options: json<Record<string, unknown>>("options").notNull(),
    versions: json<AssetVersion[]>("versions").notNull(),
    creditsPerVersion: integer("credits_per_version").notNull(),
    createdAt: createdAt(),
    updatedAt: time("updated_at").notNull().defaultNow(),
  },
  (t) => [index("assets_idx").on(t.accountId, t.createdAt)],
);

export const webhooks = pgTable(
  "webhooks",
  {
    id: id(),
    accountId: text("account_id").notNull(),
    url: text("url").notNull(),
    events: json<string[]>("events").notNull(),
    secret: text("secret").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("webhooks_idx").on(t.accountId)],
);

export const webhookDeliveries = pgTable(
  "webhook_deliveries",
  {
    id: id(),
    webhookId: text("webhook_id").notNull(),
    event: text("event").notNull(),
    status: integer("status"),
    error: text("error"),
    durationMs: real("duration_ms"),
    createdAt: createdAt(),
  },
  (t) => [index("webhook_deliveries_idx").on(t.webhookId, t.createdAt)],
);

export const idempotencyKeys = pgTable(
  "idempotency_keys",
  {
    id: id(),
    accountId: text("account_id").notNull(),
    key: text("key").notNull(),
    route: text("route").notNull(),
    status: integer("status").notNull(),
    body: text("body").notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("idempotency_unique").on(t.accountId, t.key, t.route)],
);

export const uploadLinks = pgTable(
  "upload_links",
  {
    id: id(),
    accountId: text("account_id").notNull(),
    uploadIds: json<string[]>("upload_ids").notNull(),
    expiresAt: time("expires_at").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("upload_links_idx").on(t.accountId)],
);

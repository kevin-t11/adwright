import "server-only";
import { z } from "zod";
import { env } from "@/config/env";
import { createAssetInput, reviseAssetInput } from "@/modules/assets/assets";
import { brandInput } from "@/modules/brands/brands";
import { productInput } from "@/modules/products/products";
import { webhookInput } from "@/modules/webhooks/webhooks";

type Op = { method: string; path: string; summary: string; body?: z.ZodType; query?: string[] };

const ops: Op[] = [
  { method: "get", path: "/brands", summary: "List brands" },
  {
    method: "post",
    path: "/brands",
    summary: "Create a brand, or pass { url } to read it from a website",
    body: z.union([z.object({ url: z.string() }), brandInput]),
  },
  { method: "get", path: "/brands/{id}", summary: "Fetch a brand" },
  { method: "delete", path: "/brands/{id}", summary: "Delete a brand" },
  { method: "get", path: "/products", summary: "List products", query: ["brand_id"] },
  { method: "post", path: "/products", summary: "Create a product", body: productInput },
  {
    method: "get",
    path: "/uploads",
    summary: "List your library",
    query: ["query", "type", "limit"],
  },
  {
    method: "post",
    path: "/uploads",
    summary: "Upload a file (multipart 'file' field) or fetch one by URL",
    body: z.object({ url: z.string().url(), file_name: z.string().optional() }),
  },
  {
    method: "post",
    path: "/assets",
    summary: "Make an image, graphic, voiceover or ad copy (?wait=true to wait up to 55 s)",
    body: createAssetInput,
  },
  { method: "get", path: "/assets", summary: "List assets", query: ["type", "limit"] },
  {
    method: "get",
    path: "/assets/{id}",
    summary: "Fetch an asset (?wait=true to wait up to 40 s)",
  },
  {
    method: "post",
    path: "/assets/{id}/revise",
    summary: "Change an asset",
    body: reviseAssetInput,
  },
  { method: "post", path: "/webhooks", summary: "Register a webhook endpoint", body: webhookInput },
  { method: "get", path: "/webhooks", summary: "List webhook endpoints" },
  { method: "get", path: "/webhooks/{id}", summary: "Fetch an endpoint and its recent deliveries" },
  { method: "delete", path: "/webhooks/{id}", summary: "Delete a webhook endpoint" },
  { method: "get", path: "/voices", summary: "Narration voices" },
  { method: "get", path: "/credits", summary: "Credit balance, prices and recent spend" },
];

export function buildOpenApi() {
  const paths: Record<string, Record<string, unknown>> = {};
  for (const op of ops) {
    const params = [
      ...[...op.path.matchAll(/\{(\w+)\}/g)].map((m) => ({
        name: m[1],
        in: "path",
        required: true,
        schema: { type: "string" },
      })),
      ...(op.query ?? []).map((name) => ({ name, in: "query", schema: { type: "string" } })),
    ];
    paths[op.path] ??= {};
    paths[op.path][op.method] = {
      summary: op.summary,
      ...(params.length ? { parameters: params } : {}),
      ...(op.body
        ? {
            requestBody: {
              required: true,
              content: { "application/json": { schema: z.toJSONSchema(op.body, { io: "input" }) } },
            },
          }
        : {}),
      responses: {
        "200": {
          description: "{ success: true, data }",
          content: { "application/json": { schema: { type: "object" } } },
        },
        default: { description: "{ success: false, error: { code, message } }" },
      },
    };
  }
  return {
    openapi: "3.1.0",
    info: { title: "Adwright API", version: "1.0.0" },
    servers: [{ url: `${env.APP_URL}/api/v1` }],
    security: [{ bearer: [] }],
    components: { securitySchemes: { bearer: { type: "http", scheme: "bearer" } } },
    paths,
  };
}

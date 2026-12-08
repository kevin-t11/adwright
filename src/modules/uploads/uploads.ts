import "server-only";
import { and, desc, eq, ilike, inArray, or } from "drizzle-orm";
import { db, schema } from "@/db/client";
import { AppError, notFound } from "@/modules/core/errors";
import { newId } from "@/modules/core/ids";
import { getFile, publicUrl, putFile } from "@/modules/storage/storage";

const MAX_BYTES = 200 * 1024 * 1024;
type UploadRow = typeof schema.uploads.$inferSelect;
type Kind = UploadRow["kind"];

function kindFor(mimeType: string): Kind {
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.startsWith("video/")) return "video";
  if (mimeType.startsWith("audio/")) return "audio";
  throw new AppError("invalid_request", `Unsupported file type ${mimeType}`);
}

export function serializeUpload(u: UploadRow) {
  return {
    id: u.id,
    object: "upload" as const,
    type: u.kind,
    file_name: u.fileName,
    mime_type: u.mimeType,
    size_bytes: u.sizeBytes,
    url: publicUrl(u.storageKey),
    source_url: u.sourceUrl,
    created_at: u.createdAt,
  };
}

export async function saveUpload(
  accountId: string,
  file: { bytes: Uint8Array; mimeType: string; fileName: string; sourceUrl?: string },
) {
  if (file.bytes.byteLength > MAX_BYTES)
    throw new AppError("invalid_request", "Files are capped at 200 MB");
  const kind = kindFor(file.mimeType);
  const storageKey = await putFile(accountId, file.bytes, file.mimeType);
  const [row] = await db
    .insert(schema.uploads)
    .values({
      id: newId("upl"),
      accountId,
      kind,
      fileName: file.fileName,
      mimeType: file.mimeType,
      storageKey,
      sizeBytes: file.bytes.byteLength,
      sourceUrl: file.sourceUrl ?? null,
    })
    .returning();
  return serializeUpload(row);
}

export async function uploadFromUrl(accountId: string, url: string, fileName?: string) {
  let res: Response;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(30000) });
  } catch {
    throw new AppError("invalid_request", `Could not download ${url}`);
  }
  if (!res.ok) throw new AppError("invalid_request", `${url} answered ${res.status}`);
  const mimeType = res.headers.get("content-type")?.split(";")[0]?.trim() ?? "";
  const bytes = new Uint8Array(await res.arrayBuffer());
  const name = fileName ?? decodeURIComponent(new URL(url).pathname.split("/").pop() || "file");
  return saveUpload(accountId, { bytes, mimeType, fileName: name, sourceUrl: url });
}

export async function listUploads(
  accountId: string,
  opts: { query?: string; type?: Kind; limit?: number } = {},
) {
  const filters = [eq(schema.uploads.accountId, accountId)];
  if (opts.type) filters.push(eq(schema.uploads.kind, opts.type));
  if (opts.query) {
    const q = `%${opts.query}%`;
    const match = or(ilike(schema.uploads.fileName, q), ilike(schema.uploads.sourceUrl, q));
    if (match) filters.push(match);
  }
  const rows = await db
    .select()
    .from(schema.uploads)
    .where(and(...filters))
    .orderBy(desc(schema.uploads.createdAt))
    .limit(Math.min(opts.limit ?? 30, 100));
  return rows.map(serializeUpload);
}

export async function getUploadRows(accountId: string, ids: string[]) {
  if (ids.length === 0) return [];
  const rows = await db
    .select()
    .from(schema.uploads)
    .where(and(eq(schema.uploads.accountId, accountId), inArray(schema.uploads.id, ids)));
  const missing = ids.filter((id) => !rows.some((r) => r.id === id));
  if (missing.length) throw notFound(`Upload ${missing.join(", ")}`);
  return ids.map((id) => rows.find((r) => r.id === id)!);
}

export async function readUploadBytes(row: UploadRow) {
  return (await getFile(row.storageKey)).bytes;
}

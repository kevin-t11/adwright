import "server-only";
import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { env } from "@/config/env";
import { db, schema } from "@/db/client";
import { AppError, notFound } from "@/modules/core/errors";
import { getUploadRows, saveUpload, serializeUpload } from "./uploads";

const TTL_MS = 60 * 60 * 1000;
const MAX_FILES = 10;

export async function createUploadLink(accountId: string) {
  const id = `ul_${randomBytes(18).toString("base64url")}`;
  const expiresAt = new Date(Date.now() + TTL_MS);
  await db.insert(schema.uploadLinks).values({ id, accountId, uploadIds: [], expiresAt });
  return {
    link_id: id,
    url: `${env.APP_URL}/u/${id}`,
    expires_at: expiresAt,
    max_files: MAX_FILES,
  };
}

async function getLink(id: string) {
  const link = await db.query.uploadLinks.findFirst({ where: eq(schema.uploadLinks.id, id) });
  if (!link) throw notFound("Upload link");
  return link;
}

export async function uploadLinkStatus(id: string) {
  const link = await getLink(id);
  return {
    expired: link.expiresAt.getTime() < Date.now(),
    files: link.uploadIds.length,
    max_files: MAX_FILES,
  };
}

export async function addToUploadLink(
  id: string,
  file: { bytes: Uint8Array; mimeType: string; fileName: string },
) {
  const link = await getLink(id);
  if (link.expiresAt.getTime() < Date.now())
    throw new AppError("forbidden", "This upload link has expired");
  if (link.uploadIds.length >= MAX_FILES)
    throw new AppError("forbidden", `A link takes up to ${MAX_FILES} files`);
  const upload = await saveUpload(link.accountId, file);
  const fresh = await getLink(id);
  await db
    .update(schema.uploadLinks)
    .set({ uploadIds: [...fresh.uploadIds, upload.id] })
    .where(eq(schema.uploadLinks.id, id));
  return upload;
}

export async function checkUploadLink(accountId: string, id: string) {
  const link = await getLink(id);
  if (link.accountId !== accountId) throw notFound("Upload link");
  const rows = await getUploadRows(accountId, link.uploadIds);
  return {
    link_id: id,
    expired: link.expiresAt.getTime() < Date.now(),
    uploads: rows.map(serializeUpload),
  };
}

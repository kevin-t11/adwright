import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { env } from "@/config/env";
import { newId } from "@/modules/core/ids";

const extFor: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/svg+xml": "svg",
  "video/mp4": "mp4",
  "video/quicktime": "mov",
  "video/webm": "webm",
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/mp4": "m4a",
  "audio/ogg": "ogg",
};

export function mimeForKey(key: string) {
  const ext = key.split(".").pop();
  return Object.entries(extFor).find(([, e]) => e === ext)?.[0] ?? "application/octet-stream";
}

type Driver = {
  put: (key: string, bytes: Uint8Array, mimeType: string) => Promise<void>;
  get: (key: string) => Promise<Uint8Array>;
};

function diskDriver(): Driver {
  const root = path.resolve(env.STORAGE_DIR);
  const resolve = (key: string) => {
    const full = path.resolve(root, key);
    if (!full.startsWith(root + path.sep)) throw new Error("Invalid storage key");
    return full;
  };
  return {
    async put(key, bytes) {
      const full = resolve(key);
      await mkdir(path.dirname(full), { recursive: true });
      await writeFile(full, bytes);
    },
    async get(key) {
      return new Uint8Array(await readFile(resolve(key)));
    },
  };
}

function s3Driver(bucket: string): Driver {
  const client = new S3Client({
    region: env.S3_REGION,
    endpoint: env.S3_ENDPOINT,
    forcePathStyle: Boolean(env.S3_ENDPOINT),
    credentials:
      env.AWS_ACCESS_KEY_ID && env.AWS_SECRET_ACCESS_KEY
        ? { accessKeyId: env.AWS_ACCESS_KEY_ID, secretAccessKey: env.AWS_SECRET_ACCESS_KEY }
        : undefined,
  });
  return {
    async put(key, bytes, mimeType) {
      await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: bytes,
          ContentType: mimeType,
          CacheControl: "public, max-age=31536000, immutable",
        }),
      );
    },
    async get(key) {
      const res = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
      if (!res.Body) throw new Error(`Empty object ${key}`);
      return res.Body.transformToByteArray();
    },
  };
}

const driver = env.S3_BUCKET ? s3Driver(env.S3_BUCKET) : diskDriver();

export async function putFile(accountId: string, bytes: Uint8Array, mimeType: string) {
  const key = `${accountId}/${newId("f")}.${extFor[mimeType] ?? "bin"}`;
  await driver.put(key, bytes, mimeType);
  return key;
}

export async function getFile(key: string) {
  const bytes = await driver.get(key);
  return { bytes, size: bytes.byteLength, mimeType: mimeForKey(key) };
}

export const publicUrl = (key: string) =>
  env.S3_PUBLIC_URL ? `${env.S3_PUBLIC_URL}/${key}` : `${env.APP_URL}/files/${key}`;

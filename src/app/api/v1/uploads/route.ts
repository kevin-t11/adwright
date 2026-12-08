import { z } from "zod";
import { AppError } from "@/modules/core/errors";
import { api, parseQuery } from "@/modules/http/api";
import { listUploads, saveUpload, uploadFromUrl } from "@/modules/uploads/uploads";

export const GET = api(async ({ req, caller }) => {
  const q = parseQuery(
    req,
    z.object({
      query: z.string().optional(),
      type: z.enum(["image", "video", "audio"]).optional(),
      limit: z.coerce.number().int().optional(),
    }),
  );
  return { object: "list", data: await listUploads(caller.accountId, q) };
});

export const POST = api(
  async ({ req, caller }) => {
    const type = req.headers.get("content-type") ?? "";
    if (type.startsWith("multipart/form-data")) {
      const form = await req.formData();
      const file = form.get("file");
      if (!(file instanceof File))
        throw new AppError("invalid_request", "Send the file in a 'file' field");
      return saveUpload(caller.accountId, {
        bytes: new Uint8Array(await file.arrayBuffer()),
        mimeType: file.type,
        fileName: file.name,
      });
    }
    const body = z
      .object({ url: z.string().url(), file_name: z.string().optional() })
      .parse(await req.json());
    return uploadFromUrl(caller.accountId, body.url, body.file_name);
  },
  { status: 201, idempotent: true },
);

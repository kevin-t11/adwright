import { AppError } from "@/modules/core/errors";
import { fail, ok } from "@/modules/http/api";
import { addToUploadLink, uploadLinkStatus } from "@/modules/uploads/upload-links";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  try {
    return ok(await uploadLinkStatus((await params).id));
  } catch (error) {
    return fail(error);
  }
}

export async function POST(req: Request, { params }: Ctx) {
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File))
      throw new AppError("invalid_request", "Send the file in a 'file' field");
    const upload = await addToUploadLink((await params).id, {
      bytes: new Uint8Array(await file.arrayBuffer()),
      mimeType: file.type,
      fileName: file.name,
    });
    return ok({ id: upload.id, file_name: upload.file_name }, 201);
  } catch (error) {
    return fail(error);
  }
}

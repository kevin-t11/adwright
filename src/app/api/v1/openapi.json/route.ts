import { buildOpenApi } from "@/modules/http/openapi";

export async function GET() {
  return Response.json(buildOpenApi());
}

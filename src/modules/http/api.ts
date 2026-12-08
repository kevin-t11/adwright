import "server-only";
import { and, eq } from "drizzle-orm";
import { connection } from "next/server";
import { z } from "zod";
import { db, schema } from "@/db/client";
import { authenticate, type Caller } from "@/modules/accounts/authenticate";
import { AppError } from "@/modules/core/errors";
import { newId } from "@/modules/core/ids";

type Params = Record<string, string>;
type Handler = (ctx: { req: Request; caller: Caller; params: Params }) => Promise<unknown>;

export const ok = (data: unknown, status = 200) =>
  Response.json({ success: true, data }, { status });

export function fail(error: unknown) {
  if (error instanceof AppError)
    return Response.json(
      {
        success: false,
        error: { code: error.code, message: error.message, details: error.details },
      },
      { status: error.status },
    );
  if (error instanceof z.ZodError)
    return Response.json(
      {
        success: false,
        error: { code: "invalid_request", message: z.prettifyError(error), details: error.issues },
      },
      { status: 400 },
    );
  console.error("[api] unhandled", error);
  return Response.json(
    { success: false, error: { code: "internal", message: "Something went wrong" } },
    { status: 500 },
  );
}

export async function parseBody<S extends z.ZodType>(req: Request, schema: S): Promise<z.infer<S>> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new AppError("invalid_request", "The body must be JSON");
  }
  return schema.parse(raw);
}

export function parseQuery<S extends z.ZodType>(req: Request, schema: S): z.infer<S> {
  return schema.parse(Object.fromEntries(new URL(req.url).searchParams));
}

export function api(handler: Handler, opts: { status?: number; idempotent?: boolean } = {}) {
  return async (req: Request, context: { params: Promise<Params> }) => {
    await connection();
    try {
      const caller = await authenticate(req);
      const params = (await context.params) ?? {};
      const key = opts.idempotent ? req.headers.get("idempotency-key") : null;
      const route = new URL(req.url).pathname;
      if (key) {
        const prior = await db.query.idempotencyKeys.findFirst({
          where: and(
            eq(schema.idempotencyKeys.accountId, caller.accountId),
            eq(schema.idempotencyKeys.key, key),
            eq(schema.idempotencyKeys.route, route),
          ),
        });
        if (prior)
          return new Response(prior.body, {
            status: prior.status,
            headers: { "content-type": "application/json", "idempotent-replayed": "true" },
          });
      }
      const data = await handler({ req, caller, params });
      const status = opts.status ?? 200;
      const body = JSON.stringify({ success: true, data });
      if (key)
        await db
          .insert(schema.idempotencyKeys)
          .values({ id: newId("idem"), accountId: caller.accountId, key, route, status, body })
          .onConflictDoNothing();
      return new Response(body, { status, headers: { "content-type": "application/json" } });
    } catch (error) {
      return fail(error);
    }
  };
}

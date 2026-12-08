export type ErrorCode =
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "invalid_request"
  | "insufficient_credits"
  | "upstream_failed"
  | "conflict"
  | "internal";

const statusFor: Record<ErrorCode, number> = {
  unauthorized: 401,
  forbidden: 403,
  not_found: 404,
  invalid_request: 400,
  insufficient_credits: 402,
  upstream_failed: 502,
  conflict: 409,
  internal: 500,
};

export class AppError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }

  get status() {
    return statusFor[this.code];
  }
}

export const notFound = (what: string) => new AppError("not_found", `${what} not found`);

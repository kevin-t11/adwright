"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const isForm = init?.body instanceof FormData;
  const res = await fetch(`/api/v1${path}`, {
    ...init,
    headers: isForm ? init?.headers : { "content-type": "application/json", ...init?.headers },
  });
  const json = await res.json().catch(() => null);
  if (!json?.success)
    throw new ApiError(json?.error?.code ?? "internal", json?.error?.message ?? "Request failed");
  return json.data as T;
}

export function useApi<T>(
  path: string,
  opts: { refetchInterval?: number | false | ((data: T | undefined) => number | false) } = {},
) {
  const { refetchInterval } = opts;
  return useQuery({
    queryKey: [path],
    queryFn: () => apiFetch<T>(path),
    refetchInterval:
      typeof refetchInterval === "function"
        ? (q) => refetchInterval(q.state.data)
        : refetchInterval,
  });
}

export function useApiMutation<I, O>(fn: (input: I) => Promise<O>, invalidate: string[] = []) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => invalidate.forEach((key) => client.invalidateQueries({ queryKey: [key] })),
  });
}

export const post = <O>(path: string, body: unknown) =>
  apiFetch<O>(path, {
    method: "POST",
    body: body instanceof FormData ? body : JSON.stringify(body),
  });
export const del = <O>(path: string) => apiFetch<O>(path, { method: "DELETE" });

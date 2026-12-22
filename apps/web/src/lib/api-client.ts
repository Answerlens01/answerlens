import { apiErrorSchema, type ErrorCode } from "@answerlens/shared";
import type { z } from "zod";

export class ApiClientError extends Error {
  constructor(
    readonly code: ErrorCode | "NETWORK_ERROR" | "INVALID_RESPONSE",
    message: string,
    readonly status: number,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

export type ApiRequestInit = Omit<RequestInit, "body"> & { json?: unknown };

const API_PREFIX = "/api/v1";

// The one place the web app talks to the API. Components never call fetch directly:
// they use query hooks in features/<name>/ built on this function.
// Responses are validated with the shared Zod schemas, so a changed API fails loudly.
export async function apiFetch<S extends z.ZodType>(
  path: string,
  schema: S,
  { json, headers, ...init }: ApiRequestInit = {},
): Promise<z.infer<S>> {
  let response: Response;
  try {
    response = await fetch(`${API_PREFIX}${path}`, {
      credentials: "include",
      ...init,
      headers: {
        ...(json !== undefined ? { "content-type": "application/json" } : {}),
        ...headers,
      },
      body: json !== undefined ? JSON.stringify(json) : undefined,
    });
  } catch (cause) {
    throw new ApiClientError(
      "NETWORK_ERROR",
      cause instanceof Error ? cause.message : "Network error",
      0,
    );
  }

  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const parsed = apiErrorSchema.safeParse(payload);
    if (parsed.success) {
      const { code, message, details } = parsed.data.error;
      throw new ApiClientError(code, message, response.status, details);
    }
    throw new ApiClientError(
      "INVALID_RESPONSE",
      `Request failed (${response.status})`,
      response.status,
    );
  }

  const result = schema.safeParse(payload);
  if (!result.success) {
    throw new ApiClientError(
      "INVALID_RESPONSE",
      "Response did not match the expected shape",
      response.status,
      result.error.issues,
    );
  }
  return result.data;
}

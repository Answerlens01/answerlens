import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { ApiClientError, apiFetch } from "./api-client";

const schema = z.object({ status: z.string() });

function mockFetch(body: unknown, status = 200) {
  const fn = vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fn);
  return fn;
}

afterEach(() => vi.unstubAllGlobals());

describe("apiFetch", () => {
  it("returns data validated by the schema and sends cookies", async () => {
    const fetchMock = mockFetch({ status: "ok" });
    await expect(apiFetch("/health", schema)).resolves.toEqual({ status: "ok" });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/health",
      expect.objectContaining({ credentials: "include" }),
    );
  });

  it("sends JSON bodies with a content type", async () => {
    const fetchMock = mockFetch({ status: "ok" });
    await apiFetch("/x", schema, { method: "POST", json: { a: 1 } });
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(init.body).toBe('{"a":1}');
    expect(init.headers).toMatchObject({ "content-type": "application/json" });
  });

  it("turns the shared error shape into ApiClientError", async () => {
    mockFetch({ error: { code: "NOT_FOUND", message: "Brand not found" } }, 404);
    await expect(apiFetch("/brands/1", schema)).rejects.toMatchObject({
      name: "ApiClientError",
      code: "NOT_FOUND",
      status: 404,
      message: "Brand not found",
    });
  });

  it("rejects a response that does not match the schema", async () => {
    mockFetch({ nope: true });
    await expect(apiFetch("/health", schema)).rejects.toMatchObject({ code: "INVALID_RESPONSE" });
  });

  it("wraps network failures", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    const error = await apiFetch("/health", schema).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiClientError);
    expect(error).toMatchObject({ code: "NETWORK_ERROR" });
  });
});

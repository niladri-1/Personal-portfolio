import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, apiRequest } from "@/services/api";

const respond = (status, body, ok = status < 400) =>
  vi.fn().mockResolvedValue({ ok, status, json: async () => body });

afterEach(() => vi.unstubAllGlobals());

describe("apiRequest", () => {
  it("builds the query string, skipping empty values", async () => {
    const fetchMock = respond(200, { success: true, data: [] });
    vi.stubGlobal("fetch", fetchMock);
    await apiRequest("/projects", { query: { page: 2, q: "", status: undefined, limit: 10, x: null } });
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/api\/v1\/projects\?page=2&limit=10$/);
  });

  it("sends the bearer token and JSON body", async () => {
    const fetchMock = respond(200, { success: true });
    vi.stubGlobal("fetch", fetchMock);
    await apiRequest("/admin/profile", { method: "PUT", body: { a: 1 }, token: "tok" });
    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers.Authorization).toBe("Bearer tok");
    expect(init.headers["Content-Type"]).toBe("application/json");
    expect(init.method).toBe("PUT");
    expect(init.body).toBe('{"a":1}');
  });

  it("does not send credentials or auth headers for public calls", async () => {
    const fetchMock = respond(200, { success: true });
    vi.stubGlobal("fetch", fetchMock);
    await apiRequest("/profile");
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBeUndefined();
    expect(fetchMock.mock.calls[0][1].credentials).toBeUndefined();
  });

  it("throws ApiError with status, message and field errors", async () => {
    vi.stubGlobal("fetch", respond(422, { success: false, message: "Validation failed", errors: [{ field: "title", message: "Required" }] }));
    await expect(apiRequest("/x")).rejects.toMatchObject({
      name: "ApiError",
      status: 422,
      message: "Validation failed",
      errors: [{ field: "title", message: "Required" }],
    });
  });

  it("handles non-JSON error bodies", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 502, json: async () => { throw new Error("html"); } }));
    await expect(apiRequest("/x")).rejects.toMatchObject({ status: 502, message: "Request failed (502)" });
  });

  it("treats success:false with HTTP 200 as an error", async () => {
    vi.stubGlobal("fetch", respond(200, { success: false, message: "nope" }, true));
    await expect(apiRequest("/x")).rejects.toBeInstanceOf(ApiError);
  });

  it("reports network failures with status 0", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    await expect(apiRequest("/x")).rejects.toMatchObject({ status: 0, message: expect.stringMatching(/Network error/) });
  });
});

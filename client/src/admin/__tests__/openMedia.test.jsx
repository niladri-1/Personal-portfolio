import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useOpenMedia } from "../lib/adminApi";

vi.mock("@clerk/react", () => ({ useAuth: () => ({ getToken: async () => "session-token" }) }));

const doc = { _id: "doc1", kind: "document", secureUrl: "https://cdn/x.pdf" };
let win;

beforeEach(() => {
  win = { location: { href: "" }, close: vi.fn() };
  vi.spyOn(window, "open").mockReturnValue(win);
  URL.createObjectURL = vi.fn(() => "blob:pdf-1");
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => vi.unstubAllGlobals());

describe("useOpenMedia (admin PDF preview)", () => {
  it("fetches the pdf with the bearer token and opens it as a blob", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, blob: async () => new Blob(["%PDF"]) });
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(() => useOpenMedia());
    await result.current(doc);
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/api\/v1\/admin\/media\/doc1\/file$/);
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe("Bearer session-token");
    expect(win.location.href).toBe("blob:pdf-1");
    expect(window.open).toHaveBeenCalledTimes(1);
  });

  it("opens images directly without calling the API", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(() => useOpenMedia());
    await result.current({ _id: "i1", kind: "image", secureUrl: "https://cdn/a.jpg" });
    expect(window.open).toHaveBeenCalledWith("https://cdn/a.jpg", "_blank", "noopener,noreferrer");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("closes the blank tab and surfaces the server message when the document is unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, json: async () => ({ message: "Document is temporarily unavailable." }) }));
    const { result } = renderHook(() => useOpenMedia());
    await expect(result.current(doc)).rejects.toThrow("Document is temporarily unavailable.");
    expect(win.close).toHaveBeenCalled();
  });

  it("falls back to a generic message for non-JSON failures and still closes the tab", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, json: async () => { throw new Error("html"); } }));
    const { result } = renderHook(() => useOpenMedia());
    await expect(result.current(doc)).rejects.toThrow("Unable to open this document");
    expect(win.close).toHaveBeenCalled();
  });

  it("copes with a blocked popup (window.open returns null)", async () => {
    window.open.mockReturnValueOnce(null).mockReturnValue(win);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, blob: async () => new Blob(["%PDF"]) }));
    const { result } = renderHook(() => useOpenMedia());
    await result.current(doc);
    expect(window.open).toHaveBeenLastCalledWith("blob:pdf-1", "_blank");
  });
});

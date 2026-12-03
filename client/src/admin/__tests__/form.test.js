import { describe, expect, it } from "vitest";
import { emptyItem, getIn, initialValues, mapServerErrors, setIn, toPayload, validate } from "../lib/form";

const fields = [
  { type: "section", label: "S" },
  { name: "title", label: "Title", type: "text", required: true, maxLength: 10 },
  { name: "url", label: "URL", type: "url" },
  { name: "email", label: "Email", type: "email" },
  { name: "order", label: "Order", type: "number", min: 0, max: 100 },
  { name: "start", label: "Start", type: "date", required: true },
  { name: "featured", label: "Featured", type: "checkbox" },
  { name: "tags", label: "Tags", type: "tags" },
  { name: "lines", label: "Lines", type: "list" },
  { name: "thumb", label: "Thumb", type: "media" },
  { name: "images", label: "Images", type: "mediaMulti" },
  { name: "hidden", label: "Hidden", type: "checkboxGroup", options: [] },
  { name: "social.github", label: "GitHub", type: "url" },
  { name: "tz", label: "TZ", type: "timezone" },
  {
    name: "links",
    label: "Links",
    type: "objectList",
    fields: [
      { name: "label", label: "Label", type: "text", required: true },
      { name: "url", label: "URL", type: "url", required: true },
    ],
  },
];

describe("getIn / setIn", () => {
  it("reads and writes dotted paths without mutating the input", () => {
    const base = { social: { github: "a" } };
    const next = setIn(base, "social.linkedin", "b");
    expect(next).toEqual({ social: { github: "a", linkedin: "b" } });
    expect(base).toEqual({ social: { github: "a" } });
    expect(getIn(next, "social.linkedin")).toBe("b");
    expect(getIn({}, "a.b.c")).toBeUndefined();
    expect(setIn({}, "a.b.c", 1)).toEqual({ a: { b: { c: 1 } } });
  });
});

describe("initialValues", () => {
  it("builds safe defaults for every field type", () => {
    const v = emptyItem(fields);
    expect(v).toMatchObject({
      title: "", url: "", order: "", start: "", featured: false, tags: [], lines: [],
      thumb: null, images: [], hidden: [], tz: "", links: [], social: { github: "" },
    });
  });

  it("normalises server data: iso dates become yyyy-mm-dd, nulls become empty", () => {
    const v = initialValues(fields, {
      title: "T", start: "2024-06-01T00:00:00.000Z", order: 0, featured: true,
      thumb: { _id: "m1" }, images: [null, { _id: "m2" }], tags: null, social: { github: "https://g" },
      links: [{ label: "L", url: "https://u" }],
    });
    expect(v.start).toBe("2024-06-01");
    expect(v.order).toBe(0);
    expect(v.featured).toBe(true);
    expect(v.images).toEqual([{ _id: "m2" }]);
    expect(v.tags).toEqual([]);
    expect(v.social.github).toBe("https://g");
    expect(v.links[0]).toEqual({ label: "L", url: "https://u" });
  });

  it("applies select/checkbox defaults", () => {
    const v = emptyItem([
      { name: "status", type: "select", default: "published", options: ["published"] },
      { name: "visible", type: "checkbox", default: true },
    ]);
    expect(v).toEqual({ status: "published", visible: true });
  });
});

describe("toPayload", () => {
  it("converts form state into the API shape (ids, numbers, nulls, trimmed lists)", () => {
    const payload = toPayload(fields, {
      title: "  Hello  ", url: "https://a.b", email: "", order: "5", start: "2024-06-01", featured: 1,
      tags: [" a ", "", "b"], lines: ["x", "  "], thumb: { _id: "m1", secureUrl: "u" }, images: [{ _id: "m2" }, { _id: "m3" }],
      hidden: ["/skills"], social: { github: "https://g" }, tz: "Asia/Kolkata",
      links: [{ label: "L", url: "https://u" }],
    });
    expect(payload).toMatchObject({
      title: "Hello", order: 5, start: "2024-06-01", featured: true, tags: ["a", "b"], lines: ["x"],
      thumb: "m1", images: ["m2", "m3"], hidden: ["/skills"], social: { github: "https://g" }, tz: "Asia/Kolkata",
      links: [{ label: "L", url: "https://u" }],
    });
  });

  it("clears removed media with null and empty dates with null (so they can be unset)", () => {
    const p = toPayload(fields, { thumb: null, start: "", images: [] });
    expect(p.thumb).toBeNull();
    expect(p.start).toBeNull();
    expect(p.images).toEqual([]);
  });

  it("omits blank numbers so the server default applies", () => {
    expect("order" in toPayload(fields, { order: "" })).toBe(false);
    expect(toPayload(fields, { order: "0" }).order).toBe(0);
  });

  it("never emits section headings", () => {
    expect(Object.keys(toPayload(fields, {}))).not.toContain("S");
  });
});

describe("validate", () => {
  const ok = { title: "ok", start: "2024-01-01" };

  it("flags required fields, including empty arrays and nulls", () => {
    const e = validate(fields, {});
    expect(e.title).toMatch(/required/);
    expect(e.start).toMatch(/required/);
    expect(validate([{ name: "m", label: "M", type: "media", required: true }], { m: null }).m).toMatch(/required/);
    expect(validate([{ name: "t", label: "T", type: "tags", required: true }], { t: [] }).t).toMatch(/required/);
  });

  it("rejects unsafe and malformed urls, accepts http(s)", () => {
    expect(validate(fields, { ...ok, url: "javascript:alert(1)" }).url).toBeTruthy();
    expect(validate(fields, { ...ok, url: "ftp://x.y" }).url).toBeTruthy();
    expect(validate(fields, { ...ok, url: "nope" }).url).toBeTruthy();
    expect(validate(fields, { ...ok, url: "https://ok.dev/x?y=1" }).url).toBeUndefined();
    expect(validate(fields, { ...ok, social: { github: "javascript:1" } })["social.github"]).toBeTruthy();
  });

  it("validates email, number range and max length", () => {
    expect(validate(fields, { ...ok, email: "bad" }).email).toBeTruthy();
    expect(validate(fields, { ...ok, email: "a@b.co" }).email).toBeUndefined();
    expect(validate(fields, { ...ok, order: "-1" }).order).toMatch(/Minimum/);
    expect(validate(fields, { ...ok, order: "101" }).order).toMatch(/Maximum/);
    expect(validate(fields, { ...ok, order: "abc" }).order).toMatch(/number/);
    expect(validate(fields, { ...ok, title: "x".repeat(11) }).title).toMatch(/Maximum 10/);
  });

  it("allows zero and empty optional values", () => {
    expect(validate(fields, { ...ok, order: 0 })).toEqual({});
  });

  it("validates nested objectList rows with indexed keys", () => {
    const e = validate(fields, { ...ok, links: [{ label: "", url: "bad" }, { label: "ok", url: "https://x.y" }] });
    expect(e["links.0.label"]).toMatch(/required/);
    expect(e["links.0.url"]).toBeTruthy();
    expect(e["links.1.label"]).toBeUndefined();
  });
});

describe("mapServerErrors", () => {
  it("maps field errors and tolerates missing data", () => {
    expect(mapServerErrors({ errors: [{ field: "title", message: "bad" }, { field: "title", message: "dup" }] })).toEqual({ title: "bad" });
    expect(mapServerErrors({})).toEqual({});
    expect(mapServerErrors(undefined)).toEqual({});
  });
});

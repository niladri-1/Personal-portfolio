import { describe, expect, it } from "vitest";
import {
  fileUrl,
  formatBytes,
  formatCertDate,
  formatPeriod,
  formatTimezone,
  optimizeImage,
  timezoneOptions,
  utcOffset,
} from "../format";

describe("formatCertDate", () => {
  it.each([
    ["2025-04-22", "22nd April 2025"],
    ["2025-01-01", "1st January 2025"],
    ["2025-02-02", "2nd February 2025"],
    ["2025-03-03", "3rd March 2025"],
    ["2025-05-04", "4th May 2025"],
    ["2025-06-11", "11th June 2025"],
    ["2025-07-12", "12th July 2025"],
    ["2025-08-13", "13th August 2025"],
    ["2025-09-21", "21st September 2025"],
    ["2025-10-22", "22nd October 2025"],
    ["2025-11-23", "23rd November 2025"],
    ["2025-12-31", "31st December 2025"],
  ])("%s → %s", (input, expected) => {
    expect(formatCertDate(input)).toBe(expected);
  });

  it("is independent of the viewer's timezone (stored dates are UTC midnight)", () => {
    expect(formatCertDate("2025-04-22T00:00:00.000Z")).toBe("22nd April 2025");
    expect(formatCertDate("2024-12-31T00:00:00.000Z")).toBe("31st December 2024");
    expect(formatCertDate("2024-02-29T00:00:00.000Z")).toBe("29th February 2024");
  });

  it("returns an empty string for missing or invalid input", () => {
    expect(formatCertDate("")).toBe("");
    expect(formatCertDate(null)).toBe("");
    expect(formatCertDate(undefined)).toBe("");
    expect(formatCertDate("garbage")).toBe("");
  });
});

describe("formatPeriod", () => {
  const start = "2024-06-01T00:00:00.000Z";
  const end = "2024-08-01T00:00:00.000Z";

  it("short month names for experience", () => {
    expect(formatPeriod(start, end)).toBe("Jun 2024 - Aug 2024");
  });

  it("long month names for education", () => {
    expect(formatPeriod("2020-07-01T00:00:00.000Z", "2024-06-01T00:00:00.000Z", { long: true })).toBe(
      "July 2020 - June 2024",
    );
  });

  it("current roles end in Present, even if an end date is stored", () => {
    expect(formatPeriod(start, end, { current: true })).toBe("Jun 2024 - Present");
    expect(formatPeriod(start, null, { current: true, long: true })).toBe("June 2024 - Present");
  });

  it("handles a missing end date and a missing start date", () => {
    expect(formatPeriod(start, null)).toBe("Jun 2024");
    expect(formatPeriod(null, end)).toBe("");
    expect(formatPeriod("bad", end)).toBe("");
  });

  it("year boundaries do not shift with timezone", () => {
    expect(formatPeriod("2023-01-01T00:00:00.000Z", "2023-12-01T00:00:00.000Z")).toBe("Jan 2023 - Dec 2023");
  });
});

describe("optimizeImage", () => {
  const url = "https://res.cloudinary.com/demo/image/upload/v1/portfolio/a.jpg";

  it("injects automatic format, quality and width", () => {
    expect(optimizeImage(url, 800)).toBe(
      "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_800/v1/portfolio/a.jpg",
    );
    expect(optimizeImage(url)).toContain("/upload/f_auto,q_auto/");
  });

  it("never touches pdfs, foreign urls or empty values", () => {
    const pdf = "https://res.cloudinary.com/demo/image/upload/v1/x.pdf";
    expect(optimizeImage(pdf, 100)).toBe(pdf);
    expect(optimizeImage("https://example.com/a.png", 100)).toBe("https://example.com/a.png");
    expect(optimizeImage("", 100)).toBe("");
    expect(optimizeImage(undefined)).toBe("");
  });
});

describe("fileUrl", () => {
  it("routes documents through the API so the PDF viewer always works", () => {
    expect(fileUrl({ _id: "abc123", kind: "document", secureUrl: "https://cdn/x.pdf" })).toMatch(
      /\/api\/v1\/files\/abc123$/,
    );
  });

  it("uses the CDN url for images and tolerates missing media", () => {
    expect(fileUrl({ _id: "1", kind: "image", secureUrl: "https://cdn/x.jpg" })).toBe("https://cdn/x.jpg");
    expect(fileUrl(null)).toBe("");
    expect(fileUrl(undefined)).toBe("");
  });
});

describe("formatBytes", () => {
  it.each([
    [0, "0 B"],
    [1023, "1023 B"],
    [1024, "1.0 KB"],
    [1536, "1.5 KB"],
    [5 * 1024 * 1024, "5.0 MB"],
  ])("%i → %s", (n, label) => expect(formatBytes(n)).toBe(label));
});

describe("timezones", () => {
  it("keeps the original portfolio wording for India", () => {
    expect(formatTimezone("Asia/Kolkata")).toBe("IST (UTC+5:30)");
    expect(formatTimezone("Asia/Calcutta")).toBe("IST (UTC+5:30)");
  });

  it.each([
    ["UTC", "UTC"],
    ["Asia/Kathmandu", "Kathmandu (UTC+5:45)"],
    ["Pacific/Kiritimati", "Kiritimati (UTC+14)"],
    ["Asia/Tokyo", "Tokyo (UTC+9)"],
  ])("%s → %s", (zone, label) => expect(formatTimezone(zone)).toBe(label));

  it("includes the offset for DST regions and a readable abbreviation", () => {
    expect(formatTimezone("America/New_York")).toMatch(/^E[SD]T \(UTC-[45]\)$/);
    expect(formatTimezone("Europe/London")).toMatch(/\(UTC(\+0|\+1)\)$/);
  });

  it("passes legacy or invalid values through unchanged and handles empty", () => {
    expect(formatTimezone("IST (UTC+5:30)")).toBe("IST (UTC+5:30)");
    expect(formatTimezone("Mars/Base")).toBe("Mars/Base");
    expect(formatTimezone("")).toBe("");
    expect(formatTimezone(undefined)).toBe("");
  });

  it("computes UTC offsets including half and quarter hours", () => {
    expect(utcOffset("Asia/Kolkata")).toBe("+5:30");
    expect(utcOffset("Asia/Kathmandu")).toBe("+5:45");
    expect(utcOffset("Atlantic/Reykjavik")).toBe("+0");
    expect(utcOffset("Not/AZone")).toBeNull();
  });

  it("offers every IANA zone plus UTC, sorted and labelled", () => {
    const options = timezoneOptions();
    expect(options.length).toBeGreaterThan(300);
    expect(options.find((o) => o.value === "Asia/Kolkata").label).toBe("Asia/Kolkata (UTC+5:30)");
    expect(options.find((o) => o.value === "Asia/Calcutta")).toBeUndefined();
    expect(options.find((o) => o.value === "Asia/Kathmandu")).toBeTruthy();
    expect(options.find((o) => o.value === "America/Argentina/Buenos_Aires")).toBeTruthy();
    expect(options.find((o) => o.value === "UTC").label).toBe("UTC");
    expect(new Set(options.map((o) => o.value)).size).toBe(options.length);
  });

  it("keeps an unknown current value selectable instead of silently dropping it", () => {
    const options = timezoneOptions("IST (UTC+5:30)");
    expect(options[0]).toEqual({ value: "IST (UTC+5:30)", label: "IST (UTC+5:30)" });
  });
});

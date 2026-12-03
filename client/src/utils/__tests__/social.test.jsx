import { renderHook } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as content from "@/hooks/useContent";
import { faviconUrl, useFavicon } from "@/hooks/useFavicon";
import Contact from "@/pages/Contact";
import Footer from "@/components/Footer";
import { dmyToIso, formatDMY, formatDateTime, isIsoDate, isoToDMY } from "../format";
import { buildSocialLinks, githubUsername } from "../social";

vi.mock("@/hooks/useContent", () => ({
  useSiteSettings: vi.fn(),
  useHiddenPages: vi.fn(() => []),
  useContactInfo: vi.fn(),
}));

describe("githubUsername", () => {
  it.each([
    ["https://github.com/octocat", "octocat"],
    ["https://www.github.com/octocat/", "octocat"],
    ["https://github.com/octo-cat/repo/issues", "octo-cat"],
    ["http://GitHub.com/Octocat?tab=repositories", "Octocat"],
    ["https://github.com/", ""],
    ["https://gitlab.com/octocat", ""],
    ["https://github.com.evil.com/octocat", ""],
    ["https://github.com/-bad", ""],
    ["https://github.com/has space", ""],
    ["octocat", ""],
    ["", ""],
    [undefined, ""],
    [null, ""],
  ])("%s → %s", (url, expected) => expect(githubUsername(url)).toBe(expected));
});

describe("buildSocialLinks", () => {
  it("returns only configured links, in a stable order, with icons", () => {
    const links = buildSocialLinks({
      github: "https://github.com/a", linkedin: "", facebook: "https://facebook.com/a",
      instagram: "https://instagram.com/a", youtube: "https://youtube.com/@a", twitter: "@a_b",
      socialOthers: [{ label: "Blog", url: "https://blog.dev" }],
    });
    expect(links.map((l) => l.key)).toEqual(["github", "facebook", "instagram", "youtube", "twitter", "other-0"]);
    expect(links.find((l) => l.key === "twitter").href).toBe("https://x.com/a_b");
    expect(links.every((l) => typeof l.Icon === "object" || typeof l.Icon === "function")).toBe(true);
    expect(links.at(-1)).toMatchObject({ label: "Blog", href: "https://blog.dev" });
  });

  it("copes with nothing configured", () => {
    expect(buildSocialLinks({})).toEqual([]);
    expect(buildSocialLinks()).toEqual([]);
    expect(buildSocialLinks({ twitter: "  " })).toEqual([]);
  });
});

describe("dd/mm/yyyy helpers", () => {
  it("converts both ways and rejects impossible dates", () => {
    expect(isoToDMY("2025-04-22")).toBe("22/04/2025");
    expect(isoToDMY("2025-04-22T00:00:00.000Z")).toBe("22/04/2025");
    expect(isoToDMY("")).toBe("");
    expect(dmyToIso("22/04/2025")).toBe("2025-04-22");
    expect(dmyToIso("5/4/2025")).toBe("2025-04-05");
    expect(dmyToIso("29/02/2024")).toBe("2024-02-29");
    expect(dmyToIso("29/02/2023")).toBeNull();
    expect(dmyToIso("31/04/2025")).toBeNull();
    expect(dmyToIso("1/1/1899")).toBeNull();
    expect(dmyToIso("22-04-2025")).toBeNull();
    expect(isIsoDate("2025-13-01")).toBe(false);
    expect(isIsoDate("2025-1-1")).toBe(false);
  });

  it("formats stored UTC dates the same in every timezone", () => {
    expect(formatDMY("2025-04-22T00:00:00.000Z")).toBe("22/04/2025");
    expect(formatDMY("2024-12-31T00:00:00.000Z")).toBe("31/12/2024");
    expect(formatDMY(null)).toBe("");
  });

  it("date-times use dd/mm/yyyy and a 12-hour clock", () => {
    const d = new Date(2026, 11, 2, 19, 5);
    expect(formatDateTime(d)).toBe("02/12/2026, 07:05 pm");
    expect(formatDateTime(new Date(2026, 0, 9, 0, 30))).toBe("09/01/2026, 12:30 am");
    expect(formatDateTime("garbage")).toBe("");
  });
});

describe("favicon follows the navbar logo", () => {
  const setLinks = () => {
    document.head.innerHTML = `
      <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
      <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png" />
      <link rel="apple-touch-icon" href="/apple.png" />`;
  };
  const hrefs = () => [...document.querySelectorAll("link")].map((l) => l.getAttribute("href"));

  beforeEach(() => setLinks());

  it("swaps every icon link to the uploaded logo as a PNG", () => {
    content.useSiteSettings.mockReturnValue({ data: { navbar: { logo: { secureUrl: "https://res.cloudinary.com/demo/image/upload/v1/logo.jpg" } } } });
    renderHook(() => useFavicon());
    hrefs().forEach((h) => expect(h).toBe("https://res.cloudinary.com/demo/image/upload/f_png,w_192,h_192,c_fit/v1/logo.jpg"));
    document.querySelectorAll("link").forEach((l) => {
      if (l.rel !== "apple-touch-icon") expect(l.getAttribute("type")).toBe("image/png");
      expect(l.hasAttribute("sizes")).toBe(false);
    });
  });

  it("restores the original icons when the logo is removed", () => {
    const logo = { navbar: { logo: { secureUrl: "https://res.cloudinary.com/demo/image/upload/v1/logo.jpg" } } };
    content.useSiteSettings.mockReturnValue({ data: logo });
    const { rerender } = renderHook(() => useFavicon());
    content.useSiteSettings.mockReturnValue({ data: { navbar: {} } });
    rerender();
    expect(hrefs()).toEqual(["/favicon.svg", "/favicon-32.png", "/apple.png"]);
    expect(document.querySelector('link[sizes="32x32"]')).not.toBeNull();
    expect(document.querySelector('link[href="/favicon.svg"]').getAttribute("type")).toBe("image/svg+xml");
  });

  it("leaves the default icons alone when no logo was ever set", () => {
    content.useSiteSettings.mockReturnValue({ data: undefined });
    renderHook(() => useFavicon());
    expect(hrefs()).toEqual(["/favicon.svg", "/favicon-32.png", "/apple.png"]);
  });

  it("creates an icon link if the page had none", () => {
    document.head.innerHTML = "";
    content.useSiteSettings.mockReturnValue({ data: { navbar: { logo: { secureUrl: "https://res.cloudinary.com/demo/image/upload/v1/l.png" } } } });
    renderHook(() => useFavicon());
    expect(document.querySelector('link[rel="icon"]').getAttribute("href")).toContain("f_png");
  });

  it("only rewrites Cloudinary image urls", () => {
    expect(faviconUrl("https://example.com/logo.png")).toBe("https://example.com/logo.png");
    expect(faviconUrl("")).toBe("");
  });
});

describe("social icons on the public site", () => {
  const info = {
    email: "me@x.dev", github: "https://github.com/me", linkedin: "https://linkedin.com/in/me",
    facebook: "https://facebook.com/me", instagram: "https://instagram.com/me", youtube: "",
    twitter: "", socialOthers: [{ label: "Medium", url: "https://medium.com/@me" }], whatsapp: "911", phoneRaw: "+911",
  };

  beforeEach(() => {
    content.useSiteSettings.mockReturnValue({ data: undefined });
    content.useContactInfo.mockReturnValue({ profile: { name: "Nil" }, info, hours: {} });
  });

  it("Footer shows every configured social as an icon link, and none that are not configured", () => {
    render(<MemoryRouter><Footer /></MemoryRouter>);
    ["GitHub", "LinkedIn", "Facebook", "Instagram", "Medium"].forEach((n) =>
      expect(screen.getByRole("link", { name: `${n} profile` })).toBeInTheDocument(),
    );
    expect(screen.queryByRole("link", { name: "YouTube profile" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Facebook profile" })).toHaveAttribute("href", "https://facebook.com/me");
  });

  it("Contact page 'Connect with Me' shows them in the same style, WhatsApp after LinkedIn", () => {
    render(<MemoryRouter><Contact /></MemoryRouter>);
    const labels = ["GitHub", "LinkedIn", "WhatsApp", "Facebook", "Instagram", "Medium"];
    const found = labels.map((l) => screen.getByRole("link", { name: l }));
    found.forEach((a) => expect(a).toHaveAttribute("target", "_blank"));
    const order = [...document.querySelectorAll("a")].map((a) => a.textContent.trim()).filter((t) => labels.includes(t));
    expect(order).toEqual(labels);
    expect(screen.queryByRole("link", { name: "YouTube" })).not.toBeInTheDocument();
  });

  it("Contact page hides WhatsApp when no number is set and never renders empty links", () => {
    content.useContactInfo.mockReturnValue({ profile: {}, info: { ...info, whatsapp: "", github: "" }, hours: {} });
    render(<MemoryRouter><Contact /></MemoryRouter>);
    expect(screen.queryByRole("link", { name: "WhatsApp" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "GitHub" })).not.toBeInTheDocument();
  });

  it("the public contact form has helpful placeholders", () => {
    render(<MemoryRouter><Contact /></MemoryRouter>);
    expect(screen.getByLabelText("Name")).toHaveAttribute("placeholder", "Your full name");
    expect(screen.getByLabelText("Email")).toHaveAttribute("placeholder", "you@example.com");
    expect(screen.getByLabelText("Subject")).toHaveAttribute("placeholder", expect.stringMatching(/about/i));
    expect(screen.getByLabelText("Message")).toHaveAttribute("placeholder", expect.stringMatching(/message here/i));
  });
});

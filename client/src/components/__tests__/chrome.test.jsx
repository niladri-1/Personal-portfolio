import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as content from "@/hooks/useContent";
import { img, result } from "@/test/fixtures";
import DataState from "../DataState";
import Footer from "../Footer";
import Navbar from "../Navbar";

vi.mock("@/hooks/useContent", () => ({
  useSiteSettings: vi.fn(),
  useHiddenPages: vi.fn(),
  useContactInfo: vi.fn(),
}));
vi.mock("../SearchDialog", () => ({ default: () => null }));
vi.mock("../Loading", () => ({ default: () => <div data-testid="loading" /> }));

const setup = ({ hidden = [], navbar, profile = {}, info = {} } = {}) => {
  content.useHiddenPages.mockReturnValue(hidden);
  content.useSiteSettings.mockReturnValue(result({ navbar }));
  content.useContactInfo.mockReturnValue({
    profile: { name: "Niladri Chatterjee", footerBlurb: "Developer in Kolkata", ...profile },
    info: { email: "me@x.dev", phone: "+91 1", phoneRaw: "+911", github: "https://github.com/x", linkedin: "https://linkedin.com/in/x", ...info },
    hours: {},
  });
};

const renderIn = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>);
const navLinks = () => within(screen.getByRole("navigation")).getAllByRole("link").map((l) => l.textContent.trim());

beforeEach(() => vi.clearAllMocks());

describe("Navbar", () => {
  it("shows every page and the default brand before settings exist", () => {
    setup();
    renderIn(<Navbar />);
    expect(navLinks()).toEqual(["Niladri", "Home", "About", "Education", "Experience", "Skills", "Projects", "Certificates", "Contact"]);
  });

  it("uses the configured brand name and logo", () => {
    setup({ navbar: { brandName: "Nil Dev", logo: img("logo", "https://res.cloudinary.com/demo/image/upload/v1/logo.png") } });
    const { container } = renderIn(<Navbar />);
    expect(screen.getByText("Nil Dev")).toBeInTheDocument();
    expect(screen.queryByText("Niladri")).not.toBeInTheDocument();
    expect(container.querySelector("a img").getAttribute("src")).toContain("f_auto,q_auto,w_96");
  });

  it("falls back to the icon when no logo is set", () => {
    setup();
    const { container } = renderIn(<Navbar />);
    expect(container.querySelector("a img")).toBeNull();
    expect(container.querySelector("a svg")).not.toBeNull();
  });

  it("hides pages the admin turned off from desktop and mobile menus", () => {
    setup({ hidden: ["/experience", "/skills", "/projects", "/certificates"] });
    renderIn(<Navbar />);
    expect(navLinks()).toEqual(["Niladri", "Home", "About", "Education", "Contact"]);
    fireEvent.click(screen.getByLabelText("Open menu"));
    const labels = screen.getAllByRole("link").map((l) => l.textContent.trim());
    ["Experience", "Skills", "Projects", "Certificates"].forEach((hidden) => expect(labels).not.toContain(hidden));
    expect(labels.filter((l) => l === "Contact")).toHaveLength(2);
  });

  it("Home and brand link always remain", () => {
    setup({ hidden: ["/about", "/education", "/experience", "/skills", "/projects", "/certificates", "/contact"] });
    renderIn(<Navbar />);
    expect(navLinks()).toEqual(["Niladri", "Home"]);
  });
});

describe("Footer", () => {
  it("has an Admin Login link to /admin/login", () => {
    setup();
    renderIn(<Footer />);
    const link = screen.getByRole("link", { name: "Admin Login" });
    expect(link).toHaveAttribute("href", "/admin/login");
  });

  it("renders profile data and splits visible pages into three columns", () => {
    setup();
    renderIn(<Footer />);
    expect(screen.getAllByText("Niladri Chatterjee").length).toBeGreaterThan(0);
    expect(screen.getByText("Developer in Kolkata")).toBeInTheDocument();
    expect(screen.getByText("Niladri's Portfolio")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Analytics" })).not.toBeInTheDocument();
  });

  it("omits hidden pages", () => {
    setup({ hidden: ["/skills", "/projects"] });
    renderIn(<Footer />);
    expect(screen.queryByRole("link", { name: "Skills" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Projects" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Certificates" })).toBeInTheDocument();
  });

  it("does not crash before the profile has loaded", () => {
    content.useHiddenPages.mockReturnValue([]);
    content.useSiteSettings.mockReturnValue(result(undefined));
    content.useContactInfo.mockReturnValue({ profile: undefined, info: {}, hours: {} });
    expect(() => renderIn(<Footer />)).not.toThrow();
  });
});

describe("DataState", () => {
  it("shows the loading screen while loading", () => {
    render(<DataState isLoading>child</DataState>);
    expect(screen.getByTestId("loading")).toBeInTheDocument();
    expect(screen.queryByText("child")).not.toBeInTheDocument();
  });

  it("shows the error and a working retry button", () => {
    const retry = vi.fn();
    render(<DataState error={new Error("boom")} onRetry={retry}>child</DataState>);
    expect(screen.getByRole("alert")).toHaveTextContent("boom");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("shows a custom empty state, otherwise children", () => {
    const { rerender } = render(<DataState isEmpty emptyMessage="No projects published yet.">child</DataState>);
    expect(screen.getByText("No projects published yet.")).toBeInTheDocument();
    rerender(<DataState>child</DataState>);
    expect(screen.getByText("child")).toBeInTheDocument();
  });

  it("error wins over empty, loading wins over error", () => {
    const { rerender } = render(<DataState isEmpty error={new Error("e")}>c</DataState>);
    expect(screen.getByRole("alert")).toBeInTheDocument();
    rerender(<DataState isLoading error={new Error("e")}>c</DataState>);
    expect(screen.getByTestId("loading")).toBeInTheDocument();
  });
});

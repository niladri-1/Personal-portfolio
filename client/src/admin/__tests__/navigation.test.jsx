import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as adminApi from "@/admin/lib/adminApi";

vi.mock("@clerk/react", () => ({
  ClerkProvider: ({ children }) => <>{children}</>,
  useAuth: () => ({ isLoaded: true, isSignedIn: true, getToken: async () => "tok" }),
  useClerk: () => ({ signOut: vi.fn() }),
  UserButton: () => null,
  SignIn: () => null,
}));
vi.mock("@/components/PublicChrome", () => ({ default: ({ children }) => <div data-testid="public-chrome">{children}</div> }));
vi.mock("@/hooks/useFavicon", () => ({ useFavicon: () => {} }));
vi.mock("@/admin/lib/adminApi", () => ({
  useAdminApi: vi.fn(),
  useAdminData: vi.fn(),
  useAdminInvalidate: vi.fn(),
  useOpenMedia: vi.fn(),
}));

const PROFILE = {
  name: "Niladri", title: "Dev", heroHeadline: "Hello", email: "me@x.dev", timezone: "Asia/Kolkata",
  aboutParagraphs: ["About text"], quickFacts: ["Fact"], interests: ["AI"], achievements: [],
  social: { github: "https://github.com/me", others: [] }, officeHours: {},
};

const profileLike = (path) =>
  path === "/profile" || path === "/settings"
    ? { data: { success: true, data: path === "/profile" ? PROFILE : { navbar: { brandName: "Nil", hiddenPages: [] } } } }
    : { data: { success: true, data: { counts: {}, recentActivity: [], categories: [], skills: [] }, meta: { page: 1, pages: 1, total: 0 } } };

let AdminApp;

beforeEach(async () => {
  vi.clearAllMocks();
  vi.stubEnv("VITE_CLERK_PUBLISHABLE_KEY", "pk_test_x");
  adminApi.useAdminApi.mockReturnValue(vi.fn().mockResolvedValue({ success: true, data: {} }));
  adminApi.useAdminInvalidate.mockReturnValue(vi.fn());
  adminApi.useOpenMedia.mockReturnValue(vi.fn());
  adminApi.useAdminData.mockImplementation((path) => ({ ...profileLike(path), error: undefined, isLoading: false, mutate: vi.fn() }));
  vi.resetModules();
  ({ default: AdminApp } = await import("../AdminApp"));
});

const renderAt = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/admin/*" element={<AdminApp />} />
      </Routes>
    </MemoryRouter>,
  );

const go = async (label) => {
  const nav = await screen.findByRole("navigation", { name: "Admin" });
  fireEvent.click(within(nav).getByRole("link", { name: label }));
};

describe("moving between admin pages that share one profile document", () => {
  it("About → Contact → Home → About never crashes and every box shows its saved data", async () => {
    renderAt("/admin/about");
    expect(await screen.findByDisplayValue("About text")).toBeInTheDocument();

    await go("Contact");
    expect(await screen.findByDisplayValue("me@x.dev")).toBeInTheDocument();
    expect(screen.queryByDisplayValue("About text")).not.toBeInTheDocument();

    await go("Home");
    expect(await screen.findByDisplayValue("Niladri")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Hello")).toBeInTheDocument();

    await go("About");
    expect(await screen.findByDisplayValue("About text")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Fact")).toBeInTheDocument();
  });

  it("Contact → About and Navbar → Home also work (every pair)", async () => {
    renderAt("/admin/contact");
    expect(await screen.findByDisplayValue("me@x.dev")).toBeInTheDocument();
    await go("About");
    expect(await screen.findByDisplayValue("About text")).toBeInTheDocument();
    await go("Navbar");
    expect(await screen.findByDisplayValue("Nil")).toBeInTheDocument();
    await go("Home");
    expect(await screen.findByDisplayValue("Niladri")).toBeInTheDocument();
  });

  it("leaving a list page and opening a form never shows stale list data in the boxes", async () => {
    renderAt("/admin/projects");
    await screen.findByRole("heading", { name: "Projects" });
    await go("About");
    expect(await screen.findByDisplayValue("About text")).toBeInTheDocument();
    await go("Messages");
    await screen.findByRole("heading", { name: "Messages" });
    await go("Contact");
    expect(await screen.findByDisplayValue("me@x.dev")).toBeInTheDocument();
  });

  it("search text typed on one list page does not leak into the next list page", async () => {
    renderAt("/admin/projects");
    const search = await screen.findByPlaceholderText(/Search projects/i);
    fireEvent.change(search, { target: { value: "react" } });
    await go("Certificates");
    expect(await screen.findByPlaceholderText(/Search certificates/i)).toHaveValue("");
  });

  it("a slow first response (no data yet) shows a spinner, not empty boxes", async () => {
    adminApi.useAdminData.mockImplementation(() => ({ data: undefined, error: undefined, isLoading: true, mutate: vi.fn() }));
    renderAt("/admin/about");
    expect(await screen.findByText("Loading...")).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });
});

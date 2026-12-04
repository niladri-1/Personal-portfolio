import { render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as adminApi from "@/admin/lib/adminApi";
import { ApiError } from "@/services/api";

const clerk = vi.hoisted(() => ({ auth: { isLoaded: true, isSignedIn: false, getToken: async () => "tok" } }));

vi.mock("@clerk/react", () => ({
  ClerkProvider: ({ children }) => <>{children}</>,
  useAuth: () => clerk.auth,
  useClerk: () => ({ signOut: vi.fn() }),
  UserButton: () => null,
  SignIn: () => <div data-testid="sign-in" />,
}));
vi.mock("@/components/index", () => ({
  Background3D: () => <div data-testid="background" />,
  Navbar: () => <nav data-testid="site-navbar" />,
  Footer: () => <footer data-testid="site-footer" />,
  ErrorBoundary: ({ children }) => <>{children}</>,
  Loading: () => null,
}));
vi.mock("@/hooks/useFavicon", () => ({ useFavicon: () => {} }));
vi.mock("@/admin/lib/adminApi", () => ({
  useAdminApi: vi.fn(),
  useAdminData: vi.fn(),
  useAdminInvalidate: vi.fn(),
  useOpenMedia: vi.fn(),
}));

const renderAt = async (path) => {
  vi.stubEnv("VITE_CLERK_PUBLISHABLE_KEY", "pk_test_x");
  vi.resetModules();
  const { default: AdminApp } = await import("../AdminApp");
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/admin/*" element={<AdminApp />} />
      </Routes>
    </MemoryRouter>,
  );
};

beforeEach(() => {
  vi.clearAllMocks();
  clerk.auth = { isLoaded: true, isSignedIn: false, getToken: async () => "tok" };
  adminApi.useAdminInvalidate.mockReturnValue(vi.fn());
  adminApi.useOpenMedia.mockReturnValue(vi.fn());
  adminApi.useAdminApi.mockReturnValue(vi.fn().mockResolvedValue({ success: true, data: {} }));
  adminApi.useAdminData.mockReturnValue({ data: { success: true, data: { counts: {}, recentActivity: [] } }, error: undefined, isLoading: false, mutate: vi.fn() });
});

describe("/admin/login uses the same layout as the public pages", () => {
  it("shows the animated background, navbar, sign-in form and footer, in that order", async () => {
    const { container } = await renderAt("/admin/login");
    expect(await screen.findByTestId("sign-in")).toBeInTheDocument();
    expect(screen.getByTestId("background")).toBeInTheDocument();
    expect(screen.getByTestId("site-navbar")).toBeInTheDocument();
    expect(screen.getByTestId("site-footer")).toBeInTheDocument();

    const order = [...container.querySelectorAll("[data-testid]")].map((el) => el.dataset.testid);
    expect(order).toEqual(["background", "site-navbar", "sign-in", "site-footer"]);
    expect(within(container.querySelector("main")).getByTestId("sign-in")).toBeInTheDocument();
  });

  it("the sub-paths Clerk uses during sign-in (verification steps) keep the layout", async () => {
    await renderAt("/admin/login/factor-two");
    expect(await screen.findByTestId("sign-in")).toBeInTheDocument();
    expect(screen.getByTestId("site-navbar")).toBeInTheDocument();
    expect(screen.getByTestId("site-footer")).toBeInTheDocument();
  });

  it("anonymous visits to any admin page end up on the styled login page", async () => {
    await renderAt("/admin/messages");
    expect(await screen.findByTestId("sign-in")).toBeInTheDocument();
    expect(screen.getByTestId("site-navbar")).toBeInTheDocument();
    expect(screen.getByTestId("background")).toBeInTheDocument();
  });

  it("the access-denied screen uses the same layout", async () => {
    clerk.auth = { isLoaded: true, isSignedIn: true, getToken: async () => "tok" };
    adminApi.useAdminApi.mockReturnValue(vi.fn().mockRejectedValue(new ApiError(403, "Forbidden")));
    await renderAt("/admin");
    expect(await screen.findByText("Access denied")).toBeInTheDocument();
    expect(screen.getByTestId("site-navbar")).toBeInTheDocument();
    expect(screen.getByTestId("site-footer")).toBeInTheDocument();
  });

  it("the signed-in dashboard keeps its own admin layout (no public navbar, footer or background)", async () => {
    clerk.auth = { isLoaded: true, isSignedIn: true, getToken: async () => "tok" };
    await renderAt("/admin");
    expect(await screen.findByRole("navigation", { name: "Admin" })).toBeInTheDocument();
    expect(screen.queryByTestId("site-navbar")).not.toBeInTheDocument();
    expect(screen.queryByTestId("site-footer")).not.toBeInTheDocument();
    expect(screen.queryByTestId("background")).not.toBeInTheDocument();
  });
});

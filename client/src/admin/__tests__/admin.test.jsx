import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as adminApi from "@/admin/lib/adminApi";
import { ApiError } from "@/services/api";
import { img, pdf } from "@/test/fixtures";
import FormFields from "../components/FormFields";
import SingletonForm from "../components/SingletonForm";
import { ToastProvider } from "../components/Toast";
import { RESOURCES, SINGLETONS } from "../config/resources";
import { initialValues } from "../lib/form";

const clerk = vi.hoisted(() => ({
  auth: { isLoaded: true, isSignedIn: true, getToken: async () => "tok" },
  signOut: vi.fn(),
}));

vi.mock("@clerk/react", () => ({
  ClerkProvider: ({ children }) => <>{children}</>,
  useAuth: () => clerk.auth,
  useClerk: () => ({ signOut: clerk.signOut }),
  UserButton: () => <div data-testid="user-button" />,
  SignIn: () => <div data-testid="sign-in" />,
}));

vi.mock("@/components/PublicChrome", () => ({ default: ({ children }) => <div data-testid="public-chrome">{children}</div> }));
vi.mock("@/hooks/useFavicon", () => ({ useFavicon: () => {} }));
vi.mock("@/admin/lib/adminApi", () => ({
  useAdminApi: vi.fn(),
  useAdminData: vi.fn(),
  useAdminInvalidate: vi.fn(),
  useOpenMedia: vi.fn(),
}));

const mockData = (data) => adminApi.useAdminData.mockReturnValue({ data: { success: true, data }, error: undefined, isLoading: false, mutate: vi.fn() });

beforeEach(() => {
  vi.clearAllMocks();
  clerk.auth = { isLoaded: true, isSignedIn: true, getToken: async () => "tok" };
  adminApi.useOpenMedia.mockReturnValue(vi.fn());
  adminApi.useAdminInvalidate.mockReturnValue(vi.fn().mockResolvedValue(undefined));
});

const wrap = (ui) => render(<ToastProvider>{ui}</ToastProvider>);

describe("FormFields", () => {
  const renderFields = (fields, item = {}) => {
    const onChange = vi.fn();
    const values = initialValues(fields, item);
    wrap(<FormFields fields={fields} values={values} onChange={onChange} />);
    return onChange;
  };

  it("timezone is a searchable dropdown of every zone, preselecting the saved value", async () => {
    const user = userEvent.setup();
    renderFields([{ name: "timezone", label: "Timezone", type: "timezone" }], { timezone: "Asia/Kolkata" });
    const box = screen.getByRole("combobox", { name: "Timezone" });
    expect(box).toHaveTextContent("Asia/Kolkata (UTC+5:30)");
    await user.click(box);
    expect(screen.getByPlaceholderText("Search city, country or offset...")).toBeInTheDocument();
    expect(screen.getAllByRole("option").length).toBeGreaterThan(300);
  });

  it("typing in the timezone search filters the list and selecting reports the IANA id", async () => {
    const user = userEvent.setup();
    const onChange = renderFields([{ name: "timezone", label: "Timezone", type: "timezone" }]);
    await user.click(screen.getByRole("combobox", { name: "Timezone" }));
    await user.type(screen.getByPlaceholderText("Search city, country or offset..."), "dhaka");
    const options = screen.getAllByRole("option");
    expect(options).toHaveLength(1);
    await user.click(options[0]);
    expect(onChange).toHaveBeenCalledWith("timezone", "Asia/Dhaka");
  });

  it("a legacy free-text timezone stays visible instead of vanishing", () => {
    renderFields([{ name: "timezone", label: "Timezone", type: "timezone" }], { timezone: "IST (UTC+5:30)" });
    expect(screen.getByRole("combobox", { name: "Timezone" })).toHaveTextContent("IST (UTC+5:30)");
  });

  it("checkbox group toggles values on and off without duplicates", () => {
    const fields = [{ name: "hidden", label: "Hide", type: "checkboxGroup", options: [{ value: "/skills", label: "Skills" }, { value: "/projects", label: "Projects" }] }];
    const onChange = renderFields(fields, { hidden: ["/projects"] });
    expect(screen.getByLabelText("Projects")).toBeChecked();
    expect(screen.getByLabelText("Skills")).not.toBeChecked();
    fireEvent.click(screen.getByLabelText("Skills"));
    expect(onChange).toHaveBeenLastCalledWith("hidden", ["/projects", "/skills"]);
    fireEvent.click(screen.getByLabelText("Projects"));
    expect(onChange).toHaveBeenLastCalledWith("hidden", []);
  });

  it("education has no logo field any more", () => {
    expect(RESOURCES.education.fields.map((f) => f.name)).not.toContain("logo");
  });

  it("LinkedIn field is labelled 'LinkedIn followers count' (3 words)", () => {
    const f = SINGLETONS.home.fields.find((x) => x.name === "social.linkedInFollowers");
    expect(f.label).toBe("LinkedIn followers count");
    expect(f.label.split(" ")).toHaveLength(3);
  });

  it("tags: Enter and comma add, backspace removes, duplicates ignored", async () => {
    const user = userEvent.setup();
    const onChange = renderFields([{ name: "tags", label: "Tags", type: "tags" }], { tags: ["a"] });
    await user.type(screen.getByRole("textbox"), "b,{Enter}");
    expect(onChange).toHaveBeenCalledWith("tags", ["a", "b"]);
    onChange.mockClear();
    await user.type(screen.getByRole("textbox"), "a{Enter}");
    expect(onChange).not.toHaveBeenCalledWith("tags", ["a", "a"]);
  });

  it("shows validation errors under the field", () => {
    const fields = [{ name: "title", label: "Title", type: "text", required: true }];
    wrap(<FormFields fields={fields} values={{ title: "" }} onChange={() => {}} errors={{ title: "Title is required" }} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Title is required");
  });
});

describe("page split: Navbar / Home / About / Contact / Settings", () => {
  const names = (c) => c.fields.filter((f) => f.type !== "section").map((f) => f.name);

  it("each page edits only its own fields", () => {
    expect(names(SINGLETONS.home)).toEqual(["name", "title", "heroHeadline", "shortIntro", "resume", "social.linkedInFollowers"]);
    expect(names(SINGLETONS.about)).toEqual(["profileImage", "aboutParagraphs", "quickFacts", "interests", "achievements"]);
    expect(names(SINGLETONS.contact)).toEqual(expect.arrayContaining(["email", "phone", "timezone", "officeHours.weekday", "social.github", "footerBlurb"]));
    expect(names(SINGLETONS.navbar)).toEqual(["navbar.brandName", "navbar.logo", "navbar.hiddenPages"]);
    const all = [...names(SINGLETONS.home), ...names(SINGLETONS.about), ...names(SINGLETONS.contact)];
    expect(new Set(all).size).toBe(all.length);
  });

  it("navbar page can hide the four optional pages the owner mentioned", () => {
    const opts = SINGLETONS.navbar.fields.find((f) => f.name === "navbar.hiddenPages").options.map((o) => o.label);
    ["Experience", "Skills", "Projects", "Certificates"].forEach((p) => expect(opts).toContain(p));
    expect(opts).not.toContain("Home");
  });

  const savePayload = async (config, data, act) => {
    mockData(data);
    const api = vi.fn().mockResolvedValue({ success: true, data });
    adminApi.useAdminApi.mockReturnValue(api);
    wrap(<SingletonForm config={config} />);
    await act();
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(api).toHaveBeenCalled());
    return api.mock.calls[0];
  };

  it("Contact saves only contact keys (never touches name, about or resume) and keeps social partial", async () => {
    const [path, opts] = await savePayload(
      SINGLETONS.contact,
      { name: "N", email: "a@b.co", timezone: "Asia/Kolkata", social: { github: "https://g.dev", linkedInFollowers: "4000+" } },
      async () => {
        const user = userEvent.setup();
        await user.click(screen.getByRole("combobox", { name: "Timezone" }));
        await user.type(screen.getByPlaceholderText("Search city, country or offset..."), "dhaka");
        await user.click(screen.getByRole("option"));
      },
    );
    expect(path).toBe("/profile");
    expect(opts.method).toBe("PUT");
    expect(opts.body.timezone).toBe("Asia/Dhaka");
    expect(opts.body.email).toBe("a@b.co");
    expect(Object.keys(opts.body)).not.toEqual(expect.arrayContaining(["name"]));
    expect(opts.body.resume).toBeUndefined();
    expect(opts.body.aboutParagraphs).toBeUndefined();
    expect(opts.body.social).not.toHaveProperty("linkedInFollowers");
    expect(opts.body.social.github).toBe("https://g.dev");
  });

  it("Navbar page saves brand, logo id and hidden pages to /settings", async () => {
    const [path, opts] = await savePayload(
      SINGLETONS.navbar,
      { navbar: { brandName: "Niladri", logo: img("logo1"), hiddenPages: [] }, siteName: "kept" },
      async () => {
        fireEvent.change(screen.getByLabelText("Brand name"), { target: { value: "Nil" } });
        fireEvent.click(screen.getByLabelText("Skills"));
        fireEvent.click(screen.getByLabelText("Certificates"));
      },
    );
    expect(path).toBe("/settings");
    expect(opts.body).toEqual({ navbar: { brandName: "Nil", logo: "logo1", hiddenPages: ["/skills", "/certificates"] } });
  });

  it("Home page keeps the resume reference and linkedIn count", async () => {
    const [, opts] = await savePayload(
      SINGLETONS.home,
      { name: "N", title: "T", resume: pdf("cv1"), social: { linkedInFollowers: "4000+", github: "https://g.dev" } },
      async () => fireEvent.change(screen.getByLabelText("LinkedIn followers count"), { target: { value: "4500+" } }),
    );
    expect(opts.body.resume).toBe("cv1");
    expect(opts.body.social).toEqual({ linkedInFollowers: "4500+" });
    expect(opts.body.email).toBeUndefined();
  });

  it("Save is disabled until something changes and required fields block saving", async () => {
    mockData({});
    const api = vi.fn();
    adminApi.useAdminApi.mockReturnValue(api);
    wrap(<SingletonForm config={SINGLETONS.home} />);
    const save = screen.getByRole("button", { name: "Save changes" });
    expect(save).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/Headline/), { target: { value: "Hi" } });
    expect(save).toBeEnabled();
    fireEvent.click(save);
    expect(await screen.findAllByText(/is required/)).not.toHaveLength(0);
    expect(api).not.toHaveBeenCalled();
  });

  it("server field errors are shown and the form stays editable", async () => {
    mockData({ name: "N", title: "T", email: "x@y.co" });
    const api = vi.fn().mockRejectedValue(new ApiError(422, "Validation failed", [{ field: "heroHeadline", message: "Too long" }]));
    adminApi.useAdminApi.mockReturnValue(api);
    wrap(<SingletonForm config={SINGLETONS.home} />);
    fireEvent.change(screen.getByLabelText(/Headline/), { target: { value: "x" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByText("Too long")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save changes" })).toBeEnabled();
  });
});

describe("admin app shell", () => {
  const renderApp = async (path) => {
    vi.stubEnv("VITE_CLERK_PUBLISHABLE_KEY", "pk_test_x");
    vi.resetModules();
    const { default: AdminApp } = await import("../AdminApp");
    const { ApiError: Err } = await import("@/services/api");
    return { Err, ...render(
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/admin/*" element={<AdminApp />} />
        </Routes>
      </MemoryRouter>,
    ) };
  };

  it("sidebar order matches the requested menu", async () => {
    const api = vi.fn().mockResolvedValue({ success: true, data: {} });
    adminApi.useAdminApi.mockReturnValue(api);
    mockData({ counts: {}, recentActivity: [] });
    await renderApp("/admin");
    const nav = await screen.findByRole("navigation", { name: "Admin" });
    const labels = within(nav).getAllByRole("link").map((a) => a.textContent.trim());
    expect(labels).toEqual(["Dashboard", "Navbar", "Home", "About", "Education", "Experience", "Skills", "Projects", "Certificates", "Contact", "Messages", "Analytics", "Media", "Settings"]);
  });

  it("each sidebar link points at its own route", async () => {
    adminApi.useAdminApi.mockReturnValue(vi.fn().mockResolvedValue({ success: true, data: {} }));
    mockData({ counts: {}, recentActivity: [] });
    await renderApp("/admin");
    const nav = await screen.findByRole("navigation", { name: "Admin" });
    const map = Object.fromEntries(within(nav).getAllByRole("link").map((a) => [a.textContent.trim(), a.getAttribute("href")]));
    expect(map).toMatchObject({ Dashboard: "/admin", Navbar: "/admin/navbar", Home: "/admin/home", About: "/admin/about", Contact: "/admin/contact", Projects: "/admin/projects", Settings: "/admin/settings" });
  });

  it("legacy /admin/profile redirects to the Home editor", async () => {
    adminApi.useAdminApi.mockReturnValue(vi.fn().mockResolvedValue({ success: true, data: {} }));
    mockData({});
    await renderApp("/admin/profile");
    expect(await screen.findByRole("heading", { name: "Home" })).toBeInTheDocument();
  });

  it("anonymous visitors are sent to the login page", async () => {
    clerk.auth = { isLoaded: true, isSignedIn: false, getToken: async () => null };
    adminApi.useAdminApi.mockReturnValue(vi.fn());
    await renderApp("/admin/messages");
    expect(await screen.findByTestId("sign-in")).toBeInTheDocument();
  });

  it("403 from /me shows Access denied", async () => {
    vi.stubEnv("VITE_CLERK_PUBLISHABLE_KEY", "pk_test_x");
    adminApi.useAdminApi.mockReturnValue(vi.fn().mockRejectedValue(new ApiError(403, "Forbidden")));
    await renderApp("/admin");
    expect(await screen.findByText("Access denied")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(clerk.signOut).toHaveBeenCalled();
  });

  it("a network error shows a retry instead of 'Access denied'", async () => {
    adminApi.useAdminApi.mockReturnValue(vi.fn().mockRejectedValue(new ApiError(0, "Network error. Please check your connection.")));
    await renderApp("/admin");
    expect(await screen.findByText("Unable to verify access")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });

  it("the dashboard renders counts", async () => {
    adminApi.useAdminApi.mockReturnValue(vi.fn().mockResolvedValue({ success: true, data: {} }));
    mockData({ counts: { projects: 4, certificates: 6, skills: 30, experience: 4, education: 2, messages: 9, unreadMessages: 3, visitors: 120 }, recentActivity: [] });
    await renderApp("/admin");
    expect(await screen.findByText("120")).toBeInTheDocument();
    expect(screen.getByText("3 unread")).toBeInTheDocument();
  });
});

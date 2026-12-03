import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as content from "@/hooks/useContent";
import { img, pdf, result } from "@/test/fixtures";
import About from "../About";
import Certificates from "../Certificates";
import Education from "../Education";
import Experience from "../Experience";
import Home from "../Home";
import Projects from "../Projects";
import Skills from "../Skills";

vi.mock("@/hooks/useContent", () => ({
  useProfile: vi.fn(),
  useContactInfo: vi.fn(),
  useProjects: vi.fn(),
  useCertificates: vi.fn(),
  useSkills: vi.fn(),
  useExperience: vi.fn(),
  useEducation: vi.fn(),
}));
const swrKeys = vi.hoisted(() => []);
vi.mock("swr", () => ({
  default: (key) => {
    swrKeys.push(key);
    return { data: { public_repos: 25 } };
  },
}));
vi.mock("@/components/Loading", () => ({ default: () => <div data-testid="loading" /> }));

const renderPage = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>);
const hrefs = () => screen.getAllByRole("link").map((a) => a.getAttribute("href"));

beforeEach(() => vi.clearAllMocks());

describe("Home", () => {
  const profile = (extra = {}) => ({
    name: "Niladri Chatterjee", heroHeadline: "I design & code for web", shortIntro: "Full stack dev.",
    resume: pdf("cv1"), ...extra,
  });
  const info = { email: "me@x.dev", github: "https://github.com/x", linkedin: "https://linkedin.com/in/x", linkedInFollowers: "4000+", whatsapp: "+911", phoneRaw: "+911" };
  const setup = (p = profile(), extra = {}) =>
    content.useContactInfo.mockReturnValue({ profile: p, info, hours: {}, isLoading: false, error: undefined, retry: vi.fn(), ...extra });

  it("renders the database content", () => {
    setup();
    renderPage(<Home />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Niladri Chatterjee");
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("I design & code for web");
    expect(screen.getByText("Full stack dev.")).toBeInTheDocument();
    expect(screen.getByText("4000+")).toBeInTheDocument();
  });

  it("uses smaller hero text than before (name max text-7xl, headline max text-5xl)", () => {
    setup();
    renderPage(<Home />);
    const h1 = screen.getByRole("heading", { level: 1 }).className;
    const h2 = screen.getByRole("heading", { level: 2 }).className;
    expect(h1).toContain("md:text-7xl");
    expect(h1).not.toMatch(/text-8xl/);
    expect(h1).toContain("break-words");
    expect(h2).toContain("md:text-5xl");
    expect(h2).not.toMatch(/text-6xl/);
  });

  it("Download CV goes through the API file route", () => {
    setup();
    renderPage(<Home />);
    const cv = screen.getByRole("link", { name: /Download CV/i });
    expect(cv.getAttribute("href")).toMatch(/\/api\/v1\/files\/cv1$/);
    expect(cv).toHaveAttribute("target", "_blank");
  });

  it("hides the CV button when no resume is uploaded", () => {
    setup(profile({ resume: null }));
    renderPage(<Home />);
    expect(screen.queryByRole("link", { name: /Download CV/i })).not.toBeInTheDocument();
  });

  it("shows loading and error states with retry", () => {
    setup(undefined, { isLoading: true });
    const { unmount } = renderPage(<Home />);
    expect(screen.getByTestId("loading")).toBeInTheDocument();
    unmount();
    const retry = vi.fn();
    setup(undefined, { error: new Error("Network error"), retry });
    renderPage(<Home />);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalled();
  });
});

describe("About", () => {
  const data = {
    name: "Niladri", aboutParagraphs: ["Para one", "Para two"], quickFacts: ["Fact A"], interests: ["AI"],
    achievements: [{ icon: "award", title: "Hackathon", description: "Won" }, { icon: "unknown-icon", title: "Fallback", description: "x" }],
    profileImage: img("p1"), resume: pdf("cv9"),
  };

  it("renders paragraphs, facts, achievements (unknown icons fall back) and interests", () => {
    content.useProfile.mockReturnValue(result(data));
    renderPage(<About />);
    expect(screen.getByText("Para one")).toBeInTheDocument();
    expect(screen.getByText("Para two")).toBeInTheDocument();
    expect(screen.getByText("Fact A")).toBeInTheDocument();
    expect(screen.getByText("Hackathon")).toBeInTheDocument();
    expect(screen.getByText("Fallback")).toBeInTheDocument();
    expect(screen.getByText("AI")).toBeInTheDocument();
    expect(screen.getByAltText("Niladri")).toBeInTheDocument();
    expect(hrefs()).toContain("/skills");
  });

  it("CV link uses the file route; sections and image are omitted when empty", () => {
    content.useProfile.mockReturnValue(result({ ...data }));
    const { unmount } = renderPage(<About />);
    expect(hrefs().find((h) => h.includes("/files/"))).toMatch(/files\/cv9$/);
    unmount();
    content.useProfile.mockReturnValue(result({ name: "N" }));
    renderPage(<About />);
    expect(screen.queryByText("Achievements")).not.toBeInTheDocument();
    expect(screen.queryByText("Areas of Interest")).not.toBeInTheDocument();
    expect(screen.queryByText("Quick Facts")).not.toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Download CV/i })).not.toBeInTheDocument();
  });
});

describe("Education", () => {
  const edu = (extra = {}) => ({
    _id: "e1", institution: "ABC University", degree: "B.Tech CSE", location: "Kolkata", grade: "CGPA 8.48",
    startDate: "2020-07-01T00:00:00.000Z", endDate: "2024-06-01T00:00:00.000Z", tags: ["DSA", "DBMS"],
    description: "Studied things.", image: img("i1"), result: pdf("r1"), ...extra,
  });

  it("renders period in long month format, tags and a result link via the file route", () => {
    content.useEducation.mockReturnValue(result([edu()]));
    renderPage(<Education />);
    expect(screen.getByText("July 2020 - June 2024")).toBeInTheDocument();
    expect(screen.getByText("DSA")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /View Result/i }).getAttribute("href")).toMatch(/files\/r1$/);
  });

  it("no logo is rendered anywhere (field removed)", () => {
    content.useEducation.mockReturnValue(result([edu({ logo: img("logo") })]));
    renderPage(<Education />);
    expect(screen.getAllByRole("img")).toHaveLength(1);
  });

  it("handles missing result, image and tags; ongoing study shows Present", () => {
    content.useEducation.mockReturnValue(result([edu({ result: null, image: null, tags: [], current: true, endDate: null })]));
    renderPage(<Education />);
    expect(screen.queryByRole("link", { name: /View Result/i })).not.toBeInTheDocument();
    expect(screen.getByText("July 2020 - Present")).toBeInTheDocument();
  });

  it("empty and error states", () => {
    content.useEducation.mockReturnValue(result([]));
    const { unmount } = renderPage(<Education />);
    expect(screen.getByText("No education entries yet.")).toBeInTheDocument();
    unmount();
    content.useEducation.mockReturnValue(result(undefined, { error: new Error("down") }));
    renderPage(<Education />);
    expect(screen.getByRole("alert")).toHaveTextContent("down");
  });
});

describe("Experience", () => {
  const exp = (extra = {}) => ({
    _id: "x1", title: "Intern", company: "Acme", location: "Remote", startDate: "2024-06-01T00:00:00.000Z",
    endDate: "2024-08-01T00:00:00.000Z", responsibilities: ["Built UI", "Wrote API"], image: img("e1"), certificate: pdf("c1"), ...extra,
  });

  it("renders short-month period, bullets and certificate links (mobile + desktop)", () => {
    content.useExperience.mockReturnValue(result([exp()]));
    renderPage(<Experience />);
    expect(screen.getByText("Jun 2024 - Aug 2024")).toBeInTheDocument();
    expect(screen.getByText("Built UI")).toBeInTheDocument();
    const links = screen.getAllByRole("link", { name: /View Certificate/i });
    expect(links).toHaveLength(2);
    links.forEach((l) => expect(l.getAttribute("href")).toMatch(/files\/c1$/));
  });

  it("falls back to the summary when there are no responsibilities, and Present for current jobs", () => {
    content.useExperience.mockReturnValue(result([exp({ responsibilities: [], description: "Summary text", current: true, endDate: null, certificate: null })]));
    renderPage(<Experience />);
    expect(screen.getByText("Summary text")).toBeInTheDocument();
    expect(screen.getByText("Jun 2024 - Present")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /View Certificate/i })).not.toBeInTheDocument();
  });
});

describe("Projects", () => {
  it("renders cards, tags and only the links that exist", () => {
    content.useProjects.mockReturnValue(result([
      { _id: "p1", title: "Alpha", shortDescription: "First", technologies: ["React"], githubUrl: "https://github.com/a", liveUrl: "", thumbnail: img("t1") },
      { _id: "p2", title: "Beta", shortDescription: "Second", technologies: [], githubUrl: "", liveUrl: "https://beta.dev", thumbnail: null },
    ]));
    renderPage(<Projects />);
    expect(screen.getByText("Alpha")).toBeInTheDocument();
    expect(screen.getByText("React")).toBeInTheDocument();
    expect(screen.getAllByText("Code")).toHaveLength(1);
    expect(screen.getAllByText("Live")).toHaveLength(1);
    expect(screen.getAllByRole("img")).toHaveLength(1);
  });

  it("empty state", () => {
    content.useProjects.mockReturnValue(result([]));
    renderPage(<Projects />);
    expect(screen.getByText("No projects published yet.")).toBeInTheDocument();
  });
});

describe("Certificates", () => {
  const cert = (extra = {}) => ({
    _id: "c1", title: "React Cert", issuer: "Meta", issueDate: "2025-04-22T00:00:00.000Z", description: "Desc", skills: ["React"],
    file: pdf("f1"), credentialUrl: "https://verify.example/1", ...extra,
  });

  it("formats the date with an ordinal and links the pdf through the file route", () => {
    content.useCertificates.mockReturnValue(result([cert()]));
    renderPage(<Certificates />);
    expect(screen.getByText("22nd April 2025")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /View Certificate/i }).getAttribute("href")).toMatch(/files\/f1$/);
  });

  it("image certificates link to the image; no file falls back to the verification url; neither hides the link", () => {
    content.useCertificates.mockReturnValue(result([cert({ file: img("i9", "https://cdn/x.jpg") })]));
    const a = renderPage(<Certificates />);
    expect(screen.getByRole("link", { name: /View Certificate/i })).toHaveAttribute("href", "https://cdn/x.jpg");
    a.unmount();
    content.useCertificates.mockReturnValue(result([cert({ file: null })]));
    const b = renderPage(<Certificates />);
    expect(screen.getByRole("link", { name: /View Certificate/i })).toHaveAttribute("href", "https://verify.example/1");
    b.unmount();
    content.useCertificates.mockReturnValue(result([cert({ file: null, credentialUrl: "" })]));
    renderPage(<Certificates />);
    expect(screen.queryByRole("link", { name: /View Certificate/i })).not.toBeInTheDocument();
  });
});

describe("Skills", () => {
  it("renders groups with icons, custom icons and falls back for unknown icon keys", () => {
    content.useSkills.mockReturnValue(result([
      { _id: "g1", name: "Frontend", iconKey: "layout", items: [
        { _id: "s1", name: "React", iconKey: "react" },
        { _id: "s2", name: "Mystery", iconKey: "does-not-exist" },
        { _id: "s3", name: "Custom", iconKey: "", customIcon: img("ci") },
      ] },
      { _id: "g2", name: "Backend", iconKey: "nope", items: [{ _id: "s4", name: "Node", iconKey: "nodejs" }] },
    ]));
    renderPage(<Skills />);
    expect(screen.getByText("Frontend")).toBeInTheDocument();
    ["React", "Mystery", "Custom", "Node"].forEach((n) => expect(screen.getByText(n)).toBeInTheDocument());
    expect(document.querySelector("img").getAttribute("src")).toContain("w_64");
  });

  it("empty state", () => {
    content.useSkills.mockReturnValue(result([]));
    renderPage(<Skills />);
    expect(screen.getByText("No skills added yet.")).toBeInTheDocument();
  });
});

describe("Home: GitHub username comes from the GitHub social link (no env var)", () => {
  const base = { name: "N", heroHeadline: "H", shortIntro: "I", resume: null };
  const run = (github) => {
    swrKeys.length = 0;
    content.useContactInfo.mockReturnValue({ profile: base, info: { github }, hours: {}, isLoading: false, error: undefined, retry: vi.fn() });
    renderPage(<Home />);
    return swrKeys.filter((k) => k !== undefined);
  };

  it("uses the username from the saved link", () => {
    expect(run("https://github.com/octocat")).toContain("https://api.github.com/users/octocat");
    expect(run("https://www.github.com/octocat/")).toContain("https://api.github.com/users/octocat");
    expect(run("https://github.com/octo-cat/some-repo")).toContain("https://api.github.com/users/octo-cat");
  });

  it("makes no GitHub request when the link is missing or not a GitHub profile", () => {
    expect(run("")).toEqual([null]);
    expect(run("https://example.com/octocat")).toEqual([null]);
    expect(run("not a url")).toEqual([null]);
  });
});

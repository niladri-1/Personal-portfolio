import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { CATEGORY_ICON_OPTIONS, SKILL_ICON_OPTIONS } from "@/components/SkillIcon";
import { ACHIEVEMENT_OPTIONS } from "@/components/icons";
import DateInput from "../components/DateInput";
import FormFields, { placeholderFor } from "../components/FormFields";
import SearchableSelect from "../components/SearchableSelect";
import { ToastProvider } from "../components/Toast";
import { RESOURCES, SINGLETONS } from "../config/resources";
import { emptyItem, validate } from "../lib/form";

vi.mock("@/admin/lib/adminApi", () => ({ useOpenMedia: () => vi.fn(), useAdminData: vi.fn(), useAdminApi: vi.fn() }));

const OPTIONS = [
  { value: "a", label: "Alpha", icon: <svg data-testid="icon-a" /> },
  { value: "b", label: "Bravo", icon: <svg data-testid="icon-b" /> },
  { value: "c", label: "Charlie", keywords: "third letter" },
];

const Select = (props) => {
  const [value, setValue] = useState(props.initial ?? "");
  return (
    <>
      <label htmlFor="sel">Pick</label>
      <SearchableSelect options={OPTIONS} {...props} id="sel" value={value} onChange={(v) => { setValue(v); props.onChange?.(v); }} />
    </>
  );
};

describe("SearchableSelect", () => {
  it("shows the placeholder, opens on click, lists every option with its icon and name", async () => {
    const user = userEvent.setup();
    render(<Select placeholder="Choose one" />);
    const box = screen.getByRole("combobox", { name: "Pick" });
    expect(box).toHaveTextContent("Choose one");
    expect(box).toHaveAttribute("aria-expanded", "false");
    await user.click(box);
    expect(box).toHaveAttribute("aria-expanded", "true");
    const options = screen.getAllByRole("option");
    expect(options.map((o) => o.textContent)).toEqual(["Alpha", "Bravo", "Charlie"]);
    expect(within(options[0]).getByTestId("icon-a")).toBeInTheDocument();
    expect(within(options[1]).getByTestId("icon-b")).toBeInTheDocument();
  });

  it("selecting shows icon and name in the closed control and reports the value", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Select onChange={onChange} />);
    await user.click(screen.getByRole("combobox"));
    await user.click(screen.getByRole("option", { name: "Bravo" }));
    expect(onChange).toHaveBeenCalledWith("b");
    const box = screen.getByRole("combobox");
    expect(box).toHaveTextContent("Bravo");
    expect(within(box).getByTestId("icon-b")).toBeInTheDocument();
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("search filters by label, value and keywords, and shows 'No matches found'", async () => {
    const user = userEvent.setup();
    render(<Select searchable searchPlaceholder="Find..." />);
    await user.click(screen.getByRole("combobox"));
    const search = screen.getByPlaceholderText("Find...");
    await user.type(search, "brav");
    expect(screen.getAllByRole("option")).toHaveLength(1);
    await user.clear(search);
    await user.type(search, "third");
    expect(screen.getByRole("option", { name: "Charlie" })).toBeInTheDocument();
    await user.clear(search);
    await user.type(search, "zzz");
    expect(screen.queryAllByRole("option")).toHaveLength(0);
    expect(screen.getByText("No matches found")).toBeInTheDocument();
  });

  it("works from the keyboard: arrows, Enter, Escape", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Select searchable onChange={onChange} />);
    screen.getByRole("combobox").focus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    expect(onChange).toHaveBeenCalledWith("c");
    await user.click(screen.getByRole("combobox"));
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(screen.getByRole("combobox")).toHaveFocus();
  });

  it("closes when clicking outside", async () => {
    const user = userEvent.setup();
    render(<><Select /><button>outside</button></>);
    await user.click(screen.getByRole("combobox"));
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    await user.click(screen.getByText("outside"));
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("optional selects offer a None entry that clears the value", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Select initial="a" allowEmpty emptyLabel="Not set" onChange={onChange} />);
    await user.click(screen.getByRole("combobox"));
    await user.click(screen.getByRole("option", { name: "Not set" }));
    expect(onChange).toHaveBeenCalledWith("");
  });

  it("marks the selected option and is label-clickable", async () => {
    const user = userEvent.setup();
    render(<Select initial="b" />);
    await user.click(screen.getByText("Pick"));
    expect(screen.getByRole("option", { name: "Bravo" })).toHaveAttribute("aria-selected", "true");
  });
});

describe("icon dropdowns show icon and name together", () => {
  const renderField = (field, item = {}) =>
    render(<ToastProvider><FormFields fields={[field]} values={{ [field.name]: item[field.name] ?? "" }} onChange={() => {}} /></ToastProvider>);

  it.each([
    ["achievement icons", ACHIEVEMENT_OPTIONS, ["Code", "Briefcase", "Graduation cap", "Award", "Globe", "People", "Star"]],
    ["skill category icons", CATEGORY_ICON_OPTIONS, ["Code", "Layout", "Server", "Database", "Git branch"]],
    ["skill icons", SKILL_ICON_OPTIONS, ["JavaScript", "React", "Node.js", "MongoDB", "VS Code", "Next.js"]],
  ])("%s", async (_, options, expectedLabels) => {
    const user = userEvent.setup();
    renderField({ name: "icon", label: "Icon", type: "select", options });
    await user.click(screen.getByRole("combobox", { name: "Icon" }));
    const rows = screen.getAllByRole("option").filter((r) => r.textContent !== "None");
    expect(rows).toHaveLength(options.length);
    expectedLabels.forEach((label) => expect(screen.getByRole("option", { name: label })).toBeInTheDocument());
    rows.forEach((row) => expect(row.querySelector("svg, img")).not.toBeNull());
  });
});

describe("DateInput (dd/mm/yyyy)", () => {
  const Harness = ({ initial = "", spy }) => {
    const [value, setValue] = useState(initial);
    return <DateInput id="d" value={value} onChange={(v) => { setValue(v); spy?.(v); }} />;
  };

  it("shows saved ISO dates as dd/mm/yyyy", () => {
    render(<Harness initial="2025-04-22" />);
    expect(screen.getByRole("textbox")).toHaveValue("22/04/2025");
  });

  it("empty input has the dd/mm/yyyy placeholder", () => {
    render(<Harness />);
    expect(screen.getByPlaceholderText("dd/mm/yyyy")).toBeInTheDocument();
  });

  it("typing only digits inserts the slashes and reports an ISO date when complete", async () => {
    const user = userEvent.setup();
    const spy = vi.fn();
    render(<Harness spy={spy} />);
    await user.type(screen.getByRole("textbox"), "22042025");
    expect(screen.getByRole("textbox")).toHaveValue("22/04/2025");
    expect(spy).toHaveBeenLastCalledWith("2025-04-22");
  });

  it("single digit day/month typed with slashes are accepted and padded on blur", async () => {
    const user = userEvent.setup();
    const spy = vi.fn();
    render(<Harness spy={spy} />);
    await user.type(screen.getByRole("textbox"), "5/4/2025");
    expect(spy).toHaveBeenLastCalledWith("2025-04-05");
    await user.tab();
    expect(screen.getByRole("textbox")).toHaveValue("05/04/2025");
  });

  it.each([
    ["31/02/2025", "impossible day"],
    ["29/02/2023", "not a leap year"],
    ["00/01/2025", "day zero"],
    ["10/13/2025", "month 13"],
    ["10/10/1800", "year too old"],
  ])("%s (%s) is never reported as a valid ISO date", async (text) => {
    const user = userEvent.setup();
    const spy = vi.fn();
    render(<Harness spy={spy} />);
    await user.type(screen.getByRole("textbox"), text);
    expect(spy.mock.calls.at(-1)[0]).not.toMatch(/^\d{4}-\d{2}-\d{2}$/);
    await user.tab();
    expect(screen.getByRole("textbox")).toHaveAttribute("aria-invalid", "true");
  });

  it("accepts 29 February on a leap year", async () => {
    const user = userEvent.setup();
    const spy = vi.fn();
    render(<Harness spy={spy} />);
    await user.type(screen.getByRole("textbox"), "29022024");
    expect(spy).toHaveBeenLastCalledWith("2024-02-29");
  });

  it("clearing the box reports an empty value; letters and extra digits are ignored", async () => {
    const user = userEvent.setup();
    const spy = vi.fn();
    render(<Harness initial="2025-04-22" spy={spy} />);
    await user.clear(screen.getByRole("textbox"));
    expect(spy).toHaveBeenLastCalledWith("");
    await user.type(screen.getByRole("textbox"), "ab12cd/0x4/2025999");
    expect(screen.getByRole("textbox")).toHaveValue("12/04/2025");
  });

  it("the calendar button's native picker fills the box in dd/mm/yyyy", () => {
    const spy = vi.fn();
    const { container } = render(<Harness spy={spy} />);
    fireEvent.change(container.querySelector('input[type="date"]'), { target: { value: "2024-12-31" } });
    expect(screen.getByRole("textbox")).toHaveValue("31/12/2024");
    expect(spy).toHaveBeenLastCalledWith("2024-12-31");
    expect(screen.getByRole("button", { name: "Open calendar" })).toBeInTheDocument();
  });

  it("form validation rejects half-typed dates and accepts real ones", () => {
    const fields = [{ name: "d", label: "Date", type: "date", required: true }];
    expect(validate(fields, { d: "22/04/" }).d).toMatch(/dd\/mm\/yyyy/);
    expect(validate(fields, { d: "2025-02-30" }).d).toMatch(/dd\/mm\/yyyy/);
    expect(validate(fields, { d: "2025-04-22" })).toEqual({});
    expect(validate([{ name: "d", label: "Date", type: "date" }], { d: "" })).toEqual({});
  });
});

describe("every input has a placeholder so the user knows what to type", () => {
  const configs = [
    ...Object.entries(RESOURCES).map(([k, c]) => [`resource ${k}`, c.fields]),
    ...Object.entries(SINGLETONS).map(([k, c]) => [`page ${k}`, c.fields]),
  ];

  it.each(configs)("%s", (_, fields) => {
    const values = emptyItem(fields);
    // objectList items start with one empty row so their inputs are checked too
    const seeded = fields.reduce((acc, f) => (f.type === "objectList" ? { ...acc, [f.name]: [emptyItem(f.fields)] } : acc), values);
    const { container } = render(<ToastProvider><FormFields fields={fields} values={seeded} onChange={() => {}} /></ToastProvider>);
    const typed = [...container.querySelectorAll('input[type="text"], input:not([type]), input[type="email"], input[type="url"], input[type="number"], textarea')]
      .filter((el) => el.getAttribute("type") !== "date" && !el.hasAttribute("aria-hidden"));
    expect(typed.length).toBeGreaterThan(0);
    typed.forEach((el) => expect(el.getAttribute("placeholder"), el.id || el.className).toBeTruthy());
  });

  it("placeholders are examples, never just the label", () => {
    expect(placeholderFor({ type: "email", label: "Email" })).toBe("you@example.com");
    expect(placeholderFor({ type: "url", label: "GitHub" })).toBe("https://example.com");
    expect(placeholderFor({ type: "date", label: "Start" })).toBe("dd/mm/yyyy");
    expect(placeholderFor({ type: "text", label: "Company", placeholder: "e.g. Acme" })).toBe("e.g. Acme");
  });

  it("the specific hints the owner needs are present", () => {
    const all = Object.values(SINGLETONS).flatMap((c) => c.fields);
    const byName = Object.fromEntries(all.filter((f) => f.name).map((f) => [f.name, f]));
    expect(byName["social.github"].placeholder).toMatch(/github\.com\/your-username/);
    expect(byName["social.facebook"].placeholder).toMatch(/facebook\.com/);
    expect(byName["social.instagram"].placeholder).toMatch(/instagram\.com/);
    expect(byName.timezone.type).toBe("timezone");
  });
});

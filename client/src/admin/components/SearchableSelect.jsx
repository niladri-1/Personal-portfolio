import { Check, ChevronDown, Search } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { inputCls } from "./ui";

const norm = (text) => String(text ?? "").toLowerCase();

const SearchableSelect = ({
  id,
  value,
  onChange,
  options,
  placeholder = "Select an option",
  searchable = false,
  searchPlaceholder = "Search...",
  allowEmpty = false,
  emptyLabel = "None",
  disabled = false,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const rootRef = useRef(null);
  const listRef = useRef(null);
  const searchRef = useRef(null);
  const buttonRef = useRef(null);
  const listId = useId();

  const selected = options.find((o) => o.value === value);

  const items = useMemo(() => {
    const q = norm(query.trim());
    const matches = q
      ? options.filter((o) => norm(`${o.label} ${o.value} ${o.keywords || ""}`).includes(q))
      : options;
    return allowEmpty && !q ? [{ value: "", label: emptyLabel, isEmpty: true }, ...matches] : matches;
  }, [options, query, allowEmpty, emptyLabel]);

  const close = (refocus = true) => {
    setOpen(false);
    setQuery("");
    if (refocus) buttonRef.current?.focus();
  };

  const openList = () => {
    if (disabled) return;
    const index = items.findIndex((o) => o.value === value);
    setActive(index >= 0 ? index : 0);
    setOpen(true);
  };

  const choose = (item) => {
    onChange(item.value);
    close();
  };

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) close(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  useEffect(() => {
    if (open && searchable) searchRef.current?.focus();
  }, [open, searchable]);

  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView?.({ block: "nearest" });
  }, [active, open]);

  useEffect(() => setActive(0), [query]);

  const onKeyDown = (e) => {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        openList();
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, items.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Home") {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActive(items.length - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (items[active]) choose(items[active]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      close();
    } else if (e.key === "Tab") {
      close(false);
    }
  };

  return (
    <div ref={rootRef} className="relative" onKeyDown={onKeyDown}>
      <button
        ref={buttonRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        disabled={disabled}
        onClick={() => (open ? close() : openList())}
        className={`${inputCls} flex items-center justify-between gap-2 text-left`}
      >
        <span className="flex items-center gap-2 min-w-0">
          {selected?.icon}
          <span className={`truncate ${selected ? "" : "text-gray-500"}`}>
            {selected ? selected.label : placeholder}
          </span>
        </span>
        <ChevronDown className={`w-4 h-4 text-gray-400 flex-shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute z-50 mt-1 w-full bg-gray-900 border border-white/10 rounded-lg shadow-2xl overflow-hidden">
          {searchable && (
            <div className="relative border-b border-white/10 p-2">
              <Search className="w-4 h-4 text-gray-500 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className={`${inputCls} pl-9`}
              />
            </div>
          )}
          <ul id={listId} ref={listRef} role="listbox" className="max-h-64 overflow-y-auto py-1">
            {items.length === 0 && <li className="px-3 py-3 text-sm text-gray-500">No matches found</li>}
            {items.map((item, index) => {
              const isSelected = item.value === value;
              return (
                <li
                  key={item.value || "__empty"}
                  role="option"
                  aria-selected={isSelected}
                  data-active={index === active}
                  onMouseEnter={() => setActive(index)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(item)}
                  className={`flex items-center gap-2 px-3 py-2 text-sm cursor-pointer ${
                    index === active ? "bg-white/10" : ""
                  } ${item.isEmpty ? "text-gray-400" : "text-gray-200"}`}
                >
                  {item.icon}
                  <span className="flex-1 truncate">{item.label}</span>
                  {isSelected && <Check className="w-4 h-4 text-white flex-shrink-0" />}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
};

export default SearchableSelect;

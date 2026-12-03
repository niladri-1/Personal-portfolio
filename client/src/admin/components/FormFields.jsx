import { emptyItem, getIn, setIn } from "@/admin/lib/form";
import { timezoneOptions } from "@/utils/format";
import DateInput from "./DateInput";
import SearchableSelect from "./SearchableSelect";
import { Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import MediaField from "./MediaField";
import { Button, Field, inputCls } from "./ui";

const TagInput = ({ id, value, onChange, placeholder }) => {
  const [draft, setDraft] = useState("");

  const commit = () => {
    const parts = draft.split(",").map((s) => s.trim()).filter(Boolean);
    if (parts.length) onChange([...value, ...parts.filter((p) => !value.includes(p))]);
    setDraft("");
  };

  return (
    <div className="bg-gray-800/50 border border-white/10 rounded-lg p-2 focus-within:border-white/30">
      <div className="flex flex-wrap gap-2">
        {value.map((tag) => (
          <span key={tag} className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-white/10 rounded-full">
            {tag}
            <button
              type="button"
              onClick={() => onChange(value.filter((t) => t !== tag))}
              aria-label={`Remove ${tag}`}
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              commit();
            } else if (e.key === "Backspace" && !draft && value.length) {
              onChange(value.slice(0, -1));
            }
          }}
          onBlur={commit}
          placeholder={value.length ? "" : placeholder || "Type and press Enter"}
          className="flex-1 min-w-[120px] bg-transparent text-sm text-white placeholder-gray-500 focus:outline-none px-1 py-1"
        />
      </div>
    </div>
  );
};

const ListInput = ({ value, onChange, multiline, placeholder }) => (
  <div className="space-y-2">
    {value.map((item, i) => (
      <div key={i} className="flex gap-2">
        {multiline ? (
          <textarea
            rows={3}
            value={item}
            onChange={(e) => onChange(value.map((v, idx) => (idx === i ? e.target.value : v)))}
            className={inputCls}
            placeholder={placeholder}
          />
        ) : (
          <input
            value={item}
            onChange={(e) => onChange(value.map((v, idx) => (idx === i ? e.target.value : v)))}
            className={inputCls}
            placeholder={placeholder}
          />
        )}
        <Button size="sm" variant="ghost" onClick={() => onChange(value.filter((_, idx) => idx !== i))} aria-label="Remove item">
          <Trash2 className="w-4 h-4" />
        </Button>
      </div>
    ))}
    <Button size="sm" onClick={() => onChange([...value, ""])}>
      <Plus className="w-4 h-4" /> Add
    </Button>
  </div>
);

const emptyFor = (type) => {
  switch (type) {
    case "tags":
    case "list":
    case "mediaMulti":
    case "objectList":
    case "checkboxGroup":
      return [];
    case "media":
      return null;
    case "checkbox":
      return false;
    default:
      return "";
  }
};

export const placeholderFor = (f) => {
  if (f.placeholder) return f.placeholder;
  const label = String(f.label || "").toLowerCase();
  switch (f.type) {
    case "url":
      return "https://example.com";
    case "email":
      return "you@example.com";
    case "number":
      return "0";
    case "date":
      return "dd/mm/yyyy";
    case "textarea":
      return `Write ${label} here`;
    case "tags":
      return "Type and press Enter to add";
    case "list":
      return `Type ${label}`;
    case "select":
    case "timezone":
      return `Select ${label}`;
    default:
      return `Enter ${label}`;
  }
};

const FULL_WIDTH = ["textarea", "tags", "list", "media", "mediaMulti", "objectList", "section", "checkboxGroup"];

const FormFields = ({ fields, values, onChange, errors = {}, prefix = "" }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    {fields.map((f, index) => {
      if (f.type === "section") {
        return (
          <h4
            key={`section-${index}`}
            className="md:col-span-2 text-base font-semibold gradient-text pt-3 border-t border-white/10 first:border-0 first:pt-0"
          >
            {f.label}
          </h4>
        );
      }

      const errorKey = `${prefix}${f.name}`;
      const value = getIn(values, f.name) ?? emptyFor(f.type);
      const set = (v) => onChange(f.name, v);
      const span = f.full || FULL_WIDTH.includes(f.type) ? "md:col-span-2" : "";
      const placeholder = placeholderFor(f);
      const common = { id: errorKey, placeholder, className: inputCls };
      let control;

      switch (f.type) {
        case "textarea":
          control = <textarea {...common} rows={f.rows || 4} value={value} onChange={(e) => set(e.target.value)} />;
          break;
        case "select":
          control = f.options.some((o) => o.icon) ? (
            <SearchableSelect
              id={errorKey}
              value={value}
              onChange={set}
              options={f.options}
              placeholder={placeholder}
              searchable={f.options.length > 8}
              searchPlaceholder="Search icons..."
              allowEmpty={!f.required}
              emptyLabel="None"
            />
          ) : (
            <select {...common} value={value} onChange={(e) => set(e.target.value)}>
              {!f.required && !f.options.some((o) => (o.value ?? o) === "") && <option value="">{placeholder}</option>}
              {f.options.map((o) => {
                const val = o.value ?? o;
                return (
                  <option key={val} value={val}>
                    {o.label ?? o}
                  </option>
                );
              })}
            </select>
          );
          break;
        case "date":
          control = <DateInput id={errorKey} value={value} onChange={set} placeholder={placeholder} invalid={!!errors[errorKey]} />;
          break;
        case "checkbox":
          control = (
            <label className="inline-flex items-center gap-2 text-sm text-gray-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={!!value}
                onChange={(e) => set(e.target.checked)}
                className="w-4 h-4 rounded accent-white"
              />
              {f.checkboxLabel || "Enabled"}
            </label>
          );
          break;
        case "timezone":
          control = (
            <SearchableSelect
              id={errorKey}
              value={value}
              onChange={set}
              options={timezoneOptions(value)}
              placeholder="Select your timezone"
              searchable
              searchPlaceholder="Search city, country or offset..."
              allowEmpty
              emptyLabel="Not set"
            />
          );
          break;
        case "checkboxGroup":
          control = (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {f.options.map((o) => (
                <label
                  key={o.value}
                  className="flex items-center gap-2 text-sm text-gray-300 bg-gray-800/50 border border-white/10 rounded-lg px-3 py-2 cursor-pointer select-none"
                >
                  <input
                    type="checkbox"
                    className="w-4 h-4 rounded accent-white"
                    checked={value.includes(o.value)}
                    onChange={(e) =>
                      set(e.target.checked ? [...value, o.value] : value.filter((v) => v !== o.value))
                    }
                  />
                  {o.label}
                </label>
              ))}
            </div>
          );
          break;
        case "tags":
          control = <TagInput id={errorKey} value={value} onChange={set} placeholder={placeholder} />;
          break;
        case "list":
          control = <ListInput value={value} onChange={set} multiline={f.multiline} placeholder={placeholder} />;
          break;
        case "media":
        case "mediaMulti":
          control = (
            <MediaField
              value={value}
              onChange={set}
              kind={f.mediaKind || "image"}
              purpose={f.purpose}
              multiple={f.type === "mediaMulti"}
            />
          );
          break;
        case "objectList":
          control = (
            <div className="space-y-3">
              {value.map((item, i) => (
                <div key={i} className="bg-black/30 border border-white/10 rounded-lg p-3">
                  <FormFields
                    fields={f.fields}
                    values={item}
                    errors={errors}
                    prefix={`${errorKey}.${i}.`}
                    onChange={(n, v) => set(value.map((it, idx) => (idx === i ? setIn(it, n, v) : it)))}
                  />
                  <div className="mt-3 text-right">
                    <Button size="sm" variant="danger" onClick={() => set(value.filter((_, idx) => idx !== i))}>
                      <Trash2 className="w-4 h-4" /> Remove
                    </Button>
                  </div>
                </div>
              ))}
              <Button size="sm" onClick={() => set([...value, emptyItem(f.fields)])}>
                <Plus className="w-4 h-4" /> {f.addLabel || "Add item"}
              </Button>
            </div>
          );
          break;
        default: {
          const typeMap = { url: "url", email: "email", number: "number" };
          control = (
            <input
              {...common}
              type={typeMap[f.type] || "text"}
              min={f.min}
              max={f.max}
              value={value}
              onChange={(e) => set(e.target.value)}
            />
          );
        }
      }

      return (
        <Field key={errorKey} label={f.label} required={f.required} help={f.help} error={errors[errorKey]} htmlFor={errorKey} className={span}>
          {control}
        </Field>
      );
    })}
  </div>
);

export default FormFields;

import { dmyToIso, isIsoDate, isoToDMY } from "@/utils/format";
import { Calendar } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { inputCls } from "./ui";

const formatTyping = (raw) => {
  const typed = raw.split("/").map((part) => part.replace(/\D/g, ""));
  const out = [];
  let carry = "";
  for (let i = 0; i < 3; i += 1) {
    const max = i === 2 ? 4 : 2;
    let part = carry + (typed[i] ?? "");
    carry = "";
    if (part.length > max) {
      carry = part.slice(max);
      part = part.slice(0, max);
    }
    out.push(part);
  }
  return out.filter((part, i) => part !== "" || i < typed.length).join("/");
};

const DateInput = ({ id, value, onChange, placeholder = "dd/mm/yyyy", invalid = false }) => {
  const [text, setText] = useState(() => (isIsoDate(value) ? isoToDMY(value) : value || ""));
  const [touched, setTouched] = useState(false);
  const pickerRef = useRef(null);

  useEffect(() => {
    if (isIsoDate(value)) {
      setText((current) => (dmyToIso(current) === value ? current : isoToDMY(value)));
    } else if (!value) {
      setText((current) => (dmyToIso(current) ? "" : current));
    }
  }, [value]);

  const handleChange = (e) => {
    const next = formatTyping(e.target.value);
    setText(next);
    onChange(dmyToIso(next) ?? next);
  };

  const handleBlur = () => {
    setTouched(true);
    const iso = dmyToIso(text);
    if (iso) setText(isoToDMY(iso));
  };

  const openPicker = () => {
    const el = pickerRef.current;
    if (!el) return;
    if (typeof el.showPicker === "function") {
      try {
        el.showPicker();
        return;
      } catch {
        /* fall through */
      }
    }
    el.focus();
    el.click();
  };

  const showInvalid = invalid || (touched && text !== "" && !dmyToIso(text));

  return (
    <div className="relative">
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        maxLength={10}
        placeholder={placeholder}
        value={text}
        onChange={handleChange}
        onBlur={handleBlur}
        aria-invalid={showInvalid || undefined}
        className={`${inputCls} pr-10 ${showInvalid ? "border-red-500/70" : ""}`}
      />
      <button
        type="button"
        onClick={openPicker}
        aria-label="Open calendar"
        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-white"
      >
        <Calendar className="w-4 h-4" />
      </button>
      <input
        ref={pickerRef}
        type="date"
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
        value={isIsoDate(value) ? value : ""}
        onChange={(e) => {
          if (isIsoDate(e.target.value)) {
            setText(isoToDMY(e.target.value));
            onChange(e.target.value);
          }
        }}
      />
    </div>
  );
};

export default DateInput;

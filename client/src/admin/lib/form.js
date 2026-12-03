import { isIsoDate } from "@/utils/format";

export const getIn = (obj, path) =>
  path.split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj);

export const setIn = (obj, path, value) => {
  const keys = path.split(".");
  const root = { ...obj };
  let cur = root;
  keys.forEach((key, i) => {
    if (i === keys.length - 1) {
      cur[key] = value;
    } else {
      cur[key] = { ...(cur[key] || {}) };
      cur = cur[key];
    }
  });
  return root;
};

const dataFields = (fields) => fields.filter((f) => f.type !== "section");

const normalize = (field, value) => {
  switch (field.type) {
    case "number":
      return value ?? "";
    case "date":
      return value ? String(value).slice(0, 10) : "";
    case "checkbox":
      return value ?? field.default ?? false;
    case "tags":
    case "list":
    case "checkboxGroup":
      return Array.isArray(value) ? value : [];
    case "media":
      return value && typeof value === "object" ? value : null;
    case "mediaMulti":
      return Array.isArray(value) ? value.filter(Boolean) : [];
    case "objectList":
      return Array.isArray(value)
        ? value.map((item) => initialValues(field.fields, item))
        : [];
    default:
      return value ?? field.default ?? "";
  }
};

export const initialValues = (fields, item) => {
  let values = {};
  dataFields(fields).forEach((field) => {
    const raw = item ? getIn(item, field.name) : undefined;
    values = setIn(values, field.name, normalize(field, raw));
  });
  return values;
};

export const emptyItem = (fields) => initialValues(fields, null);

export const toPayload = (fields, values) => {
  let out = {};
  dataFields(fields).forEach((field) => {
    const value = getIn(values, field.name);
    let result;
    switch (field.type) {
      case "number":
        result = value === "" || value == null ? undefined : Number(value);
        break;
      case "date":
        result = value || null;
        break;
      case "checkbox":
        result = Boolean(value);
        break;
      case "tags":
      case "list":
        result = (value || []).map((v) => String(v).trim()).filter(Boolean);
        break;
      case "checkboxGroup":
        result = Array.isArray(value) ? value : [];
        break;
      case "media":
        result = value?._id ?? null;
        break;
      case "mediaMulti":
        result = (value || []).map((m) => m._id);
        break;
      case "objectList":
        result = (value || []).map((item) => toPayload(field.fields, item));
        break;
      default:
        result = typeof value === "string" ? value.trim() : value;
    }
    if (result !== undefined) out = setIn(out, field.name, result);
  });
  return out;
};

const isEmpty = (field, value) => {
  switch (field.type) {
    case "tags":
    case "list":
    case "mediaMulti":
    case "objectList":
    case "checkboxGroup":
      return !value || value.length === 0;
    case "media":
      return !value;
    case "checkbox":
      return false;
    default:
      return value === "" || value === null || value === undefined;
  }
};

const isHttpUrl = (v) => {
  try {
    const u = new URL(v);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
};

export const validate = (fields, values, prefix = "") => {
  const errors = {};
  dataFields(fields).forEach((field) => {
    const key = `${prefix}${field.name}`;
    const value = getIn(values, field.name);

    if (field.required && isEmpty(field, value)) {
      errors[key] = `${field.label} is required`;
      return;
    }
    if (isEmpty(field, value)) return;

    if (field.type === "date" && !isIsoDate(value)) {
      errors[key] = "Enter a valid date as dd/mm/yyyy";
    } else if (field.type === "url" && !isHttpUrl(value)) {
      errors[key] = "Enter a valid http(s) URL";
    } else if (field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      errors[key] = "Enter a valid email address";
    } else if (field.type === "number") {
      const n = Number(value);
      if (Number.isNaN(n)) errors[key] = "Must be a number";
      else if (field.min !== undefined && n < field.min) errors[key] = `Minimum is ${field.min}`;
      else if (field.max !== undefined && n > field.max) errors[key] = `Maximum is ${field.max}`;
    } else if (field.maxLength && typeof value === "string" && value.length > field.maxLength) {
      errors[key] = `Maximum ${field.maxLength} characters`;
    } else if (field.type === "objectList") {
      value.forEach((item, i) => {
        Object.assign(errors, validate(field.fields, item, `${key}.${i}.`));
      });
    }
  });
  return errors;
};

export const mapServerErrors = (err) => {
  const errors = {};
  (err?.errors || []).forEach(({ field, message }) => {
    if (field && !errors[field]) errors[field] = message;
  });
  return errors;
};

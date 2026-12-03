import { API_BASE } from "@/services/api";

const MONTH_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const MONTH_LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const toDate = (value) => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

const ordinal = (n) => {
  const suffixes = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${suffixes[(v - 20) % 10] || suffixes[v] || suffixes[0]}`;
};

export const formatCertDate = (value) => {
  const d = toDate(value);
  if (!d) return "";
  return `${ordinal(d.getUTCDate())} ${MONTH_LONG[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};

const monthYear = (d, long) =>
  `${(long ? MONTH_LONG : MONTH_SHORT)[d.getUTCMonth()]} ${d.getUTCFullYear()}`;

export const formatPeriod = (start, end, { current = false, long = false } = {}) => {
  const s = toDate(start);
  const e = toDate(end);
  if (!s) return "";
  const from = monthYear(s, long);
  if (current) return `${from} - Present`;
  return e ? `${from} - ${monthYear(e, long)}` : from;
};

const pad2 = (n) => String(n).padStart(2, "0");

export const isIsoDate = (value) => {
  if (typeof value !== "string") return false;
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d;
};

export const isoToDMY = (value) => {
  if (!value) return "";
  const iso = String(value).slice(0, 10);
  if (!isIsoDate(iso)) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
};

export const dmyToIso = (text) => {
  const m = String(text || "").trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (y < 1900 || y > 2100) return null;
  const iso = `${y}-${pad2(mo)}-${pad2(d)}`;
  return isIsoDate(iso) ? iso : null;
};

export const formatDMY = (value) => {
  const d = toDate(value);
  return d ? `${pad2(d.getUTCDate())}/${pad2(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}` : "";
};

export const formatDateTime = (value) => {
  const d = toDate(value);
  if (!d) return "";
  const date = `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
  const hours = d.getHours() % 12 || 12;
  const time = `${pad2(hours)}:${pad2(d.getMinutes())} ${d.getHours() < 12 ? "am" : "pm"}`;
  return `${date}, ${time}`;
};

export const optimizeImage = (url, width) => {
  if (!url) return "";
  if (!url.includes("/image/upload/") || /\.pdf($|\?)/i.test(url)) return url;
  const transform = `f_auto,q_auto${width ? `,w_${width}` : ""}`;
  return url.replace("/image/upload/", `/image/upload/${transform}/`);
};

export const formatBytes = (bytes = 0) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export const fileUrl = (media) => {
  if (!media) return "";
  return media.kind === "document" ? `${API_BASE}/files/${media._id}` : media.secureUrl;
};

const FALLBACK_ZONES = [
  "Africa/Cairo", "Africa/Johannesburg", "Africa/Lagos", "Africa/Nairobi",
  "America/Anchorage", "America/Argentina/Buenos_Aires", "America/Bogota",
  "America/Chicago", "America/Denver", "America/Halifax", "America/Los_Angeles",
  "America/Mexico_City", "America/New_York", "America/Sao_Paulo", "America/Toronto",
  "Asia/Bangkok", "Asia/Dhaka", "Asia/Dubai", "Asia/Hong_Kong", "Asia/Jakarta",
  "Asia/Karachi", "Asia/Kathmandu", "Asia/Kolkata", "Asia/Manila", "Asia/Seoul",
  "Asia/Shanghai", "Asia/Singapore", "Asia/Tokyo", "Atlantic/Reykjavik",
  "Australia/Perth", "Australia/Sydney", "Europe/Amsterdam", "Europe/Berlin",
  "Europe/Istanbul", "Europe/London", "Europe/Moscow", "Europe/Paris",
  "Pacific/Auckland", "Pacific/Honolulu", "UTC",
];

const ABBREVIATIONS = { "Asia/Kolkata": "IST", "Asia/Calcutta": "IST" };

export const utcOffset = (timeZone, date = new Date()) => {
  try {
    const part = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "shortOffset" })
      .formatToParts(date)
      .find((p) => p.type === "timeZoneName");
    if (!part) return null;
    const match = part.value.match(/^GMT([+-]\d{1,2}(?::\d{2})?)?$/);
    return match ? match[1] || "+0" : null;
  } catch {
    return null;
  }
};

export const formatTimezone = (timeZone) => {
  if (!timeZone) return "";
  if (timeZone === "UTC") return "UTC";
  const offset = utcOffset(timeZone);
  if (offset === null) return timeZone;

  let abbreviation = ABBREVIATIONS[timeZone];
  if (!abbreviation) {
    try {
      const name = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "short" })
        .formatToParts(new Date())
        .find((p) => p.type === "timeZoneName")?.value;
      if (name && !/^(GMT|UTC)/.test(name)) abbreviation = name;
    } catch {
      /* use city name */
    }
  }
  if (!abbreviation) abbreviation = timeZone.split("/").pop().replace(/_/g, " ");
  return `${abbreviation} (UTC${offset})`;
};

let zoneCache = null;

const LEGACY_ZONES = {
  "Asia/Calcutta": "Asia/Kolkata",
  "Asia/Katmandu": "Asia/Kathmandu",
  "Asia/Saigon": "Asia/Ho_Chi_Minh",
  "Asia/Rangoon": "Asia/Yangon",
  "Europe/Kiev": "Europe/Kyiv",
  "Atlantic/Faeroe": "Atlantic/Faroe",
  "Pacific/Enderbury": "Pacific/Kanton",
  "America/Buenos_Aires": "America/Argentina/Buenos_Aires",
  "America/Catamarca": "America/Argentina/Catamarca",
  "America/Cordoba": "America/Argentina/Cordoba",
  "America/Jujuy": "America/Argentina/Jujuy",
  "America/Mendoza": "America/Argentina/Mendoza",
  "America/Indianapolis": "America/Indiana/Indianapolis",
  "America/Louisville": "America/Kentucky/Louisville",
  "America/Godthab": "America/Nuuk",
  "Asia/Dacca": "Asia/Dhaka",
  "Asia/Ulan_Bator": "Asia/Ulaanbaatar",
  "Pacific/Truk": "Pacific/Chuuk",
  "Pacific/Ponape": "Pacific/Pohnpei",
  "Africa/Asmera": "Africa/Asmara",
};

const isKnownZone = (zone) => {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
};

const buildZoneList = () => {
  let zones;
  try {
    zones = Intl.supportedValuesOf("timeZone");
  } catch {
    zones = FALLBACK_ZONES;
  }
  const modern = zones.map((zone) =>
    LEGACY_ZONES[zone] && isKnownZone(LEGACY_ZONES[zone]) ? LEGACY_ZONES[zone] : zone,
  );
  Object.values(LEGACY_ZONES).forEach((zone) => isKnownZone(zone) && modern.push(zone));
  modern.push("UTC");
  return [...new Set(modern)].sort((a, b) => a.localeCompare(b));
};

export const timezoneOptions = (current = "") => {
  if (!zoneCache) {
    zoneCache = buildZoneList().map((zone) => ({
      value: zone,
      label: zone === "UTC" ? "UTC" : `${zone.replace(/_/g, " ")} (UTC${utcOffset(zone) ?? ""})`,
    }));
  }
  if (current && !zoneCache.some((z) => z.value === current)) {
    return [{ value: current, label: current }, ...zoneCache];
  }
  return zoneCache;
};

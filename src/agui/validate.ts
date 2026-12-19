/**
 * The checks a form field does on its own, so a document does not write them as expressions. One function, no DOM: the same answer in every host
 * and in tests. An empty value is valid unless the field is required (an optional field the person left alone is fine).
 */
export interface FieldRules {
  /** The Input's type: email, url, tel and number are checked; text, password and search are not. */
  type?: string;
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  /** Smallest and largest number, for type number. */
  min?: number;
  max?: number;
  /** A regular expression the whole value must match, like the HTML pattern attribute. */
  pattern?: string;
  /** What to show instead of the built-in text. */
  message?: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TEL = /^\+?[0-9 ()\-]{7,20}$/;
/** A pattern longer than this is ignored: a document cannot hand the browser a huge expression to run on every key. */
export const MAX_PATTERN = 200;

const isHttpUrl = (v: string) => {
  try {
    const u = new URL(v);
    return (u.protocol === "https:" || u.protocol === "http:") && u.hostname.includes(".");
  } catch {
    return false;
  }
};

/** "" when the value is fine, otherwise the text to show. */
export function fieldError(value: unknown, r: FieldRules): string {
  const v = value == null ? "" : String(value);
  const say = (builtIn: string) => (r.message ? r.message : builtIn);
  if (v === "") return r.required ? say("This field is required") : "";
  if (r.type === "email" && !EMAIL.test(v)) return say("Enter a valid email address");
  if (r.type === "url" && !isHttpUrl(v)) return say("Enter a valid web address, like https://example.com");
  if (r.type === "tel" && !TEL.test(v)) return say("Enter a valid phone number");
  if (r.type === "number") {
    const n = Number(v);
    if (!Number.isFinite(n)) return say("Enter a number");
    if (r.min != null && n < r.min) return say(`Must be at least ${r.min}`);
    if (r.max != null && n > r.max) return say(`Must be at most ${r.max}`);
  }
  if (r.minLength != null && v.length < r.minLength) return say(`Use at least ${r.minLength} characters`);
  if (r.maxLength != null && v.length > r.maxLength) return say(`Use at most ${r.maxLength} characters`);
  if (r.pattern && r.pattern.length <= MAX_PATTERN) {
    try {
      if (!new RegExp(`^(?:${r.pattern})$`).test(v)) return say("Does not match the required format");
    } catch {
      /* a pattern that is not a regular expression is ignored */
    }
  }
  return "";
}

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const isDate = (s: string) => {
  const m = DATE.exec(s);
  if (!m) return false;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return d.getFullYear() === Number(m[1]) && d.getMonth() === Number(m[2]) - 1 && d.getDate() === Number(m[3]);
};

export interface DateRules {
  required?: boolean;
  /** Earliest and latest date, as YYYY-MM-DD. */
  min?: string;
  max?: string;
  message?: string;
}

/** Same idea for a date picked as YYYY-MM-DD. A min or max that is not a real date is ignored (for example a state that is still empty). */
export function dateError(value: unknown, r: DateRules): string {
  const v = value == null ? "" : String(value);
  const say = (builtIn: string) => (r.message ? r.message : builtIn);
  if (v === "") return r.required ? say("Pick a date") : "";
  if (!isDate(v)) return say("Pick a valid date");
  if (r.min && isDate(r.min) && v < r.min) return say(`Pick ${r.min} or later`);
  if (r.max && isDate(r.max) && v > r.max) return say(`Pick ${r.max} or earlier`);
  return "";
}

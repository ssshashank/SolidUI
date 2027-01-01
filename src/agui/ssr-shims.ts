/**
 * What the small JavaScript engine in `agui` does not have and the kit asks for while it draws (ssr-entry.tsx). Timers never run: the
 * text is taken at once. Dates and numbers are written the en-US way; the visitor's browser writes its own way when the page is live.
 */
const g = globalThis as unknown as Record<string, unknown>;
const never = () => 0;
for (const name of ["setTimeout", "setInterval", "clearTimeout", "clearInterval", "requestAnimationFrame", "cancelAnimationFrame", "queueMicrotask"]) g[name] ??= never;
g.console ??= { log() {}, info() {}, warn() {}, error() {}, debug() {} };

if (typeof g.Intl === "undefined") {
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const two = (n: number) => String(n).padStart(2, "0");
  type Opts = Intl.DateTimeFormatOptions;
  const date = (d: Date, o: Opts) => {
    const day = o.day && (o.day === "2-digit" ? two(d.getDate()) : String(d.getDate()));
    const year = o.year && (o.year === "2-digit" ? two(d.getFullYear() % 100) : String(d.getFullYear()));
    const week = o.weekday && (o.weekday === "long" ? DAYS[d.getDay()] : DAYS[d.getDay()].slice(0, 3));
    if (o.month === "numeric" || o.month === "2-digit") return [week, [o.month === "2-digit" ? two(d.getMonth() + 1) : d.getMonth() + 1, day, year].filter(Boolean).join("/")].filter(Boolean).join(", ");
    const month = o.month && (o.month === "long" ? MONTHS[d.getMonth()] : MONTHS[d.getMonth()].slice(0, 3));
    const head = [month, day].filter(Boolean).join(" ");
    return [week, day ? [head, year].filter(Boolean).join(", ") : [head, year].filter(Boolean).join(" ")].filter(Boolean).join(", ");
  };
  const time = (d: Date, o: Opts) => {
    const h = d.getHours();
    const h24 = o.hour12 === false;
    const hour = h24 ? two(h) : o.hour === "2-digit" ? two(h % 12 || 12) : String(h % 12 || 12);
    return [hour, two(d.getMinutes()), ...(o.second ? [two(d.getSeconds())] : [])].join(":") + (h24 ? "" : h < 12 ? " AM" : " PM");
  };
  const NUMERIC: Opts = { month: "numeric", day: "numeric", year: "numeric" };
  const CLOCK: Opts = { hour: "numeric", minute: "numeric", second: "numeric" };
  Date.prototype.toLocaleDateString = function (_l?: unknown, o?: Opts) {
    return date(this, o && (o.month || o.day || o.year || o.weekday) ? o : NUMERIC);
  };
  Date.prototype.toLocaleTimeString = function (_l?: unknown, o?: Opts) {
    return time(this, o && (o.hour || o.minute) ? o : { ...CLOCK, ...o });
  };
  Date.prototype.toLocaleString = function (_l?: unknown, o?: Opts) {
    const [day, clock] = [o?.month || o?.day || o?.year || o?.weekday, o?.hour || o?.minute];
    if (!day && !clock) return `${date(this, NUMERIC)}, ${time(this, { ...CLOCK, ...o })}`;
    return [day && date(this, o!), clock && time(this, o!)].filter(Boolean).join(", ");
  };
  Number.prototype.toLocaleString = function (_l?: unknown, o?: Intl.NumberFormatOptions) {
    const max = o?.maximumFractionDigits ?? Math.max(3, o?.minimumFractionDigits ?? 0);
    const [whole, part = ""] = Math.abs(Number(this)).toFixed(max).split(".");
    const rest = part.replace(/0+$/, "").padEnd(o?.minimumFractionDigits ?? 0, "0");
    return (Number(this) < 0 ? "-" : "") + whole.replace(/\B(?=(\d{3})+$)/g, ",") + (rest && `.${rest}`);
  };
}

if (typeof g.URL === "undefined") {
  /** The parts of an address the kit shows (the site of a link); an address with no scheme throws, as in a browser. */
  g.URL = class {
    href: string;
    protocol: string;
    host: string;
    hostname: string;
    pathname: string;
    constructor(address: string) {
      const m = /^([a-z][a-z0-9+.-]*:)\/\/(?:[^/?#@]*@)?([^/?#:]+)(:\d+)?([^?#]*)/i.exec(String(address).trim());
      if (!m) throw new TypeError("Invalid URL");
      this.href = String(address);
      this.protocol = m[1].toLowerCase();
      this.hostname = m[2].toLowerCase();
      this.host = this.hostname + (m[3] ?? "");
      this.pathname = m[4] || "/";
    }
    toString() {
      return this.href;
    }
  };
}

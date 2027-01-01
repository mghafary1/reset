export const pad = (n) => String(n).padStart(2, "0");
// Local date as YYYY-MM-DD (never toISOString, which is UTC).
export const key = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
export const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
export const add = (k, n) => { const d = parse(k); d.setDate(d.getDate() + n); return key(d); };
export const todayK = () => key(new Date());
export const diff = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
export const nice = (k, long) => parse(k).toLocaleDateString(undefined, long ? { weekday: "long", month: "long", day: "numeric" } : { weekday: "short", month: "short", day: "numeric" });
export const short = (k) => parse(k).toLocaleDateString(undefined, { month: "short", day: "numeric" });
export const dow = (k) => parse(k).toLocaleDateString(undefined, { weekday: "short" });
export const nid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const monday = (k) => add(k, -((parse(k).getDay() + 6) % 7));
export const weekOf = (k) => { const m = monday(k); return Array.from({ length: 7 }, (_, i) => add(m, i)); };
export const monthK = (k) => k.slice(0, 7);
export const monthName = (mk) => { const [y, m] = mk.split("-").map(Number); return new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" }); };
export const addMonth = (mk, n) => { const [y, m] = mk.split("-").map(Number); const d = new Date(y, m - 1 + n, 1); return d.getFullYear() + "-" + pad(d.getMonth() + 1); };
export const hour = () => new Date().getHours();
export const ago = (k) => { if (!k) return null; const n = diff(k, todayK()); return n <= 0 ? "today" : n === 1 ? "yesterday" : `${n} days ago`; };

// The reset: Dec 12, 2026 to Jan 1, 2027 (21 days; ended early when work started again). Same as Reset's config.
export const RESET_START = "2026-12-12";
export const RESET_DAYS = 21;
export const RESET_ENDED = true;
export const resetDay = (k) => diff(RESET_START, k) + 1;

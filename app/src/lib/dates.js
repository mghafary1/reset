import { START } from "./config.js";

export const pad = (n) => String(n).padStart(2, "0");
// Local date as YYYY-MM-DD (never toISOString, which is UTC).
export const key = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
export const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
export const add = (k, n) => { const d = parse(k); d.setDate(d.getDate() + n); return key(d); };
export const todayK = () => key(new Date());
export const dayNum = (k) => Math.round((parse(k) - START) / 864e5) + 1;
export const nice = (k, long) => parse(k).toLocaleDateString(undefined, long ? { weekday: "long", month: "long", day: "numeric" } : { weekday: "short", month: "short", day: "numeric" });
export const nid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const hhmm = (d = new Date()) => pad(d.getHours()) + ":" + pad(d.getMinutes());

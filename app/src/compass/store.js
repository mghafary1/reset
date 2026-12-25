// The life sections' data.
//  L: their own data (goals, money, people...), saved on the device and synced to the Supabase table life_state.
//  R: Reset's own data (the same store every Reset page uses). Changes go through Reset's own update(),
//     so there is only ever one writer for Reset's record.
import { useSyncExternalStore } from "react";
import * as rs from "../lib/store.js";
import { add, todayK, resetDay, RESET_DAYS } from "./dates.js";
import { TOTAL as TOTAL_CFG } from "../lib/config.js";

const LKEY = "compass-v1";
const isMap = (v) => v && typeof v === "object" && !Array.isArray(v);
/** Record-by-record merge over every collection either side has. Newest `upd` wins. */
export function mergeAll(a, b) {
  const out = {}; a = a || {}; b = b || {};
  for (const c of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[c], y = b[c];
    if (!isMap(x) || !isMap(y)) { out[c] = isMap(y) ? y : isMap(x) ? x : y !== undefined ? y : x; continue; }
    out[c] = {};
    for (const id of new Set([...Object.keys(x), ...Object.keys(y)])) { const p = x[id], q = y[id]; out[c][id] = !q ? p : !p ? q : (q.upd || 0) > (p.upd || 0) ? q : p; }
  }
  return out;
}
const load = () => { try { return JSON.parse(localStorage.getItem(LKEY) || "null") || {}; } catch (e) { return {}; } };
const save = () => { try { localStorage.setItem(LKEY, JSON.stringify(L)); } catch (e) {} };

let L = load();
let lmeta = { life: "", lifeCloud: null };
const ls = new Set(); let lsnap = { L, lmeta };
const commit = (nl, nm) => { if (nl) L = nl; if (nm) lmeta = { ...lmeta, ...nm }; lsnap = { L, lmeta }; ls.forEach((f) => f()); };
const lsub = (f) => (ls.add(f), () => ls.delete(f));

/** { L, R, meta } for the life sections. R is Reset's live data. */
export function useStore() {
  const { S, meta } = rs.useStore();
  const l = useSyncExternalStore(lsub, () => lsnap);
  return { L: l.L, R: S, meta: { ...meta, ...l.lmeta, reset: meta.status, resetPulled: true } };
}
export const getL = () => L;

/* ---------- own data ---------- */
export function update(col, id, fn, base) {
  const cols = L[col] || {};
  const next = structuredClone(cols[id] && !cols[id].del ? cols[id] : base || {});
  fn(next); next.upd = Date.now();
  commit({ ...L, [col]: { ...cols, [id]: next } }); save(); queue();
}
export function remove(col, id) { commit({ ...L, [col]: { ...(L[col] || {}), [id]: { del: true, upd: Date.now() } } }); save(); queue(); }
export const live = (D, col) => Object.entries((D && D[col]) || {}).filter(([, r]) => r && !r.del);
export const get = (D, col, id) => { const r = ((D && D[col]) || {})[id]; return r && !r.del ? r : null; };
export const setting = (D, k, d) => { const s = get(D, "settings", "main") || {}; return s[k] !== undefined && s[k] !== "" ? s[k] : d; };
export const setSetting = (k, v) => update("settings", "main", (s) => { s[k] = v; });

/* ---------- Reset's data, through Reset's own store ---------- */
const R_WRITABLE = ["days", "jobs", "trades"];
export function rUpdate(col, id, fn, base) { if (!R_WRITABLE.includes(col)) return false; rs.update(col, id, fn, base); return true; }
export function rRemove(col, id) { if (!R_WRITABLE.includes(col)) return; rs.remove(col, id); }
export const BLANK_DAY = rs.BLANK_DAY;
export const rDay = (D, k) => rs.getDay(D, k);
export const rUpdateDay = (k, fn) => { rs.updateDay(k, fn); return true; };
export const MINS = [["clean", "Stayed clean"], ["gym", "Gym"], ["read", "Read"]];
export const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
export const TOTAL = TOTAL_CFG;
export const planned = rs.planned;
export const rDone = rs.done;
export const keptDays = (D) => Object.keys(D.days || {}).filter((k) => resetDay(k) >= 1 && resetDay(k) <= RESET_DAYS && rs.done(D, k) >= TOTAL).length;
export function runOf(test) { let k = todayK(), n = 0; if (!test(k)) k = add(k, -1); while (test(k) && n < 400) { n++; k = add(k, -1); } return n; }

/* ---------- toast + buzz ---------- */
let toastFn = null;
export const onToast = (f) => (toastFn = f);
export const toast = (t) => toastFn && toastFn(t);
export const buzz = (ms = 8) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };

/* ---------- life_state sync ---------- */
const missingTable = (err) => err && (err.code === "42P01" || err.code === "PGRST205" || /does not exist|schema cache/i.test(err.message || ""));
let t = null, busy = false, again = false, lastUser = null;
const uid = () => { const m = rs.getMeta(); return m.user && m.user.id; };
async function pull() {
  const c = rs.supa(); if (!c || !uid()) return;
  const { data, error } = await c.from("life_state").select("state").eq("user_id", uid()).maybeSingle();
  if (error) return commit(null, { lifeCloud: missingTable(error) ? false : lmeta.lifeCloud, life: "Saved on this device" });
  commit(data && data.state ? mergeAll(L, data.state) : null, { lifeCloud: true }); save();
  await push();
}
async function push() {
  const c = rs.supa(); if (!c || !uid() || lmeta.lifeCloud === false) return;
  if (busy) { again = true; return; }
  busy = true; commit(null, { life: "Saving…" });
  const { error } = await c.from("life_state").upsert({ user_id: uid(), state: L, updated_at: new Date().toISOString() });
  busy = false;
  commit(null, error ? { life: "Saved on this device" } : { life: "Synced", lifeCloud: true });
  if (again) { again = false; push(); }
}
function queue() { if (!uid()) return; clearTimeout(t); t = setTimeout(push, 900); }
// Pull when someone signs in, and whenever the app comes back to the front.
rs.subscribe(() => { const u = uid() || null; if (u !== lastUser) { lastUser = u; if (u) pull(); } });
if (uid()) { lastUser = uid(); pull(); }
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && uid()) pull(); });

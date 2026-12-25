// Compass keeps two sets of data.
//  L: Compass's own data (goals, money, people...). Saved on the device right away and synced to the
//     Supabase table life_state (one row per user).
//  R: Reset's data, read from Reset's own table reset_state. Compass behaves like one more Reset device:
//     it only ever changes single records (a day, a job, a trade), and before saving it fetches the latest
//     copy and merges record by record (newest wins), the same way Reset merges. Nothing else is touched.
import { useSyncExternalStore } from "react";
import { createClient } from "@supabase/supabase-js";
import { add, todayK, resetDay, RESET_DAYS } from "./dates.js";

// Same Supabase project and public key as Reset (data is protected by row-level security).
const SUPABASE_URL = "https://mrysnanvyghmjlfbyhpr.supabase.co";
const SUPABASE_KEY = "sb_publishable_HyqSwykjYOG536qen6KasA_JogsR9T5";
const LKEY = "compass-v1", RKEY = "compass-reset-mirror-v1", BKEY = "compass-reset-backup";
const DEMO = import.meta.env.VITE_DEMO === "1";
// Reset's own collections. Compass never adds new ones to Reset's record.
const RESET_COLS = ["days", "books", "trades", "jobs", "gym", "meals", "grocery", "notes", "todos", "settings"];
const R_WRITABLE = ["days", "jobs", "trades"];

const isMap = (v) => v && typeof v === "object" && !Array.isArray(v);
/** Record-by-record merge over every collection either side has. Newest `upd` wins. */
export function mergeAll(a, b) {
  const out = {}; a = a || {}; b = b || {};
  for (const c of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[c], y = b[c];
    if (!isMap(x) || !isMap(y)) { out[c] = isMap(y) ? y : isMap(x) ? x : y !== undefined ? y : x; continue; }
    out[c] = {};
    for (const id of new Set([...Object.keys(x), ...Object.keys(y)])) {
      const p = x[id], q = y[id];
      out[c][id] = !q ? p : !p ? q : (q.upd || 0) > (p.upd || 0) ? q : p;
    }
  }
  return out;
}
const load = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

/* ---------- state ---------- */
let L = load(LKEY) || {};
let R = load(RKEY) || {};
RESET_COLS.forEach((c) => (R[c] = R[c] || {}));
let meta = { user: null, ready: false, life: "", reset: "", lifeCloud: null, resetPulled: false };
if (DEMO) { const demoUrl = [import.meta.env.VITE_DEMO_URL][0]; const d = await import(/* @vite-ignore */ demoUrl); L = d.L; R = d.R; meta = { ...meta, user: { email: "preview" }, ready: true, resetPulled: true, life: "Preview", reset: "Preview" }; }

const listeners = new Set();
let snap = { L, R, meta };
const commit = (nl, nr, nm) => { if (nl) L = nl; if (nr) R = nr; if (nm) meta = { ...meta, ...nm }; snap = { L, R, meta }; listeners.forEach((f) => f()); };
const subscribe = (f) => (listeners.add(f), () => listeners.delete(f));
export const useStore = () => useSyncExternalStore(subscribe, () => snap);
export const getL = () => L;
export const getR = () => R;

/* ---------- Compass's own data ---------- */
export function update(col, id, fn, base) {
  const cols = L[col] || {};
  const next = structuredClone(cols[id] && !cols[id].del ? cols[id] : base || {});
  fn(next); next.upd = Date.now();
  commit({ ...L, [col]: { ...cols, [id]: next } }); save(LKEY, L); queueLife();
}
export function remove(col, id) { commit({ ...L, [col]: { ...(L[col] || {}), [id]: { del: true, upd: Date.now() } } }); save(LKEY, L); queueLife(); }
export const live = (D, col) => Object.entries((D && D[col]) || {}).filter(([, r]) => r && !r.del);
export const get = (D, col, id) => { const r = ((D && D[col]) || {})[id]; return r && !r.del ? r : null; };
export const setting = (D, k, d) => { const s = get(D, "settings", "main") || {}; return s[k] !== undefined && s[k] !== "" ? s[k] : d; };
export const setSetting = (k, v) => update("settings", "main", (s) => { s[k] = v; });

/* ---------- Reset's data (single-record changes only) ---------- */
export function rUpdate(col, id, fn, base) {
  if (!R_WRITABLE.includes(col)) throw new Error("Compass only changes days, jobs and trades in Reset.");
  if (!meta.resetPulled) { toast("Still loading Reset. Try again in a second."); return false; }
  const cur = R[col][id] && !R[col][id].del ? R[col][id] : base || {};
  const next = structuredClone(cur); fn(next); next.upd = Date.now();
  commit(null, { ...R, [col]: { ...R[col], [id]: next } }); save(RKEY, R); queueReset();
  return true;
}
export const BLANK_DAY = { top3: ["", "", ""], checks: {}, prayers: [0, 0, 0, 0, 0], cravings: [], journal: {} };
export const rDay = (D, k) => { const d = (D.days || {})[k]; return { ...BLANK_DAY, ...(d && !d.del ? d : {}), checks: { ...((d && d.checks) || {}) } }; };
export const rUpdateDay = (k, fn) => rUpdate("days", k, fn, BLANK_DAY);

// Reset's daily minimums, kept the same as Reset's config.
export const MINS = [["clean", "Stayed clean"], ["gym", "Gym"], ["read", "Read"]];
export const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
export const TOTAL = MINS.length + 2;
export const planned = (D, k) => { const n = (D.days || {})[add(k, 1)]; return !!(n && !n.del && n.top3 && n.top3.some((t) => t && t.trim())); };
export function rDone(D, k) {
  const d = (D.days || {})[k]; let n = 0;
  if (d && !d.del) { n += MINS.filter(([m]) => d.checks && (d.checks[m] || (m === "gym" && d.checks.rest))).length; if ((d.prayers || []).length === 5 && d.prayers.every(Boolean)) n++; }
  if (planned(D, k)) n++;
  return n;
}
export const keptDays = (D) => Object.keys(D.days || {}).filter((k) => resetDay(k) >= 1 && resetDay(k) <= RESET_DAYS && rDone(D, k) >= TOTAL).length;
export function runOf(test) { let k = todayK(), n = 0; if (!test(k)) k = add(k, -1); while (test(k) && n < 400) { n++; k = add(k, -1); } return n; }

/* ---------- toast ---------- */
let toastFn = null;
export const onToast = (f) => (toastFn = f);
export const toast = (t) => toastFn && toastFn(t);
export const buzz = (ms = 8) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };

/* ---------- sync ---------- */
let client = null;
try { if (!DEMO) client = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } }); } catch (e) { client = null; }
const missingTable = (err) => err && (err.code === "42P01" || err.code === "PGRST205" || /does not exist|schema cache/i.test(err.message || ""));

let lt = null, lBusy = false, lAgain = false;
async function pullLife() {
  if (!meta.user) return;
  const { data, error } = await client.from("life_state").select("state").eq("user_id", meta.user.id).maybeSingle();
  if (error) return commit(null, null, { lifeCloud: missingTable(error) ? false : meta.lifeCloud, life: missingTable(error) ? "Saved on this device" : "Offline. Saved on this device" });
  commit(data && data.state ? mergeAll(L, data.state) : null, null, { lifeCloud: true }); save(LKEY, L);
  await pushLife();
}
async function pushLife() {
  if (!meta.user || meta.lifeCloud === false) return;
  if (lBusy) { lAgain = true; return; }
  lBusy = true; commit(null, null, { life: "Saving…" });
  const { error } = await client.from("life_state").upsert({ user_id: meta.user.id, state: L, updated_at: new Date().toISOString() });
  lBusy = false;
  if (error) commit(null, null, missingTable(error) ? { lifeCloud: false, life: "Saved on this device" } : { life: "Offline. Saved on this device" });
  else commit(null, null, { life: "Synced", lifeCloud: true });
  if (lAgain) { lAgain = false; pushLife(); }
}
function queueLife() { if (!meta.user || DEMO) return; clearTimeout(lt); lt = setTimeout(pushLife, 900); }

let rt = null, rBusy = false, rAgain = false;
async function pullReset() {
  if (!meta.user) return;
  commit(null, null, { reset: "Loading Reset…" });
  const { data, error } = await client.from("reset_state").select("state").eq("user_id", meta.user.id).maybeSingle();
  if (error) return commit(null, null, { reset: "Couldn't reach Reset. Showing the last copy." });
  const server = (data && data.state) || {};
  // Keep one plain copy of Reset's data on this device, refreshed once a day, just in case.
  const b = load(BKEY); if (!b || b.day !== todayK()) save(BKEY, { day: todayK(), state: server });
  const next = mergeAll(R, server); RESET_COLS.forEach((c) => (next[c] = next[c] || {}));
  commit(null, next, { resetPulled: true, reset: "Synced" }); save(RKEY, R);
}
async function pushReset() {
  if (!meta.user || !meta.resetPulled) return;
  if (rBusy) { rAgain = true; return; }
  rBusy = true; commit(null, null, { reset: "Saving to Reset…" });
  try {
    const { data, error } = await client.from("reset_state").select("state").eq("user_id", meta.user.id).maybeSingle();
    if (error) throw error;
    const merged = mergeAll((data && data.state) || {}, R);
    const { error: e2 } = await client.from("reset_state").upsert({ user_id: meta.user.id, state: merged, updated_at: new Date().toISOString() });
    if (e2) throw e2;
    commit(null, merged, { reset: "Synced" }); save(RKEY, R);
  } catch (e) { commit(null, null, { reset: "Not saved to Reset yet. Will retry." }); clearTimeout(rt); rt = setTimeout(pushReset, 8000); }
  rBusy = false;
  if (rAgain) { rAgain = false; pushReset(); }
}
function queueReset() { if (!meta.user || DEMO) return; clearTimeout(rt); rt = setTimeout(pushReset, 700); }
const pullAll = () => Promise.all([pullReset(), pullLife()]);

export const auth = {
  signIn: (e, p) => client.auth.signInWithPassword({ email: e, password: p }),
  reset: (e) => client.auth.resetPasswordForEmail(e, { redirectTo: location.origin + location.pathname }),
  signOut: () => client.auth.signOut()
};

(async () => {
  if (DEMO) return;
  if (!client) return commit(null, null, { ready: true });
  const { data } = await client.auth.getSession();
  commit(null, null, { user: data.session ? data.session.user : null, ready: true });
  if (meta.user) pullAll();
  client.auth.onAuthStateChange((ev, session) => {
    const was = meta.user && meta.user.id; const user = session ? session.user : null;
    commit(null, null, { user }); if (user && user.id !== was) pullAll();
  });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && meta.user) pullAll(); });
})();

// All app data lives in one object, S. Each collection is a map of id -> record.
// Every record carries `upd` (last change time) so two devices can merge: newest record wins.
// Data is saved in the browser right away, and synced to Supabase when signed in.
import { useSyncExternalStore } from "react";
import { createClient } from "@supabase/supabase-js";
import { STORAGE_KEY, SUPABASE_URL, SUPABASE_KEY, MINS, TOTAL, DAYS, MAX_REST, GYM_TARGET } from "./config.js";
import { BOOKS } from "./content.js";
import { add, todayK, dayNum, pad, parse } from "./dates.js";

// To add a module with its own data, add its collection name here.
export const COLLECTIONS = ["days", "books", "trades", "accounts", "jobs", "gym", "meals", "grocery", "notes", "todos", "settings"];

function blank() {
  const S = {}; COLLECTIONS.forEach((c) => (S[c] = {}));
  BOOKS.forEach(({ id, upd, ...b }) => (S.books[id] = { note: "", ...b, upd: upd || 1 }));
  return S;
}
export function merge(a, b) {
  const out = {};
  for (const c of COLLECTIONS) {
    const x = (a && a[c]) || {}, y = (b && b[c]) || {}; out[c] = {};
    for (const id of new Set([...Object.keys(x), ...Object.keys(y)])) out[c][id] = !y[id] ? x[id] : !x[id] ? y[id] : (y[id].upd || 0) > (x[id].upd || 0) ? y[id] : x[id];
  }
  return out;
}

/* ---------- state ---------- */
let S = blank();
try { const v = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null"); if (v) S = merge(S, v); } catch (e) {}
let meta = { user: null, status: "", ready: false };
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());
export const subscribe = (l) => (listeners.add(l), () => listeners.delete(l));
let snap = { S, meta };
function commit(nextS, nextMeta) {
  if (nextS) S = nextS; if (nextMeta) meta = { ...meta, ...nextMeta };
  snap = { S, meta }; emit();
}
function persist() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(S)); } catch (e) {} queue(); }

export const getMeta = () => meta;
/** Current data, outside React. */
export const getS = () => S;

/** React hook: returns { S, meta } and re-renders on change. */
export const useStore = () => useSyncExternalStore(subscribe, () => snap);

/** Change one record. fn gets a copy to edit. */
export function update(col, id, fn, base) {
  const cur = S[col][id] || (base ? structuredClone(base) : {});
  const next = structuredClone(cur); fn(next); next.upd = Date.now();
  commit({ ...S, [col]: { ...S[col], [id]: next } }); persist();
}
export function remove(col, id) { commit({ ...S, [col]: { ...S[col], [id]: { del: true, upd: Date.now() } } }); persist(); }
export const live = (S, col) => Object.entries(S[col] || {}).filter(([, r]) => r && !r.del);

/* ---------- days ---------- */
export const BLANK_DAY = { top3: ["", "", ""], checks: {}, prayers: [0, 0, 0, 0, 0], cravings: [], journal: {} };
export const getDay = (S, k) => ({ ...BLANK_DAY, ...(S.days[k] || {}), journal: { ...((S.days[k] || {}).journal || {}) }, checks: { ...((S.days[k] || {}).checks || {}) } });
export const updateDay = (k, fn) => update("days", k, fn, BLANK_DAY);
export const planned = (S, k) => { const n = S.days[add(k, 1)]; return !!(n && n.top3 && n.top3.some((t) => t && t.trim())); };
export function done(S, k) {
  const d = S.days[k]; let n = 0;
  if (d) { n += MINS.filter(([m]) => d.checks && (d.checks[m] || (m === "gym" && d.checks.rest))).length; if ((d.prayers || []).every(Boolean)) n++; }
  if (planned(S, k)) n++;
  return n;
}
/* ---------- gym week (Mon to Sun) ---------- */
export const weekStart = (k) => add(k, -((parse(k).getDay() + 6) % 7));
export const weekDays = (k) => { const m = weekStart(k); return Array.from({ length: 7 }, (_, i) => add(m, i)); };
export function gymWeek(S, k) {
  const ds = weekDays(k); const c = (f) => ds.filter((x) => S.days[x] && S.days[x].checks && S.days[x].checks[f]).length;
  const target = Number((S.settings.main || {}).gymTarget) || GYM_TARGET;
  return { gym: c("gym"), rest: c("rest"), restLeft: Math.max(0, MAX_REST - c("rest")), target };
}
export const kept = (S) => Object.keys(S.days).filter((k) => dayNum(k) >= 1 && dayNum(k) <= DAYS && done(S, k) >= TOTAL).length;
export function streak(test) { let k = todayK(), n = 0; if (!test(k)) k = add(k, -1); while (dayNum(k) >= 1 && test(k)) { n++; k = add(k, -1); } return n; }
export const settings = (S) => S.settings.main || {};

/* ---------- sync (Supabase) ---------- */
let client = null, timer = null, busy = false, again = false;
try { if (import.meta.env.VITE_NOAUTH !== "1") client = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }); } catch (e) { client = null; }
const status = (t) => commit(null, { status: t });
/** The Supabase client, shared with the life sections. */
export const supa = () => client;

async function pull() {
  if (!meta.user) return;
  status("Syncing…");
  const { data, error } = await client.from("reset_state").select("state").eq("user_id", meta.user.id).maybeSingle();
  if (error) return status("Not synced. Saved on this device.");
  if (data && data.state) { commit(merge(S, data.state)); try { localStorage.setItem(STORAGE_KEY, JSON.stringify(S)); } catch (e) {} }
  await push();
}
async function push() {
  if (!meta.user) return;
  if (busy) { again = true; return; }
  busy = true; status("Saving…");
  const { error } = await client.from("reset_state").upsert({ user_id: meta.user.id, state: S, updated_at: new Date().toISOString() });
  busy = false; status(error ? "Not synced. Saved on this device." : "Synced");
  if (again) { again = false; push(); }
}
function queue() { if (!meta.user) return; clearTimeout(timer); status("Saving…"); timer = setTimeout(push, 1200); }

export const auth = {
  enabled: !!client,
  signIn: (e, p) => client.auth.signInWithPassword({ email: e, password: p }),
  signUp: (e, p) => client.auth.signUp({ email: e, password: p, options: { emailRedirectTo: location.origin + location.pathname } }),
  reset: (e) => client.auth.resetPasswordForEmail(e, { redirectTo: location.origin + location.pathname }),
  signOut: () => client.auth.signOut()
};

(async () => {
  if (!client) return commit(null, { ready: true });
  const { data } = await client.auth.getSession();
  commit(null, { user: data.session ? data.session.user : null, ready: true });
  if (meta.user) pull();
  client.auth.onAuthStateChange((ev, session) => {
    const was = meta.user && meta.user.id; const user = session ? session.user : null;
    commit(null, { user }); if (user && user.id !== was) pull();
  });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && meta.user) pull(); });
})();

/* ---------- image storage (Supabase Storage, private bucket "notes") ---------- */
// Files go under <user id>/..., and only that user can read or write them (see setup.sql).
const BUCKET = "notes";
const urlCache = new Map();

/** Shrink big photos before upload. Small screenshots are kept as they are. */
async function shrink(file) {
  if (!/^image\//.test(file.type) || file.size < 600 * 1024) return file;
  try {
    const bmp = await createImageBitmap(file); const max = 2000; const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((res) => c.toBlob(res, "image/jpeg", 0.88));
    return blob && blob.size < file.size ? blob : file;
  } catch (e) { return file; }
}
export const images = {
  get ready() { return !!(client && meta.user); },
  /** Upload a picture (big photos shrunk). folder is optional, like "trades". */
  async upload(file, folder) {
    if (!client || !meta.user) throw new Error("Sign in to add pictures.");
    const f = await shrink(file); const ext = f.type === "image/png" ? "png" : f.type === "image/webp" ? "webp" : f.type === "image/gif" ? "gif" : "jpg";
    const path = `${meta.user.id}/${folder ? folder + "/" : ""}${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await client.storage.from(BUCKET).upload(path, f, { contentType: f.type || "image/jpeg", upsert: false });
    if (error) throw new Error(/bucket|not found/i.test(error.message) ? "Picture storage isn't set up yet." : error.message);
    return path;
  },
  /** Upload any file (no shrinking) under <user id>/<folder>/. Returns its path. */
  async uploadFile(blob, folder, ext, type) {
    if (!client || !meta.user) throw new Error("Sign in first.");
    const path = `${meta.user.id}/${folder}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await client.storage.from(BUCKET).upload(path, blob, { contentType: type, upsert: false });
    if (error) throw new Error(/bucket|not found/i.test(error.message) ? "Storage isn't set up yet." : /size|large/i.test(error.message) ? "That file is too big to upload." : error.message);
    return path;
  },
  async url(path) {
    const c = urlCache.get(path); if (c && c.exp > Date.now()) return c.url;
    if (!client) return "";
    const { data, error } = await client.storage.from(BUCKET).createSignedUrl(path, 60 * 60 * 6);
    if (error || !data) return "";
    urlCache.set(path, { url: data.signedUrl, exp: Date.now() + 60 * 60 * 5 * 1000 }); return data.signedUrl;
  },
  remove(paths) { if (client && meta.user && paths.length) client.storage.from(BUCKET).remove(paths).catch(() => {}); }
};

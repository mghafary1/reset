/* ---------- constants ---------- */
const START = new Date(2026, 11, 12), DAYS = 30;
const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
const MINS = [["clean", "Stayed clean", "var(--pink)", "C"], ["gym", "Gym", "var(--orange)", "G"], ["cooked", "Cooked, no delivery", "var(--green)", "F"], ["read", "Read", "var(--indigo)", "R"], ["talk", "Talked to someone", "var(--blue)", "T"]];
const QUOTES = [
  ["You have power over your mind, not outside events. Realize this, and you will find strength.", "Marcus Aurelius"],
  ["Waste no more time arguing what a good man should be. Be one.", "Marcus Aurelius"],
  ["The impediment to action advances action. What stands in the way becomes the way.", "Marcus Aurelius"],
  ["Very little is needed to make a happy life; it is all within yourself, in your way of thinking.", "Marcus Aurelius"],
  ["At dawn, when you are slow to rise, tell yourself: I am rising to do the work of a human being.", "Marcus Aurelius"],
  ["If it is not right, do not do it; if it is not true, do not say it.", "Marcus Aurelius"],
  ["Confine yourself to the present.", "Marcus Aurelius"],
  ["Dig within. Within is the wellspring of good.", "Marcus Aurelius"],
  ["The happiness of your life depends upon the quality of your thoughts.", "Marcus Aurelius"],
  ["Begin at once to live.", "Seneca"],
  ["We suffer more often in imagination than in reality.", "Seneca"],
  ["While we wait for life, life passes.", "Seneca"],
  ["Difficulties strengthen the mind, as labor does the body.", "Seneca"],
  ["It is not that we have a short time to live, but that we waste a lot of it.", "Seneca"],
  ["Every new beginning comes from some other beginning's end.", "Seneca"],
  ["No man is free who is not master of himself.", "Epictetus"],
  ["First say to yourself what you would be; and then do what you have to do.", "Epictetus"],
  ["It's not what happens to you, but how you react to it that matters.", "Epictetus"],
  ["Wealth consists not in having great possessions, but in having few wants.", "Epictetus"],
  ["Don't explain your philosophy. Embody it.", "Epictetus"],
  ["Men are disturbed not by things, but by the views which they take of them.", "Epictetus"],
  ["All human wisdom is contained in these two words: wait and hope.", "Alexandre Dumas, The Count of Monte Cristo"],
  ["It does not matter how slowly you go, as long as you do not stop.", "Confucius"],
  ["The man who moves a mountain begins by carrying away small stones.", "Confucius"],
  ["Well begun is half done.", "Aristotle"],
  ["Patience and time do more than strength or passion.", "Jean de La Fontaine"],
  ["Man only likes to count his troubles; he doesn't calculate his happiness.", "Fyodor Dostoevsky, Notes from Underground"],
  ["To go wrong in one's own way is better than to go right in someone else's.", "Fyodor Dostoevsky, Crime and Punishment"],
  ["He who has a why to live can bear almost any how.", "Friedrich Nietzsche"],
  ["Habit is a second nature that destroys the first.", "Blaise Pascal"]
];
const BOOKS = [["The Shadow of the Wind", "Carlos Ruiz Zafón", "Reading", "Evenings"], ["Meditations", "Marcus Aurelius (Gregory Hays translation)", "Reading", "A page or two each morning"], ["The Three Musketeers", "Alexandre Dumas", "Up next"], ["Notes from Underground", "Fyodor Dostoevsky", "Up next"], ["Crime and Punishment", "Fyodor Dostoevsky", "Up next"], ["Letters from a Stoic", "Seneca", "Up next"], ["The Obstacle Is the Way", "Ryan Holiday", "Up next"], ["Papillon", "Henri Charrière", "Up next"], ["Shōgun", "James Clavell", "Up next"], ["The Brothers Karamazov", "Fyodor Dostoevsky", "Up next", "Save for when you're hooked"]];
const JST = ["Saved", "Applied", "Interview", "Offer", "Rejected"];
const BST = ["Reading", "Up next", "Finished"];
const KEY = "reset30-v2";

/* ---------- helpers ---------- */
const pad = (n) => String(n).padStart(2, "0");
const key = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const add = (k, n) => { const d = parse(k); d.setDate(d.getDate() + n); return key(d); };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nice = (k, long) => parse(k).toLocaleDateString(undefined, long ? { weekday: "long", month: "long", day: "numeric" } : { weekday: "short", month: "short", day: "numeric" });
const todayK = () => key(new Date());
const dayNum = (k) => Math.round((parse(k) - START) / 864e5) + 1;
const nid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const now = () => Date.now();
const $ = (s) => document.querySelector(s);
function toast(t) { const e = $("#toast"); e.textContent = t; e.classList.add("on"); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove("on"), 1800); }

/* ---------- state ---------- */
function blank() {
  const books = {}; BOOKS.forEach(([title, author, status, note], i) => (books["b" + pad(i + 1)] = { title, author, status, note: note || "", upd: 1 }));
  return { days: {}, books, trades: {}, jobs: {} };
}
let S = blank();
try { const v = JSON.parse(localStorage.getItem(KEY) || "null"); if (v) S = merge(blank(), v); } catch (e) {}
const live = (col) => Object.entries(S[col]).filter(([, r]) => !r.del);
const day = (k) => S.days[k] || (S.days[k] = { top3: ["", "", ""], checks: {}, prayers: [0, 0, 0, 0, 0], cravings: [], journal: {}, upd: 0 });
function touch(col, id) { S[col][id].upd = now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} Sync.queue(); }
function merge(a, b) {
  const out = { days: {}, books: {}, trades: {}, jobs: {} };
  for (const c in out) { const x = (a && a[c]) || {}, y = (b && b[c]) || {}; for (const id of new Set([...Object.keys(x), ...Object.keys(y)])) out[c][id] = !y[id] ? x[id] : !x[id] ? y[id] : (y[id].upd || 0) > (x[id].upd || 0) ? y[id] : x[id]; }
  return out;
}
function setPath(o, path, v) { const ks = path.split("."); let x = o; for (let i = 0; i < ks.length - 1; i++) x = x[ks[i]] ?? (x[ks[i]] = /^\d+$/.test(ks[i + 1]) ? [] : {}); x[ks[ks.length - 1]] = v; }

/* ---------- scoring ---------- */
const planned = (k) => { const n = S.days[add(k, 1)]; return !!(n && n.top3 && n.top3.some((t) => t && t.trim())); };
function done(k) { const d = S.days[k]; if (!d) return 0; let n = MINS.filter(([m]) => d.checks && d.checks[m]).length; if ((d.prayers || []).every(Boolean)) n++; if (planned(k)) n++; return n; }
const TOTAL = MINS.length + 2;
function streak(test) { let k = todayK(), n = 0; if (!test(k)) k = add(k, -1); while (dayNum(k) >= 1 && test(k)) { n++; k = add(k, -1); } return n; }

/* ---------- sync (Supabase) ---------- */
const Sync = (() => {
  const C = window.RESET_CONFIG || {};
  let client = null, user = null, timer = null, busy = false, again = false, status = "";
  if (C.supabaseUrl && C.supabaseKey && window.supabase) { try { client = window.supabase.createClient(C.supabaseUrl, C.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }); } catch (e) { client = null; } }
  const set = (t) => { status = t; const e = $("#sync"); if (e) e.textContent = t; };
  async function pull() {
    if (!user) return;
    set("Syncing…");
    const { data, error } = await client.from("reset_state").select("state").eq("user_id", user.id).maybeSingle();
    if (error) { set("Not synced. Saved on this device."); return; }
    if (data && data.state) { S = merge(S, data.state); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} render(); }
    await push();
  }
  async function push() {
    if (!user) return;
    if (busy) { again = true; return; }
    busy = true; set("Saving…");
    const { error } = await client.from("reset_state").upsert({ user_id: user.id, state: S, updated_at: new Date().toISOString() });
    busy = false; set(error ? "Not synced. Saved on this device." : "Synced");
    if (again) { again = false; push(); }
  }
  return {
    get on() { return !!client; }, get user() { return user; }, get status() { return status; },
    queue() { if (!user) return; set("Saving…"); clearTimeout(timer); timer = setTimeout(push, 1200); },
    async init(cb) {
      if (!client) { cb(); return; }
      const { data } = await client.auth.getSession(); user = data.session ? data.session.user : null;
      client.auth.onAuthStateChange((ev, session) => { const was = user && user.id; user = session ? session.user : null; if (user && user.id !== was) pull(); if (!user && was) render(); });
      cb(); if (user) pull();
      document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && user) pull(); });
    },
    signIn: (e, p) => client.auth.signInWithPassword({ email: e, password: p }),
    signUp: (e, p) => client.auth.signUp({ email: e, password: p, options: { emailRedirectTo: location.origin + location.pathname } }),
    reset: (e) => client.auth.resetPasswordForEmail(e, { redirectTo: location.origin + location.pathname }),
    signOut: () => client.auth.signOut()
  };
})();


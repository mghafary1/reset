// Reset: one app. The life sections (Today, 2027, Money, Career, Trading, Body, Mind, People) and the
// 30-day reset, with every Reset page kept. Life-section pages render inside .cx, Reset pages inside .rx,
// so each keeps its own styles. The shell (sidebar on a computer, tab rows on a phone) is in shell.css.
import { useEffect, useRef, useState } from "react";
import { useStore, auth } from "./lib/store.js";
import { DAYS, ENDED } from "./lib/config.js";
import { todayK, dayNum, nice } from "./lib/dates.js";
import { Toaster } from "./ui/ui.jsx";
import { Icon, ToastHost } from "./compass/ui.jsx";
import { useStore as useLife, setting, setSetting } from "./compass/store.js";

import Home from "./modules/home.jsx";
import RToday from "./modules/today.jsx";
import Tonight from "./modules/tonight.jsx";
import Journal from "./modules/journal.jsx";
import Notes from "./modules/notes.jsx";
import Reading from "./modules/reading.jsx";
import Gym from "./modules/gym.jsx";
import Todo from "./modules/todo.jsx";
import Shopping from "./modules/shopping.jsx";
import RTrading from "./modules/trading.jsx";
import Plan from "./modules/plan.jsx";
import RSettings from "./modules/settings.jsx";

import CToday from "./compass/tabs/Today.jsx";
import Map2027 from "./compass/tabs/Map2027.jsx";
import Money from "./compass/tabs/Money.jsx";
import Career from "./compass/tabs/Career.jsx";
import CTrading from "./compass/tabs/Trading.jsx";
import Body from "./compass/tabs/Body.jsx";
import Mind from "./compass/tabs/Mind.jsx";
import People from "./compass/tabs/People.jsx";

function LifeSettings() {
  const { L, meta } = useLife();
  return (
    <div className="grid" style={{ marginTop: 16 }}>
      <section className="card s6">
        <header className="ch"><span className="lbl">Your details</span></header>
        <label className="fld"><span>First name (shows on the 2027 map)</span><input value={setting(L, "name", "")} placeholder="Name" onChange={(e) => setSetting("name", e.target.value)} /></label>
        <div className="kv"><span>Life sections</span><b>{meta.life || "…"}</b></div>
        <div className="kv"><span>30-day reset</span><b>{meta.reset || "…"}</b></div>
        <p className="faint small" style={{ marginTop: 10 }}>The old version is still at <a href="./classic/">Reset classic</a> while you try this one.</p>
      </section>
    </div>
  );
}
const SettingsPage = (p) => <><div className="rx"><RSettings {...p} /></div><div className="cx"><LifeSettings /></div></>;

// kind: "c" = life-section styles, "r" = Reset page styles, "x" = renders its own wrappers
const P = (id, label, Page, kind) => ({ id, label, Page, kind });
export const NAV = [
  { id: "now", label: "Today", icon: "sun", subs: [P("now", "Today", CToday, "c")] },
  { id: "map", label: "2027", icon: "map", subs: [P("map", "2027", Map2027, "c")] },
  { id: "money", label: "Money", icon: "wallet", subs: [P("money", "Money", Money, "c")] },
  { id: "career", label: "Career", icon: "brief", subs: [P("career", "Career", Career, "c")] },
  { id: "trading", label: "Trading", icon: "chart", subs: [P("trading", "Overview", CTrading, "c"), P("trades", "Journal", RTrading, "r")] },
  { id: "body", label: "Body", icon: "body", subs: [P("body", "Overview", Body, "c"), P("gym", "Gym log", Gym, "r"), P("shopping", "Meals & shopping", Shopping, "r")] },
  { id: "mind", label: "Mind", icon: "mind", subs: [P("mind", "Overview", Mind, "c"), P("journal", "Journal", Journal, "r"), P("read", "Reading", Reading, "r"), P("notes", "Notes", Notes, "r")] },
  { id: "people", label: "People", icon: "people", subs: [P("people", "People", People, "c")] },
  { id: "home", label: "The reset", icon: "reset", subs: [P("home", "Overview", Home, "r"), P("today", "Daily", RToday, "r"), P("tonight", "Tonight", Tonight, "r"), P("plan", "The plan", Plan, "r")] },
  { id: "todo", label: "To-do", icon: "check", subs: [P("todo", "To-do", Todo, "r")] },
  { id: "settings", label: "Settings", icon: "gear", subs: [P("settings", "Settings", SettingsPage, "x")] }
];
// The computer rail: grouped, short labels.
const RAIL = [["now", "map"], ["money", "career", "trading", "body", "mind", "people"], ["home", "todo"], ["settings"]];
const SHORT = { now: "Today", home: "Reset", settings: "Settings" };
const ROUTES = {}; NAV.forEach((s) => s.subs.forEach((p) => (ROUTES[p.id] = { ...p, sec: s })));
const ALIAS = { jobs: "career", more: "now" };
const readHash = () => { const h = location.hash.slice(1); const id = ALIAS[h] || h; return ROUTES[id] ? id : "now"; };
// A fresh start lands on Today.
if (location.hash) history.replaceState(null, "", location.pathname + location.search);

function Brand() { return <a className="sh-brand" href="#now"><span className="sh-logo">R</span><span>Reset</span></a>; }
const dotCls = (s) => `sh-dot ${/Saving|Syncing/.test(s || "") ? "busy" : /Not/.test(s || "") ? "off" : ""}`;

function Gate() {
  const [mode, setMode] = useState("in"); const [msg, setMsg] = useState(""); const [e, setE] = useState(""); const [p, setP] = useState("");
  const submit = async (ev) => {
    ev.preventDefault(); setMsg("Working…"); let r;
    try { r = mode === "up" ? await auth.signUp(e, p) : mode === "reset" ? await auth.reset(e) : await auth.signIn(e, p); } catch (x) { r = { error: { message: "No connection. Try again." } }; }
    if (r.error) return setMsg(r.error.message);
    if (mode === "reset") return setMsg("Check your email for the reset link.");
    if (mode === "up" && !(r.data && r.data.session)) { setMode("in"); return setMsg("Check your email to confirm, then sign in."); }
    setMsg("");
  };
  return (
    <div className="sh-gate"><div className="sh-bg" />
      <form className="sh-gcard" onSubmit={submit}>
        <Brand />
        <span className="sh-kick">Your 2027, one day at a time</span>
        <h1>{mode === "up" ? "Create account" : mode === "reset" ? "Reset password" : "Welcome back"}</h1>
        <label className="sh-fld"><span>Email</span><input type="email" autoComplete="email" required value={e} onChange={(x) => setE(x.target.value)} /></label>
        {mode !== "reset" && <label className="sh-fld"><span>Password</span><input type="password" autoComplete={mode === "up" ? "new-password" : "current-password"} minLength={6} required value={p} onChange={(x) => setP(x.target.value)} /></label>}
        <button className="sh-btn">{mode === "up" ? "Create account" : mode === "reset" ? "Send reset link" : "Sign in"}</button>
        {msg && <p className="sh-msg">{msg}</p>}
        <div className="sh-links">
          <button type="button" onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(""); }}>{mode === "in" ? "Create an account" : "I have an account"}</button>
          {mode === "in" && <button type="button" onClick={() => { setMode("reset"); setMsg(""); }}>Forgot password?</button>}
        </div>
      </form>
    </div>
  );
}

export default function App() {
  const { meta } = useStore();
  const [view, setView] = useState(readHash);
  const [sel, setSel] = useState(todayK);
  const keep = useRef(false);
  const tabs = useRef(null);
  useEffect(() => {
    const on = () => { setView(readHash()); window.scrollTo(0, 0); if (!keep.current) setSel(todayK()); keep.current = false; };
    addEventListener("hashchange", on); return () => removeEventListener("hashchange", on);
  }, []);
  useEffect(() => { const el = tabs.current && tabs.current.querySelector(".on"); if (el && tabs.current.offsetParent) tabs.current.scrollTo({ left: el.offsetLeft - tabs.current.clientWidth / 2 + el.clientWidth / 2, behavior: "smooth" }); }, [view, meta.user]);
  function go(id, day) { if (day) { setSel(day); keep.current = true; } location.hash = id; }

  if (!meta.ready) return <div className="sh-boot"><div className="sh-bg" /><span className="sh-logo big">R</span></div>;
  if (auth.enabled && !meta.user) return <><Gate /><div className="rx"><Toaster /></div></>;

  const r = ROUTES[view]; const sec = r.sec; const Page = r.Page;
  const n = dayNum(todayK());
  const h = new Date().getHours(); const hi = h < 5 ? "Late night" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  const body = r.kind === "x" ? <Page sel={sel} setSel={setSel} go={go} /> : <div className={r.kind === "c" ? "cx" : "rx"}><Page sel={sel} setSel={setSel} go={go} /></div>;
  return (
    <div className="sh">
      <div className="sh-bg" />
      <aside className="sh-side">
        <a className="sh-rlogo" href="#now" aria-label="Reset, Today"><span className="sh-logo">R</span></a>
        <nav className="sh-rail">
          {RAIL.map((grp, gi) => (
            <div key={gi} className="sh-grp">
              {grp.map((id) => { const s = NAV.find((x) => x.id === id); return (
                <a key={id} className={`sh-ri ${sec.id === id ? "on" : ""}`} href={"#" + s.subs[0].id} title={s.label}>
                  <Icon n={s.icon} s={19} /><span>{SHORT[id] || s.label}</span>
                </a>); })}
            </div>
          ))}
        </nav>
        <div className="sh-rfoot" title={meta.status || "Saved on this device"}>
          <svg width="46" height="46" viewBox="0 0 46 46"><circle cx="23" cy="23" r="19" fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="3" /><circle cx="23" cy="23" r="19" fill="none" stroke="var(--sh-cream)" strokeWidth="3" strokeLinecap="round" strokeDasharray={2 * Math.PI * 19} strokeDashoffset={2 * Math.PI * 19 * (1 - (ENDED ? 1 : Math.max(0, Math.min(1, n / DAYS))))} transform="rotate(-90 23 23)" /></svg>
          <b>{ENDED || n > DAYS ? "✓" : n < 1 ? "–" : n}</b>
          <span><i className={dotCls(meta.status)} />{ENDED || n > DAYS ? "done" : n >= 1 ? `of ${DAYS}` : "reset"}</span>
        </div>
      </aside>
      <div className="sh-main">
        <header className="sh-top">
          <div className="sh-hello"><small>{nice(todayK(), true)}</small><h1>{view === "now" ? hi : sec.label}</h1></div>
          <div className="sh-top-r"><span className="sh-mbrand"><Brand /></span><a className="sh-ib" href="#settings" aria-label="Settings"><i className={dotCls(meta.status)} /><Icon n="gear" s={18} /></a></div>
        </header>
        <nav className="sh-tabs" ref={tabs} aria-label="Sections">
          {NAV.filter((s) => s.id !== "settings").map((s) => <a key={s.id} href={"#" + s.subs[0].id} className={sec.id === s.id ? "on" : ""}><Icon n={s.icon} s={14} />{s.label}</a>)}
        </nav>
        {sec.subs.length > 1 && <nav className="sh-sub" aria-label={sec.label}>{sec.subs.map((p) => <a key={p.id} href={"#" + p.id} className={view === p.id ? "on" : ""}>{p.label}</a>)}</nav>}
        <main className="sh-page" key={view}>{body}</main>
      </div>
      <div className="rx"><Toaster /></div>
      <div className="cx"><ToastHost /></div>
    </div>
  );
}

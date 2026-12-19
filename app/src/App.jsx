import { useEffect, useRef, useState } from "react";
import { useStore, auth } from "./lib/store.js";
import { DAYS } from "./lib/config.js";
import { todayK, dayNum } from "./lib/dates.js";
import { MODULES, GROUPS } from "./modules/index.js";
import Icon from "./ui/icons.jsx";
import { Toaster, PageHead } from "./ui/ui.jsx";

const byId = Object.fromEntries(MODULES.map((m) => [m.id, m]));
// A fresh start always lands on Home, whatever address the phone saved.
if (location.hash && location.hash !== "#home") history.replaceState(null, "", location.pathname + location.search);
const readHash = () => { const h = location.hash.slice(1); return byId[h] || h === "more" ? h : "home"; };

function Brand() { return <a className="brand" href="#home"><span className="mark">R</span>Reset</a>; }

function More() {
  return (
    <>
      <PageHead hand="Everything in one place" title="More" />
      {GROUPS.map((g) => (
        <section className="card morelist" key={g} style={{ marginBottom: 14 }}>
          <h2>{g}</h2>
          {MODULES.filter((m) => m.group === g).map((m) => <a key={m.id} href={"#" + m.id}><Icon name={m.icon} />{m.label}</a>)}
        </section>
      ))}
    </>
  );
}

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
    <div className="gate"><div className="card">
      <div style={{ marginBottom: 18 }}><Brand /></div>
      <div className="hand" style={{ fontSize: 24, color: "var(--ember)" }}>Thirty days, one page at a time</div>
      <h1 style={{ fontSize: 32 }}>{mode === "up" ? "Create account" : mode === "reset" ? "Reset password" : "Sign in"}</h1>
      <form onSubmit={submit} style={{ marginTop: 8 }}>
        <label className="fld"><span>Email</span><input type="email" autoComplete="email" required value={e} onChange={(x) => setE(x.target.value)} /></label>
        {mode !== "reset" && <label className="fld"><span>Password</span><input type="password" autoComplete={mode === "up" ? "new-password" : "current-password"} minLength={6} required value={p} onChange={(x) => setP(x.target.value)} /></label>}
        <button className="btn wide" style={{ marginTop: 16 }}>{mode === "up" ? "Create account" : mode === "reset" ? "Send reset link" : "Sign in"}</button>
        <div className="err">{msg}</div>
      </form>
      <div className="row sp">
        <button className="ghost" onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(""); }}>{mode === "in" ? "Create an account" : "I have an account"}</button>
        {mode === "in" && <button className="ghost" onClick={() => { setMode("reset"); setMsg(""); }}>Forgot password?</button>}
      </div>
    </div></div>
  );
}

export default function App() {
  const { meta } = useStore();
  const [view, setView] = useState(readHash);
  const [sel, setSel] = useState(todayK);
  const keep = useRef(false);
  useEffect(() => {
    const on = () => { setView(readHash()); window.scrollTo(0, 0); if (!keep.current) setSel(todayK()); keep.current = false; };
    addEventListener("hashchange", on); return () => removeEventListener("hashchange", on);
  }, []);
  function go(id, day) { if (day) { setSel(day); keep.current = true; } location.hash = id; }

  if (!meta.ready) return <p className="mute" style={{ paddingTop: "40vh", textAlign: "center" }}>Loading…</p>;
  if (auth.enabled && !meta.user) return <Gate />;

  const mod = byId[view]; const Page = mod ? mod.Page : More;
  const active = view === "more" || (mod && !mod.tab) ? "more" : view;
  const n = dayNum(todayK());
  return (
    <>
      <div className="shell">
        <aside className="side">
          <Brand />
          {GROUPS.map((g) => (
            <div key={g}>
              <div className="grp">{g}</div>
              {MODULES.filter((m) => m.group === g).map((m) => <a key={m.id} className={`nav ${view === m.id ? "on" : ""}`} href={"#" + m.id}><Icon name={m.icon} />{m.label}</a>)}
            </div>
          ))}
          <div className="foot">
            <div className="serif" style={{ fontSize: 16, color: "var(--ink)", fontWeight: 700 }}>{n < 1 ? "Starts tomorrow" : n > DAYS ? "30 days done" : `Day ${n} of 30`}</div>
            <div>{meta.status || "Saved on this device"}</div>
          </div>
        </aside>
        <main className="main">
          <div className="mtop"><Brand /><span className="sync">{meta.status}</span></div>
          <Page sel={sel} setSel={setSel} go={go} />
        </main>
      </div>
      <nav className="bar">
        {[...MODULES.filter((m) => m.tab), { id: "more", label: "More", icon: "more" }].map((m) => (
          <a key={m.id} href={"#" + m.id} className={active === m.id ? "on" : ""}><Icon name={m.icon} />{m.label}</a>
        ))}
      </nav>
      <Toaster />
    </>
  );
}

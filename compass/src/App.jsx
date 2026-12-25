import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useStore, auth, setting, setSetting, toast } from "./lib/store.js";
import { todayK, nice, hour } from "./lib/dates.js";
import { Icon, Sheet, Field, ToastHost } from "./ui.jsx";
import { go } from "./lib/nav.js";
import Today from "./tabs/Today.jsx";
import Map2027 from "./tabs/Map2027.jsx";
import Money from "./tabs/Money.jsx";
import Career from "./tabs/Career.jsx";
import Trading from "./tabs/Trading.jsx";
import Body from "./tabs/Body.jsx";
import Mind from "./tabs/Mind.jsx";
import People from "./tabs/People.jsx";
import ResetTab from "./tabs/ResetTab.jsx";

export const TABS = [
  ["today", "Today", "sun", Today],
  ["map", "2027", "map", Map2027],
  ["money", "Money", "wallet", Money],
  ["career", "Career", "brief", Career],
  ["trading", "Trading", "chart", Trading],
  ["body", "Body", "body", Body],
  ["mind", "Mind", "mind", Mind],
  ["people", "People", "people", People],
  ["reset", "Reset", "reset", ResetTab]
];
const fromHash = () => { const h = location.hash.slice(1); return TABS.some((t) => t[0] === h) ? h : "today"; };

function SignIn() {
  const [e, setE] = useState(""); const [p, setP] = useState(""); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  const submit = async (ev) => {
    ev.preventDefault(); setBusy(true); setMsg("");
    const { error } = await auth.signIn(e.trim(), p); setBusy(false);
    if (error) setMsg(/invalid/i.test(error.message) ? "That email and password don't match." : error.message);
  };
  return (
    <div className="signin">
      <div className="orb" />
      <form className="card glass-lg" onSubmit={submit}>
        <div className="logo big"><Icon n="target" s={26} /></div>
        <h1>Compass</h1>
        <p className="mute">Sign in with the same email and password you use for Reset.</p>
        <Field label="Email"><input type="email" autoComplete="email" required value={e} onChange={(x) => setE(x.target.value)} /></Field>
        <Field label="Password"><input type="password" autoComplete="current-password" required value={p} onChange={(x) => setP(x.target.value)} /></Field>
        {msg && <p className="warn">{msg}</p>}
        <button className="btn full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
        <button type="button" className="ghost full" onClick={async () => { if (!e.trim()) return setMsg("Type your email first."); await auth.reset(e.trim()); setMsg("If that email has an account, a reset link is on its way."); }}>Forgot password</button>
      </form>
    </div>
  );
}

function Settings({ open, onClose }) {
  const { L, meta } = useStore();
  return (
    <Sheet open={open} onClose={onClose} title="Settings">
      <div className="stack">
        <Field label="Your first name (shows on the 2027 map)"><input value={setting(L, "name", "")} placeholder="Name" onChange={(e) => setSetting("name", e.target.value)} /></Field>
        <div className="kv"><span>Compass data</span><b>{meta.life || "…"}</b></div>
        <div className="kv"><span>Reset data</span><b>{meta.reset || "…"}</b></div>
        {meta.lifeCloud === false && <p className="mute small">Compass is saving on this device for now. Cloud sync turns on once its table is added in Supabase, and nothing saved here is lost when it does.</p>}
        <div className="kv"><span>Signed in as</span><b className="small">{meta.user && meta.user.email}</b></div>
        <a className="btn ghost full" href="../">Open Reset</a>
        <button className="ghost full" onClick={() => { auth.signOut(); onClose(); toast("Signed out"); }}>Sign out</button>
      </div>
    </Sheet>
  );
}

export default function App() {
  const { meta } = useStore();
  const [tab, setTab] = useState(fromHash);
  const [gear, setGear] = useState(false);
  const bar = useRef(null); const [ind, setInd] = useState({ x: 0, w: 0 });
  useEffect(() => { const f = () => { setTab(fromHash()); window.scrollTo({ top: 0, behavior: "smooth" }); }; addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  useLayoutEffect(() => {
    const el = bar.current && bar.current.querySelector(`[data-t="${tab}"]`);
    if (el) { setInd({ x: el.offsetLeft, w: el.offsetWidth }); el.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" }); }
  }, [tab, meta.user]);

  if (!meta.ready) return <div className="boot"><div className="logo big pulse"><Icon n="target" s={26} /></div></div>;
  if (!meta.user) return <><SignIn /><ToastHost /></>;
  const T = TABS.find((t) => t[0] === tab) || TABS[0]; const Page = T[3];
  const h = hour(); const hi = h < 5 ? "Late night" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  const syncing = /Saving|Loading/.test(meta.life + meta.reset); const off = /Offline|Couldn't|Not saved/.test(meta.life + meta.reset);
  return (
    <div className="app">
      <div className="bg"><i className="b1" /><i className="b2" /><i className="b3" /></div>
      <header className="top">
        <div className="brand"><div className="logo"><Icon n="target" s={18} /></div><div><b>Compass</b><span>{hi} · {nice(todayK())}</span></div></div>
        <button className="ib gear" onClick={() => setGear(true)} aria-label="Settings"><i className={`sync ${syncing ? "busy" : off ? "off" : ""}`} /><Icon n="gear" /></button>
      </header>
      <nav className="tabs" ref={bar} aria-label="Sections">
        <i className="tabk" style={{ transform: `translateX(${ind.x}px)`, width: ind.w }} />
        {TABS.map(([id, l, ic]) => <button key={id} data-t={id} className={tab === id ? "on" : ""} onClick={() => go(id)} aria-current={tab === id ? "page" : undefined}><Icon n={ic} s={15} w={2} />{l}</button>)}
      </nav>
      <main className="page" key={tab}><Page /></main>
      <Settings open={gear} onClose={() => setGear(false)} />
      <ToastHost />
    </div>
  );
}

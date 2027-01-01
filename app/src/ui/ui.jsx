// Shared building blocks. Modules build their pages from these.
import { useEffect, useState } from "react";
import Icon from "./icons.jsx";
import { DAYS, START, TOTAL, PRAYERS, MINS, MAX_REST } from "../lib/config.js";
import { add, key, todayK, nice, dayNum } from "../lib/dates.js";
import { useStore, done, getDay, updateDay, planned, getS, gymWeek } from "../lib/store.js";
import { ampm } from "../lib/prayer.js";

export const Card = ({ title, span, className = "", children, right, style }) => (
  <section className={`card ${span ? "s" + span : ""} ${className}`} style={style}>
    {(title || right) && <div className="ch"><h2>{title}</h2>{right}</div>}
    {children}
  </section>
);
export const PageHead = ({ hand, title, children }) => (
  <div className="pagehead"><div><div className="hand">{hand}</div><h1>{title}</h1></div>{children}</div>
);
export const Stats = ({ items }) => (
  <div className="stats" style={{ gridTemplateColumns: `repeat(${items.length},minmax(0,1fr))` }}>
    {items.map(([v, l]) => <div className="stat" key={l}><b>{v}</b><span>{l}</span></div>)}
  </div>
);
export const Field = ({ label, children, full }) => <label className={`fld ${full ? "full" : ""}`}><span>{label}</span>{children}</label>;
export const Empty = ({ children }) => <p className="mute" style={{ margin: 0 }}>{children}</p>;

/** Ink stamp checkmark. */
export const Stamp = ({ on, color }) => <span className={`stamp ${on ? "on" : ""}`} style={{ "--c": color }}><Icon name="check" size={20} width={3} /></span>;

/** Two-tap delete. */
export function DeleteButton({ onDelete }) {
  const [sure, setSure] = useState(false);
  useEffect(() => { if (!sure) return; const t = setTimeout(() => setSure(false), 3000); return () => clearTimeout(t); }, [sure]);
  return <button className="ghost danger" onClick={() => (sure ? onDelete() : setSure(true))}>{sure ? "Tap to confirm" : "Delete"}</button>;
}

/** The 30 days as ink dots. */
export function MonthDots({ sel, onPick }) {
  const { S } = useStore(); const t = todayK();
  return (
    <div className="month">
      {Array.from({ length: DAYS }, (_, i) => {
        const k = add(key(START), i), g = done(S, k), fut = k > t;
        const cls = fut ? "fut" : g >= TOTAL ? "kept" : g > 0 ? "part" : "";
        return <button key={k} className={`md ${cls} ${k === t ? "today" : ""} ${k === sel ? "sel" : ""}`} style={{ "--p": Math.round((g / TOTAL) * 100) + "%" }} onClick={() => onPick(k)} aria-label={`${nice(k)}, ${g} of ${TOTAL}`}>{i + 1}</button>;
      })}
    </div>
  );
}

/** Day picker with arrows and the month. */
export function DayNav({ sel, setSel }) {
  const n = dayNum(sel);
  return (
    <Card className="daynav">
      <div className="dnav">
        <button onClick={() => setSel(add(sel, -1))} aria-label="Previous day">‹</button>
        <div style={{ textAlign: "center" }}><div className="mute">{n >= 1 && n <= DAYS ? `Day ${n} of ${DAYS}` : "Outside the reset"}</div><b className="serif" style={{ fontSize: 20 }}>{nice(sel)}{sel === todayK() ? " · today" : ""}</b></div>
        <button onClick={() => setSel(add(sel, 1))} aria-label="Next day">›</button>
      </div>
      <div style={{ margin: "16px auto 0", maxWidth: 560 }}><MonthDots sel={sel} onPick={setSel} /></div>
    </Card>
  );
}

/** Top 3 on lined paper. */
export function Top3({ k }) {
  const { S } = useStore(); const d = getDay(S, k);
  return (
    <ol className="lined">
      {[0, 1, 2].map((i) => (
        <li key={i}><input value={d.top3[i] || ""} placeholder={["The most important thing", "Second", "Third"][i]} aria-label={`Top ${i + 1}`} onChange={(e) => updateDay(k, (x) => { x.top3 = [...(x.top3 || ["", "", ""])]; x.top3[i] = e.target.value; })} /></li>
      ))}
    </ol>
  );
}

/** The daily minimums with stamps. */
export function Minimums({ k }) {
  const { S } = useStore(); const d = getDay(S, k);
  const toggle = (m) => { const before = done(S, k); updateDay(k, (x) => { x.checks = { ...(x.checks || {}), [m]: !(x.checks || {})[m] }; }); celebrate(getS(), k, before); };
  const gw = gymWeek(S, k);
  // Gym and Rest are either/or for a day. Rest is capped per week.
  const setGym = (which) => {
    const cur = d.checks[which]; if (which === "rest" && !cur && !gw.restLeft) return toast(`Already ${MAX_REST} rest days this week.`);
    const before = done(S, k);
    updateDay(k, (x) => { const c = { ...(x.checks || {}) }; c[which] = !cur; if (!cur) c[which === "gym" ? "rest" : "gym"] = false; x.checks = c; });
    celebrate(getS(), k, before);
  };
  return (
    <div>
      {MINS.map(([m, l, c, sub]) => m === "gym" ? (
        <div className="habit" key={m}>
          <span className="ink" style={{ background: c }} />
          <button className="lab habitbtn" onClick={() => setGym("gym")} aria-pressed={!!d.checks.gym}>{d.checks.rest ? "Rest day" : l}<small>{gw.gym}/{gw.target} this week{d.checks.rest ? "" : ` · ${gw.restLeft} rest ${gw.restLeft === 1 ? "day" : "days"} left`}</small></button>
          <button className={`restbtn ${d.checks.rest ? "on" : ""}`} onClick={() => setGym("rest")} aria-pressed={!!d.checks.rest} disabled={!d.checks.rest && !gw.restLeft} title={!d.checks.rest && !gw.restLeft ? `Already ${MAX_REST} rest days this week` : "Rest day"}>Rest</button>
          <button className="habitbtn" onClick={() => setGym("gym")} aria-label="Gym done"><Stamp on={d.checks.gym || d.checks.rest} color={d.checks.rest ? "var(--mute)" : c} /></button>
        </div>
      ) : (
        <button className="habit" key={m} onClick={() => toggle(m)} aria-pressed={!!d.checks[m]}>
          <span className="ink" style={{ background: c }} /><span className="lab">{l}{sub && <small>{sub}</small>}</span><Stamp on={d.checks[m]} color={c} />
        </button>
      ))}
      <div className="habit"><span className="ink" style={{ background: "var(--teal)" }} /><span className="lab">All five prayers<small>{(d.prayers || []).filter(Boolean).length} of 5, mark them in Prayers</small></span><Stamp on={(d.prayers || []).every(Boolean)} color="var(--teal)" /></div>
      <a className="habit" href="#tonight"><span className="ink" style={{ background: "var(--plum)" }} /><span className="lab">Planned tomorrow<small>On the Tonight page</small></span><Stamp on={planned(S, k)} color="var(--plum)" /></a>
    </div>
  );
}

/** Five prayer buttons, with times when known. */
export function Prayers({ k, times }) {
  const { S } = useStore(); const d = getDay(S, k);
  const toggle = (i) => { const before = done(S, k); updateDay(k, (x) => { x.prayers = [...(x.prayers || [0, 0, 0, 0, 0])]; x.prayers[i] = x.prayers[i] ? 0 : 1; }); celebrate(getS(), k, before); };
  return (
    <div className="pray">
      {PRAYERS.map((p, i) => (
        <button key={p} className={d.prayers[i] ? "on" : ""} onClick={() => toggle(i)} aria-pressed={!!d.prayers[i]}>
          <span className="moon" />{p}{times && <small>{ampm(times[p])}</small>}
        </button>
      ))}
    </div>
  );
}

/** Tally marks for a streak. */
export function Tally({ n, color }) {
  const g = Math.max(1, Math.ceil(n / 5)); const marks = [];
  for (let i = 0; i < n; i++) { const grp = Math.floor(i / 5), j = i % 5, x = grp * 30 + 4 + j * 5; marks.push(j < 4 ? <path key={i} d={`M${x} 4 L${x + 0.6} 22`} /> : <path key={i} d={`M${grp * 30 + 1} 18 L${grp * 30 + 24} 7`} />); }
  return (
    <svg viewBox={`0 0 ${Math.max(g * 30, 150)} 26`} preserveAspectRatio="xMinYMid meet" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" style={{ height: 26, width: "100%" }}>
      {marks.length ? marks : <path d="M4 13h18" stroke="var(--line)" strokeDasharray="3 4" />}
    </svg>
  );
}

/* toast */
let showToast = () => {};
export const toast = (t) => showToast(t);
export function Toaster() {
  const [t, setT] = useState(""); const [on, setOn] = useState(false);
  useEffect(() => { let h; showToast = (x) => { setT(x); setOn(true); clearTimeout(h); h = setTimeout(() => setOn(false), 1900); }; }, []);
  return <div className={`toast ${on ? "on" : ""}`} role="status">{t}</div>;
}
/** Call after a tick: celebrates when a day becomes fully kept. */
export const celebrate = (S, k, before) => { if (before < TOTAL && done(S, k) >= TOTAL) toast(k === todayK() ? "Day kept. Stamped." : "That day is kept."); };

/** Time as two drop-downs (hour, minute 00 to 59), so the phone's wheel stops at the ends instead of looping. Value: "HH:MM" or "". */
const HOURS = Array.from({ length: 24 }, (_, h) => [String(h).padStart(2, "0"), `${h % 12 || 12} ${h < 12 ? "am" : "pm"}`]);
const MINUTES = Array.from({ length: 60 }, (_, m) => String(m).padStart(2, "0"));
export function TimePick({ value, onChange, label = "Time" }) {
  const [h = "", m = ""] = value ? value.split(":") : [];
  return (
    <div className="tpick">
      <select aria-label={`${label} hour`} value={h} onChange={(e) => onChange(e.target.value ? `${e.target.value}:${m || "00"}` : "")}>
        <option value="">--</option>{HOURS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
      <span>:</span>
      <select aria-label={`${label} minute`} value={h ? (m || "00").padStart(2, "0") : ""} disabled={!h} onChange={(e) => onChange(`${h}:${e.target.value}`)}>
        {!h && <option value="">--</option>}{MINUTES.map((v) => <option key={v} value={v}>{v}</option>)}
      </select>
    </div>
  );
}

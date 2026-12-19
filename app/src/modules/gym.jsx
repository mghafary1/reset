// Gym: a week calendar. Tap a day to log start and finish time, which muscle groups, and what you did.
// One entry per day, stored as gym/<date>. Saving ticks Gym for that day.
import { useState } from "react";
import { useStore, live, update, remove, updateDay, gymWeek } from "../lib/store.js";
import { MAX_REST } from "../lib/config.js";
import { todayK, add, parse, nice, key } from "../lib/dates.js";
import { Card, PageHead, Stats, Field, Empty, DeleteButton, toast } from "../ui/ui.jsx";

// Muscle groups: [id, label, colour]. Add or rename here.
export const GROUPS = [
  ["chest", "Chest", "var(--ember)"],
  ["shoulders", "Shoulders", "var(--plum)"],
  ["triceps", "Triceps", "var(--blue)"],
  ["biceps", "Biceps", "var(--teal)"],
  ["back", "Back", "var(--forest)"],
  ["legs", "Legs", "var(--ochre)"]
];
const gOf = (id) => GROUPS.find((g) => g[0] === id) || [id, id, "var(--mute)"];
const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Monday of the week that holds date k. */
const monday = (k) => { const d = parse(k); const off = (d.getDay() + 6) % 7; return add(k, -off); };
const mins = (a, b) => { if (!a || !b) return 0; const [h1, m1] = a.split(":").map(Number), [h2, m2] = b.split(":").map(Number); let d = h2 * 60 + m2 - (h1 * 60 + m1); if (d < 0) d += 1440; return d; };
const dur = (m) => (m ? (m >= 60 ? `${Math.floor(m / 60)}h ${m % 60 ? (m % 60) + "m" : ""}`.trim() : `${m}m`) : "");
const ampm = (t) => { if (!t) return ""; let [h, m] = t.split(":").map(Number); const a = h >= 12 ? "pm" : "am"; h = h % 12 || 12; return `${h}:${String(m).padStart(2, "0")}${a}`; };

/** The entry for a date: the new one-per-day record, or an older session saved that day. */
function entryFor(S, k) {
  if (S.gym[k] && !S.gym[k].del) return S.gym[k];
  const old = live(S, "gym").find(([id, g]) => id !== k && g.date === k);
  return old ? old[1] : null;
}

function DayEditor({ k, onClose }) {
  const { S } = useStore(); const cur = S.gym[k] && !S.gym[k].del ? S.gym[k] : null;
  const legacy = !cur ? entryFor(S, k) : null;
  const [f, setF] = useState(() => ({ start: "", end: "", groups: [], text: {}, ...(cur || {}) }));
  const toggle = (g) => setF((x) => ({ ...x, groups: x.groups.includes(g) ? x.groups.filter((y) => y !== g) : [...x.groups, g] }));
  const save = (e) => {
    e.preventDefault();
    if (!f.groups.length && !f.start && !f.end) return toast("Pick at least one muscle group.");
    const text = Object.fromEntries(Object.entries(f.text || {}).filter(([g, v]) => f.groups.includes(g) && v.trim()));
    update("gym", k, (x) => Object.assign(x, { date: k, start: f.start, end: f.end, groups: f.groups, text }));
    updateDay(k, (d) => { d.checks = { ...(d.checks || {}), gym: true }; });
    toast(`Saved. Gym ticked for ${k === todayK() ? "today" : nice(k)}.`); onClose();
  };
  const now = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
  return (
    <form className="card gymday" onSubmit={save}>
      <div className="ch"><h2>{nice(k, true)}</h2><button type="button" className="ghost" onClick={onClose}>Close</button></div>
      <div className="g2">
        <Field label="Start"><div className="row" style={{ flexWrap: "nowrap", gap: 6 }}><input type="time" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} /><button type="button" className="sel-sm" onClick={() => setF({ ...f, start: now() })}>Now</button></div></Field>
        <Field label="Finish"><div className="row" style={{ flexWrap: "nowrap", gap: 6 }}><input type="time" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} /><button type="button" className="sel-sm" onClick={() => setF({ ...f, end: now() })}>Now</button></div></Field>
      </div>
      {f.start && f.end && <p className="mute" style={{ margin: "8px 2px 0" }}>{dur(mins(f.start, f.end))} session</p>}
      <div className="fld"><span>What did you train?</span></div>
      <div className="mgroups">{GROUPS.map(([g, l, c]) => <button type="button" key={g} className={f.groups.includes(g) ? "on" : ""} style={{ "--c": c }} onClick={() => toggle(g)} aria-pressed={f.groups.includes(g)}>{l}</button>)}</div>
      {GROUPS.filter(([g]) => f.groups.includes(g)).map(([g, l, c]) => (
        <div className="mgtext" key={g} style={{ "--c": c }}>
          <label><span>{l}</span>
            <textarea value={(f.text || {})[g] || ""} onChange={(e) => setF({ ...f, text: { ...(f.text || {}), [g]: e.target.value } })} placeholder={{ chest: "Bench press 4x8 185\nIncline DB 3x10 60", shoulders: "OHP 4x8\nLateral raises 3x15", triceps: "Pushdowns 3x12\nSkull crushers 3x10", biceps: "Barbell curl 3x10\nHammer curls 3x12", back: "Deadlift 3x5\nLat pulldown 4x10", legs: "Squat 4x8\nLeg press 3x12" }[g]} rows={3} />
          </label>
        </div>
      ))}
      {legacy && <p className="mute" style={{ fontSize: 13 }}>There's an older log for this day ({legacy.type}). Saving here adds the new-style entry.</p>}
      <div className="row sp" style={{ marginTop: 14 }}>
        {cur ? <DeleteButton onDelete={() => { remove("gym", k); toast("Removed"); onClose(); }} /> : <span />}
        <button className="btn">Save</button>
      </div>
    </form>
  );
}

export default function Gym() {
  const { S } = useStore(); const t = todayK();
  const [wk, setWk] = useState(() => monday(t));
  const [open, setOpen] = useState(null);
  const days = Array.from({ length: 7 }, (_, i) => add(wk, i));
  const weekEntries = days.map((k) => entryFor(S, k)).filter(Boolean);
  const weekMins = weekEntries.reduce((a, g) => a + mins(g.start, g.end), 0);
  const all = live(S, "gym");
  const counts = Object.fromEntries(GROUPS.map(([g]) => [g, weekEntries.filter((e) => (e.groups || []).includes(g)).length]));
  const recent = all.map(([, g]) => g).filter((g) => g.groups).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
  const label = `${parse(days[0]).toLocaleDateString(undefined, { month: "short", day: "numeric" })} – ${parse(days[6]).toLocaleDateString(undefined, { month: "short", day: "numeric" })}`;
  return (
    <>
      <PageHead hand="Gym at 6:00" title="Gym" />
      <div className="grid">
        <Card span={12} className="weekcard">
          <div className="dnav" style={{ marginBottom: 14 }}>
            <button onClick={() => setWk(add(wk, -7))} aria-label="Previous week">‹</button>
            <div style={{ textAlign: "center" }}><b className="serif" style={{ fontSize: 20 }}>{label}</b><div className="mute">{wk === monday(t) ? "This week" : <button className="ghost" style={{ minHeight: 0, padding: 0 }} onClick={() => setWk(monday(t))}>Back to this week</button>}</div></div>
            <button onClick={() => setWk(add(wk, 7))} aria-label="Next week">›</button>
          </div>
          <div className="week">
            {days.map((k, i) => {
              const e = entryFor(S, k);
              return (
                <button key={k} className={`wday ${k === t ? "today" : ""} ${e ? "done" : ""} ${open === k ? "sel" : ""}`} onClick={() => setOpen(open === k ? null : k)}>
                  <span className="dw">{DOW[i]}</span><span className="dd">{parse(k).getDate()}</span>
                  {e ? (
                    <>
                      <span className="dots">{(e.groups || []).map((g) => <i key={g} style={{ background: gOf(g)[2] }} title={gOf(g)[1]} />)}</span>
                      <span className="wsum">{(e.groups || []).map((g) => gOf(g)[1]).join(", ") || e.type || "Logged"}</span>
                      {e.start && e.end && <span className="wtime">{dur(mins(e.start, e.end))}</span>}
                    </>
                  ) : S.days[k] && S.days[k].checks && S.days[k].checks.rest ? <span className="wrest">Rest</span> : <span className="wadd">{k <= t ? "+ Log" : ""}</span>}
                </button>
              );
            })}
          </div>
        </Card>
        {open && <div className="s12"><DayEditor key={open} k={open} onClose={() => setOpen(null)} /></div>}
        <Card span={5} title="This week">
          {(() => { const gw = gymWeek(S, wk); return <Stats items={[[`${gw.gym}/${gw.target}`, "Gym days"], [`${gw.rest}/${MAX_REST}`, "Rest days"], [weekMins ? dur(weekMins) : "–", "Time trained"]]} />; })()}
          <div className="mgcount">{GROUPS.map(([g, l, c]) => <div key={g} style={{ "--c": c }} className={counts[g] ? "" : "zero"}><i />{l}<b>{counts[g]}×</b></div>)}</div>
        </Card>
        <Card span={7} title="Recent sessions">
          {recent.length ? recent.map((g) => (
            <button key={g.date} className="ent gent" onClick={() => { setWk(monday(g.date)); setOpen(g.date); window.scrollTo(0, 0); }}>
              <div className="row sp"><h3>{nice(g.date)}</h3><span className="mute">{g.start && g.end ? `${ampm(g.start)} – ${ampm(g.end)} · ${dur(mins(g.start, g.end))}` : ""}</span></div>
              <div className="row" style={{ gap: 6, margin: "6px 0" }}>{(g.groups || []).map((x) => <span key={x} className="gchip" style={{ "--c": gOf(x)[2] }}>{gOf(x)[1]}</span>)}</div>
              {Object.entries(g.text || {}).map(([x, v]) => <p key={x} className="gtext"><b>{gOf(x)[1]}:</b> {v.split("\n").filter(Boolean).join(" · ")}</p>)}
            </button>
          )) : <Empty>No sessions yet. Tap today on the calendar to log one.</Empty>}
        </Card>
      </div>
    </>
  );
}

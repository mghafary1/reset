// Gym: a week calendar. Tap a day to log start and finish time, which muscle groups, and the exercises you did
// (tap them from the list, or type anything not listed).
// One entry per day, stored as gym/<date>: { date, start, end, groups, ex: [{ g, n }], text: { group: notes } }.
// Saving ticks Gym for that day. Exercises you add yourself are kept in settings/main.customEx.
import { useState } from "react";
import { useStore, live, update, remove, updateDay, gymWeek, settings } from "../lib/store.js";
import { MAX_REST } from "../lib/config.js";
import { GROUPS, gOf, EXERCISES } from "../lib/exercises.js";
import { planOf, planState } from "../lib/gymplan.js";
import { todayK, add, parse, nice, key } from "../lib/dates.js";
import { Card, PageHead, Stats, Field, Empty, DeleteButton, toast, TimePick } from "../ui/ui.jsx";

// Muscle groups and the exercise library live in lib/exercises.js.
export { GROUPS };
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

/** One muscle's exercises: tap to pick, "+ Add" for your own (kept in settings/main.customEx for next time). */
function MuscleBlock({ g, l, c, f, setF, pick, has }) {
  const { S } = useStore(); const custom = (settings(S).customEx || {})[g] || [];
  const mine = (f.ex || []).filter((e) => e.g === g).map((e) => e.n);
  const base = EXERCISES[g] || [];
  const names = [...base, ...custom.filter((n) => !base.includes(n)), ...mine.filter((n) => !base.includes(n) && !custom.includes(n))];
  const [adding, setAdding] = useState(false); const [own, setOwn] = useState("");
  const addOwn = () => {
    const n = own.trim(); if (!n) return setAdding(false);
    update("settings", "main", (x) => { const cx = { ...(x.customEx || {}) }; cx[g] = [...new Set([...(cx[g] || []), n])]; x.customEx = cx; });
    if (!has(g, n)) pick(g, n);
    setOwn(""); setAdding(false);
  };
  return (
    <div className="mgtext" style={{ "--c": c }}>
      <span className="mgh">{l}{mine.length ? ` · ${mine.length}` : ""}</span>
      <div className="exchips">
        {names.map((n) => { const on = has(g, n); return <button type="button" key={n} className={on ? "on" : ""} aria-pressed={on} onClick={() => pick(g, n)}>{on ? "✓ " : ""}{n}</button>; })}
        {!adding && <button type="button" className="exaddbtn" onClick={() => setAdding(true)}>+ Add</button>}
      </div>
      {adding && (
        <div className="exadd">
          <input autoFocus value={own} onChange={(e) => setOwn(e.target.value)} placeholder={`Another ${l.toLowerCase()} exercise`} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addOwn(); } }} />
          <button type="button" className="sel-sm" onClick={addOwn}>Add</button>
        </div>
      )}
      <textarea value={(f.text || {})[g] || ""} onChange={(e) => setF({ ...f, text: { ...(f.text || {}), [g]: e.target.value } })} placeholder="Sets, weights, notes (optional)" rows={2} />
    </div>
  );
}

const stepLabel = (x) => (x === "rest" ? "Rest" : gOf(x)[1]);
const stepColor = (x) => (x === "rest" ? "var(--mute)" : gOf(x)[2]);

/** Your gym plan: the order of days, with what's next marked. Tap Edit to add, move or remove days. */
export function GymPlan({ k = todayK(), compact }) {
  const { S } = useStore(); const plan = planOf(S); const ps = planState(S, k);
  const [edit, setEdit] = useState(false);
  const save = (next) => update("settings", "main", (x) => { x.gymPlan = next; });
  const move = (i, d) => { const n = [...plan]; const j = i + d; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; save(n); };
  return (
    <div className={`gplan ${compact ? "compact" : ""}`}>
      <div className="row sp" style={{ flexWrap: "nowrap" }}>
        <span className="gph">{plan.length ? (ps && ps.today ? `Next after today: ${stepLabel(plan[ps.next])}` : `Next: ${stepLabel(plan[ps ? ps.next : 0])}`) : "Gym plan"}</span>
        <button type="button" className="sel-sm" onClick={() => setEdit(!edit)}>{edit ? "Done" : plan.length ? "Edit plan" : "Set a plan"}</button>
      </div>
      {!plan.length && !edit && <p className="mute" style={{ margin: "6px 2px 0", fontSize: 14 }}>Set the order of your days, like Chest, Back, Shoulders, Legs, Rest. Reset then shows what's next from what you logged.</p>}
      {plan.length > 0 && (
        <div className="gpsteps">
          {plan.map((x, i) => (
            <span key={i} className={`gpstep ${ps && i === ps.next ? "next" : ""}`} style={{ "--c": stepColor(x) }}>
              <em>{i + 1}</em>{stepLabel(x)}
              {edit && <>
                <button type="button" aria-label={`Move ${stepLabel(x)} earlier`} disabled={i === 0} onClick={() => move(i, -1)}>‹</button>
                <button type="button" aria-label={`Move ${stepLabel(x)} later`} disabled={i === plan.length - 1} onClick={() => move(i, 1)}>›</button>
                <button type="button" aria-label={`Remove ${stepLabel(x)}`} onClick={() => save(plan.filter((_, j) => j !== i))}>×</button>
              </>}
            </span>
          ))}
          {!edit && <span className="gprep">then repeat</span>}
        </div>
      )}
      {edit && (
        <div className="gpadd">
          <span className="mute" style={{ fontSize: 13 }}>Add a day to the end:</span>
          <div className="exchips">
            {GROUPS.map(([g, l, c]) => <button type="button" key={g} style={{ "--c": c }} onClick={() => save([...plan, g])}>+ {l}</button>)}
            <button type="button" onClick={() => save([...plan, "rest"])}>+ Rest</button>
          </div>
        </div>
      )}
    </div>
  );
}

/** One day's gym entry. bare: no card frame or header (used inside Body's day sheet). */
export function DayEditor({ k, onClose, bare, suggest }) {
  const { S } = useStore(); const cur = S.gym[k] && !S.gym[k].del ? S.gym[k] : null;
  const legacy = !cur ? entryFor(S, k) : null;
  const [f, setF] = useState(() => { const c = cur || {}; return { start: c.start || "", end: c.end || "", groups: c.groups || (suggest ? [suggest] : []), ex: c.ex || [], text: c.text || {} }; });
  // Turning a group off also drops the exercises picked under it.
  const toggle = (g) => setF((x) => x.groups.includes(g) ? { ...x, groups: x.groups.filter((y) => y !== g), ex: (x.ex || []).filter((e) => e.g !== g) } : { ...x, groups: [...x.groups, g] });
  const has = (g, n) => (f.ex || []).some((e) => e.g === g && e.n === n);
  // Picking an exercise also turns its muscle group on.
  const pick = (g, n) => setF((x) => {
    const cur = x.ex || []; const on = cur.some((e) => e.g === g && e.n === n);
    return { ...x, ex: on ? cur.filter((e) => !(e.g === g && e.n === n)) : [...cur, { g, n }], groups: on || x.groups.includes(g) ? x.groups : [...x.groups, g] };
  });
  const save = (e) => {
    e.preventDefault();
    if (!f.groups.length && !f.start && !f.end) return toast("Pick an exercise or a muscle group.");
    const text = Object.fromEntries(Object.entries(f.text || {}).filter(([g, v]) => f.groups.includes(g) && v.trim()));
    const ex = (f.ex || []).filter((e) => f.groups.includes(e.g));
    update("gym", k, (x) => Object.assign(x, { date: k, start: f.start, end: f.end, groups: f.groups, ex, text }));
    updateDay(k, (d) => { d.checks = { ...(d.checks || {}), gym: true }; });
    toast(`Saved. Gym ticked for ${k === todayK() ? "today" : nice(k)}.`); onClose();
  };
  const now = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
  return (
    <form className={bare ? "gymday bare" : "card gymday"} onSubmit={save}>
      {!bare && <div className="ch"><h2>{nice(k, true)}</h2><button type="button" className="ghost" onClick={onClose}>Close</button></div>}
      <div className="g2">
        <Field label="Start"><div className="row" style={{ flexWrap: "nowrap", gap: 6 }}><TimePick label="Start" value={f.start} onChange={(v) => setF({ ...f, start: v })} /><button type="button" className="sel-sm" onClick={() => setF({ ...f, start: now() })}>Now</button></div></Field>
        <Field label="Finish"><div className="row" style={{ flexWrap: "nowrap", gap: 6 }}><TimePick label="Finish" value={f.end} onChange={(v) => setF({ ...f, end: v })} /><button type="button" className="sel-sm" onClick={() => setF({ ...f, end: now() })}>Now</button></div></Field>
      </div>
      {f.start && f.end && <p className="mute" style={{ margin: "8px 2px 0" }}>{dur(mins(f.start, f.end))} session</p>}
      <div className="fld"><span>What did you train?</span></div>
      <div className="mgroups">{GROUPS.map(([g, l, c]) => <button type="button" key={g} className={f.groups.includes(g) ? "on" : ""} style={{ "--c": c }} onClick={() => toggle(g)} aria-pressed={f.groups.includes(g)}>{l}</button>)}</div>
      {GROUPS.filter(([g]) => f.groups.includes(g)).map(([g, l, c]) => <MuscleBlock key={g} g={g} l={l} c={c} f={f} setF={setF} pick={pick} has={has} />)}
      {!f.groups.length && <p className="mute" style={{ margin: "10px 2px 0", fontSize: 14 }}>Tap a muscle to see its exercises.</p>}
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
        <section className="card s12"><GymPlan /></section>
        <Card span={5} title="This week">
          {(() => { const gw = gymWeek(S, wk); return <Stats items={[[`${gw.gym}/${gw.target}`, "Gym days"], [`${gw.rest}/${MAX_REST}`, "Rest days"], [weekMins ? dur(weekMins) : "–", "Time trained"]]} />; })()}
          <div className="mgcount">{GROUPS.map(([g, l, c]) => <div key={g} style={{ "--c": c }} className={counts[g] ? "" : "zero"}><i />{l}<b>{counts[g]}×</b></div>)}</div>
        </Card>
        <Card span={7} title="Recent sessions">
          {recent.length ? recent.map((g) => (
            <button key={g.date} className="ent gent" onClick={() => { setWk(monday(g.date)); setOpen(g.date); window.scrollTo(0, 0); }}>
              <div className="row sp"><h3>{nice(g.date)}</h3><span className="mute">{g.start && g.end ? `${ampm(g.start)} – ${ampm(g.end)} · ${dur(mins(g.start, g.end))}` : ""}</span></div>
              <div className="row" style={{ gap: 6, margin: "6px 0" }}>{(g.groups || []).map((x) => <span key={x} className="gchip" style={{ "--c": gOf(x)[2] }}>{gOf(x)[1]}</span>)}</div>
              {(g.groups || []).map((x) => { const names = (g.ex || []).filter((e) => e.g === x).map((e) => e.n); const note = ((g.text || {})[x] || "").split("\n").filter(Boolean).join(" · "); return names.length || note ? <p key={x} className="gtext"><b>{gOf(x)[1]}:</b> {[names.join(", "), note].filter(Boolean).join(" · ")}</p> : null; })}
            </button>
          )) : <Empty>No sessions yet. Tap today on the calendar to log one.</Empty>}
        </Card>
      </div>
    </>
  );
}

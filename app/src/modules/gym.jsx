import { useState } from "react";
import { useStore, live, update, remove, updateDay } from "../lib/store.js";
import { nid, todayK, nice, add } from "../lib/dates.js";
import { Card, PageHead, Stats, Field, Empty, DeleteButton, toast } from "../ui/ui.jsx";
import Icon from "../ui/icons.jsx";

const TYPES = ["Push", "Pull", "Legs", "Upper", "Lower", "Full body", "Cardio"];
const row = () => ({ name: "", sets: "", reps: "", weight: "" });
const NEW = () => ({ date: todayK(), type: "Push", ex: [row(), row(), row()], notes: "" });

export default function Gym() {
  const { S } = useStore(); const t = todayK();
  const [f, setF] = useState(NEW);
  const gs = live(S, "gym").sort((a, b) => (b[1].date || "").localeCompare(a[1].date || "") || (b[1].upd || 0) - (a[1].upd || 0));
  const week = gs.filter(([, g]) => g.date > add(t, -7) && g.date <= t).length;
  const setEx = (i, k, v) => setF({ ...f, ex: f.ex.map((e, j) => (j === i ? { ...e, [k]: v } : e)) });
  const last = gs.find(([, g]) => g.type === f.type);
  const repeat = () => last && setF({ ...f, ex: last[1].ex.map((e) => ({ ...e })), notes: "" });
  const save = (e) => {
    e.preventDefault();
    const ex = f.ex.filter((x) => x.name.trim());
    update("gym", nid(), (g) => Object.assign(g, { ...f, ex }));
    updateDay(f.date, (d) => { d.checks = { ...(d.checks || {}), gym: true }; });
    setF(NEW()); toast("Session saved. Gym ticked for " + (f.date === t ? "today" : nice(f.date)) + ".");
  };
  return (
    <>
      <PageHead hand="Gym at 6:00" title="Gym" />
      <div className="grid">
        <Card span={12}><Stats items={[[week, "Sessions, last 7 days"], [gs.length, "Sessions total"], [gs[0] ? nice(gs[0][1].date) : "–", "Last session"]]} /></Card>
        <form className="card s7" onSubmit={save}>
          <div className="ch"><h2>Log a session</h2>{last && <button type="button" className="ghost" onClick={repeat}>Repeat last {f.type}</button>}</div>
          <div className="g2">
            <Field label="Date"><input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
            <Field label="Type"><select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>{TYPES.map((x) => <option key={x}>{x}</option>)}</select></Field>
          </div>
          <div className="exgrid">
            <span>Exercise</span><span>Sets</span><span>Reps</span><span>lbs</span>
            {f.ex.map((x, i) => (
              <div className="exrow" key={i}>
                <input value={x.name} placeholder={["Bench press", "Incline DB press", "Cable fly"][i] || "Exercise"} onChange={(e) => setEx(i, "name", e.target.value)} aria-label="Exercise" />
                <input value={x.sets} inputMode="numeric" onChange={(e) => setEx(i, "sets", e.target.value)} aria-label="Sets" />
                <input value={x.reps} inputMode="numeric" onChange={(e) => setEx(i, "reps", e.target.value)} aria-label="Reps" />
                <input value={x.weight} inputMode="decimal" onChange={(e) => setEx(i, "weight", e.target.value)} aria-label="Weight in pounds" />
              </div>
            ))}
          </div>
          <button type="button" className="ghost" onClick={() => setF({ ...f, ex: [...f.ex, row()] })}><Icon name="plus" size={18} /> Add exercise</button>
          <Field label="Notes"><input value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} placeholder="How it felt, PRs, what to change" /></Field>
          <button className="btn wide" style={{ marginTop: 14 }}>Save session</button>
        </form>
        <Card title="History" span={5}>
          {gs.length ? gs.map(([id, g]) => (
            <div className="ent" key={id}>
              <div className="row sp"><h3>{g.type}</h3><span className="mute">{nice(g.date)}</span></div>
              <ul className="exlist">{(g.ex || []).map((x, i) => <li key={i}><span>{x.name}</span><span className="mute">{[x.sets && x.reps ? `${x.sets}×${x.reps}` : x.sets || x.reps, x.weight && `${x.weight} lbs`].filter(Boolean).join(" · ")}</span></li>)}</ul>
              {g.notes && <p className="mute">{g.notes}</p>}
              <div className="row"><span style={{ marginLeft: "auto" }}><DeleteButton onDelete={() => remove("gym", id)} /></span></div>
            </div>
          )) : <Empty>No sessions yet. Log today's after the gym.</Empty>}
        </Card>
      </div>
    </>
  );
}

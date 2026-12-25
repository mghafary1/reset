// People: the things you're doing for others, and when you last talked.
import { useState } from "react";
import { useStore, update, remove, live, toast, buzz } from "../lib/store.js";
import { todayK, nid, diff, short } from "../lib/dates.js";
import { Card, Icon, Empty, AddRow, Check, Editable, Sheet, Field, BufInput } from "../ui.jsx";

const HUES = ["#8b93ff", "#f4dd8c", "#7fd8c4", "#f2a07b", "#c79bff", "#7ab8ff"];

function Person({ id, p, i }) {
  const t = todayK(); const d = p.last ? diff(p.last, t) : null; const things = p.things || [];
  const set = (fn) => update("people", id, fn);
  return (
    <Card span={6} delay={i * 60} className="person" style={{ "--h": HUES[i % HUES.length] }}>
      <div className="row sp">
        <div className="row gap8"><span className="ava">{(p.name || "?").slice(0, 1).toUpperCase()}</span><div><Editable className="pname" value={p.name} onSave={(v) => v && set((x) => { x.name = v; })} /><span className="faint small">{d == null ? "No talk logged yet" : d === 0 ? "Talked today" : `Last talked ${d === 1 ? "yesterday" : d + " days ago"}`}</span></div></div>
        <button className={`pill ${d === 0 ? "ok" : "acc"}`} onClick={() => { buzz(12); set((x) => { x.last = t; x.log = [t, ...(x.log || []).filter((y) => y !== t)].slice(0, 30); }); toast(`Logged a talk with ${p.name}`); }}>{d === 0 ? <><Icon n="check" s={12} w={2.6} /> Talked</> : "Talked today"}</button>
      </div>
      <div className="things">
        {things.map((x) => <div className="rrow" key={x.id}><Check on={x.done} label={x.text} onChange={(v) => set((y) => { y.things = y.things.map((z) => z.id === x.id ? { ...z, done: v, doneAt: v ? t : null } : z); })} /><button className="ib sm" aria-label="Remove" onClick={() => set((y) => { y.things = y.things.filter((z) => z.id !== x.id); })}><Icon n="x" s={12} /></button></div>)}
      </div>
      <AddRow placeholder={`Something you're doing for ${p.name}`} onAdd={(v) => set((y) => { y.things = [...(y.things || []), { id: nid(), text: v, done: false }]; })} />
      <BufInput className="pnote" value={p.note || ""} placeholder="A note to remember" onSave={(v) => set((x) => { x.note = v; })} />
      <div className="row sp mt8"><span className="faint small">{(p.log || []).length > 1 ? `Talked ${p.log.length} times since ${short(p.log[p.log.length - 1])}` : ""}</span><button className="ghost sm danger" onClick={() => confirm(`Remove ${p.name}?`) && remove("people", id)}>Remove</button></div>
    </Card>
  );
}

export default function People() {
  const { L } = useStore(); const ps = live(L, "people").sort((a, b) => (a[1].order || 0) - (b[1].order || 0));
  const addP = (name) => { update("people", nid(), (x) => Object.assign(x, { name, things: [], order: Date.now() })); buzz(12); };
  const have = (n) => ps.some(([, p]) => (p.name || "").toLowerCase() === n.toLowerCase());
  return (
    <div className="grid">
      {ps.map(([id, p], i) => <Person key={id} id={id} p={p} i={i} />)}
      <Card label={ps.length ? "Add someone" : "People"} icon="people" span={ps.length ? 6 : 12} delay={ps.length * 60}>
        {!ps.length && <Empty icon="people">Add the people you're showing up for, and what you're doing for each of them.</Empty>}
        <div className="row wrap gap6 mb8">{["Mom", "Sister"].filter((n) => !have(n)).map((n) => <button key={n} className="chip" onClick={() => addP(n)}>+ {n}</button>)}</div>
        <AddRow placeholder="Name" onAdd={addP} />
      </Card>
    </div>
  );
}

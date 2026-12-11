import { useState } from "react";
import { useStore, live, update, remove, updateDay } from "../lib/store.js";
import { nid, todayK, nice } from "../lib/dates.js";
import { Card, PageHead, Field, Empty, DeleteButton, toast } from "../ui/ui.jsx";

function Grocery() {
  const { S } = useStore(); const [name, setName] = useState("");
  const items = live(S, "grocery").sort((a, b) => (a[1].done ? 1 : 0) - (b[1].done ? 1 : 0) || (a[1].upd || 0) - (b[1].upd || 0));
  const addItem = (e) => { e.preventDefault(); if (!name.trim()) return; update("grocery", nid(), (g) => Object.assign(g, { name: name.trim(), done: false })); setName(""); };
  const clear = () => items.filter(([, g]) => g.done).forEach(([id]) => remove("grocery", id));
  return (
    <Card title="Grocery list" span={5} right={items.some(([, g]) => g.done) && <button className="ghost" onClick={clear}>Clear checked</button>}>
      <form className="row" onSubmit={addItem} style={{ flexWrap: "nowrap" }}><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Add an item" aria-label="Grocery item" /><button className="btn">Add</button></form>
      <div style={{ marginTop: 8 }}>{items.length ? items.map(([id, g]) => (
        <button key={id} className={`gitem ${g.done ? "done" : ""}`} onClick={() => update("grocery", id, (x) => { x.done = !x.done; })} aria-pressed={!!g.done}><span className="box" />{g.name}</button>
      )) : <Empty>The list is empty.</Empty>}</div>
    </Card>
  );
}

export default function Meals() {
  const { S } = useStore(); const t = todayK();
  const [f, setF] = useState({ name: "", ingredients: "", notes: "" });
  const meals = live(S, "meals").sort((a, b) => (b[1].count || 0) - (a[1].count || 0));
  const save = (e) => { e.preventDefault(); if (!f.name.trim()) return; update("meals", nid(), (m) => Object.assign(m, { ...f, name: f.name.trim(), count: 0 })); setF({ name: "", ingredients: "", notes: "" }); toast("Added to the rotation"); };
  const cooked = (id, m) => { update("meals", id, (x) => { x.count = (x.count || 0) + 1; x.last = t; }); updateDay(t, (d) => { d.checks = { ...(d.checks || {}), cooked: true }; }); toast(`${m.name}: cooked. Ticked for today.`); };
  const toList = (m) => { const have = new Set(live(S, "grocery").filter(([, g]) => !g.done).map(([, g]) => g.name.toLowerCase())); const add = String(m.ingredients || "").split(",").map((x) => x.trim()).filter((x) => x && !have.has(x.toLowerCase())); add.forEach((n) => update("grocery", nid(), (g) => Object.assign(g, { name: n, done: false }))); toast(add.length ? `${add.length} added to the grocery list` : "Already on the list"); };
  return (
    <>
      <PageHead hand="Cook, don't order" title="Meals" />
      <div className="grid">
        <div className="s7 stackcol">
          <Card title="Your rotation">
            {meals.length ? <div className="meals">{meals.map(([id, m]) => (
              <div className="meal" key={id}>
                <div className="row sp"><h3>{m.name}</h3><span className="pill">{m.count || 0}× cooked</span></div>
                {m.ingredients && <p className="mute">{m.ingredients}</p>}
                {m.notes && <p className="hand" style={{ color: "var(--ember)", fontSize: 19, margin: "4px 0" }}>{m.notes}</p>}
                <div className="row" style={{ marginTop: 6 }}>
                  <button className="btn" onClick={() => cooked(id, m)}>Cooked it</button>
                  {m.ingredients && <button onClick={() => toList(m)}>Add to list</button>}
                  <span style={{ marginLeft: "auto" }}><DeleteButton onDelete={() => remove("meals", id)} /></span>
                </div>
                {m.last && <div className="mute" style={{ fontSize: 13, marginTop: 6 }}>Last cooked {nice(m.last)}</div>}
              </div>
            ))}</div> : <Empty>Add the meals you already know how to make. They become your rotation.</Empty>}
          </Card>
          <form className="card" onSubmit={save}>
            <h2>Add a meal</h2>
            <Field label="Name"><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Chicken and rice" required /></Field>
            <Field label="Ingredients, separated by commas"><input value={f.ingredients} onChange={(e) => setF({ ...f, ingredients: e.target.value })} placeholder="chicken thighs, rice, onion, garlic" /></Field>
            <Field label="Note"><input value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} placeholder="Makes 3 lunches" /></Field>
            <button className="btn wide" style={{ marginTop: 14 }}>Add to rotation</button>
          </form>
        </div>
        <Grocery />
      </div>
    </>
  );
}

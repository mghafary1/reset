// Shopping: two lists, Groceries and Other stuff. Ticked items sink to the bottom.
// "Clear ticked" keeps their names as Usuals, one tap to add them back next time.
// Stored in the "grocery" collection: { name, list: "grocery" | "other", done, archived }.
import { useState } from "react";
import { useStore, live, update, remove } from "../lib/store.js";
import { nid } from "../lib/dates.js";
import { PageHead, toast } from "../ui/ui.jsx";

export const LISTS = [["grocery", "Groceries", "var(--forest)", "Food, drinks, kitchen"], ["other", "Other stuff", "var(--plum)", "Everything else you need to buy"]];
const listOf = (g) => g.list || "grocery";

function List({ id, label, color, hint }) {
  const { S } = useStore(); const [name, setName] = useState("");
  const all = live(S, "grocery").filter(([, g]) => listOf(g) === id);
  const items = all.filter(([, g]) => !g.archived).sort((a, b) => (a[1].done ? 1 : 0) - (b[1].done ? 1 : 0) || (a[1].upd || 0) - (b[1].upd || 0));
  const active = new Set(items.map(([, g]) => g.name.toLowerCase()));
  const usuals = [...new Map(all.filter(([, g]) => g.archived && !active.has(g.name.toLowerCase())).sort((a, b) => (b[1].upd || 0) - (a[1].upd || 0)).map(([k, g]) => [g.name.toLowerCase(), [k, g]])).values()].slice(0, 14);
  const left = items.filter(([, g]) => !g.done).length;
  const add = (v) => {
    v = v.trim(); if (!v) return;
    if (active.has(v.toLowerCase())) return toast("Already on the list");
    update("grocery", nid(), (g) => Object.assign(g, { name: v, list: id, done: false }));
  };
  const clear = () => items.filter(([, g]) => g.done).forEach(([k]) => update("grocery", k, (g) => { g.archived = true; g.done = false; }));
  const reAdd = (k, g) => update("grocery", k, (x) => { x.archived = false; x.done = false; });
  return (
    <section className="card shop" style={{ "--c": color }}>
      <div className="ch"><div><h2>{label}</h2><div className="mute" style={{ fontSize: 13, marginTop: 4 }}>{hint}</div></div><span className="scount">{left}</span></div>
      <form className="row" style={{ flexWrap: "nowrap", gap: 8 }} onSubmit={(e) => { e.preventDefault(); add(name); setName(""); }}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={id === "grocery" ? "Eggs, chicken, rice…" : "Phone charger, shampoo…"} aria-label={`Add to ${label}`} />
        <button className="btn" style={{ background: color, borderColor: color }}>Add</button>
      </form>
      <div className="shopitems">
        {items.length ? items.map(([k, g]) => (
          <div key={k} className={`sitem ${g.done ? "done" : ""}`}>
            <button className="sbox" onClick={() => update("grocery", k, (x) => { x.done = !x.done; })} aria-pressed={!!g.done}><span />{g.name}</button>
            <button className="sdel" onClick={() => remove("grocery", k)} aria-label={`Remove ${g.name}`}>✕</button>
          </div>
        )) : <p className="mute" style={{ margin: "10px 2px" }}>Nothing on this list.</p>}
      </div>
      {items.some(([, g]) => g.done) && <button className="ghost" onClick={clear}>Clear ticked</button>}
      {usuals.length > 0 && (
        <div className="usuals"><div className="mute" style={{ fontSize: 12.5, fontWeight: 700, margin: "10px 2px 6px" }}>Usuals · tap to add back</div>
          <div className="row" style={{ gap: 6 }}>{usuals.map(([k, g]) => <button key={k} className="uchip" onClick={() => reAdd(k, g)}>+ {g.name}</button>)}</div>
        </div>
      )}
    </section>
  );
}

export default function Shopping() {
  const { S } = useStore();
  const left = live(S, "grocery").filter(([, g]) => !g.archived && !g.done).length;
  return (
    <>
      <PageHead hand={left ? `${left} ${left === 1 ? "thing" : "things"} to get` : "All stocked up"} title="Shopping" />
      <div className="grid">{LISTS.map(([id, l, c, h]) => <div className="s6" key={id}><List id={id} label={l} color={c} hint={h} /></div>)}</div>
    </>
  );
}

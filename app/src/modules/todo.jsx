// To-do: quick add, optional due date and tag, star the important ones, send one to today's Top 3.
// Stored in the "todos" collection: { text, due, tag, star, done, doneAt }.
import { useState } from "react";
import { useStore, live, update, remove, updateDay, getS, getDay } from "../lib/store.js";
import { nid, todayK, add, nice, parse } from "../lib/dates.js";
import { PageHead, Empty, toast } from "../ui/ui.jsx";

// Tags: [id, label, colour]. Add or rename here.
export const TAGS = [
  ["errand", "Errand", "var(--ochre)"],
  ["call", "Call", "var(--teal)"],
  ["home", "Home", "var(--ember)"],
  ["trading", "Trading", "var(--forest)"],
  ["jobs", "Jobs", "var(--blue)"],
  ["me", "Me", "var(--plum)"]
];
const tagOf = (id) => TAGS.find((t) => t[0] === id);
const dueLabel = (k) => { const t = todayK(); if (!k) return ""; if (k === t) return "Today"; if (k === add(t, 1)) return "Tomorrow"; if (k < t) return `Overdue · ${nice(k)}`; const d = (parse(k) - parse(t)) / 864e5; return d < 7 ? parse(k).toLocaleDateString(undefined, { weekday: "long" }) : nice(k); };
const endOfWeek = () => { const t = todayK(); const off = (7 - parse(t).getDay()) % 7; return add(t, off || 7); };

/** Put a to-do into today's Top 3 (first empty line). */
export function toTop3(text) {
  const t = todayK(); const d = getDay(getS(), t); const i = d.top3.findIndex((x) => !x || !x.trim());
  if (i < 0) return toast("Today's Top 3 is full.");
  updateDay(t, (x) => { x.top3 = [...(x.top3 || ["", "", ""])]; x.top3[i] = text; });
  toast("Added to today's Top 3");
}
export const toggleTodo = (id) => update("todos", id, (x) => { x.done = !x.done; x.doneAt = x.done ? todayK() : null; });

/** One row. Used here and on Home. */
function TodoEdit({ id, n, onDone }) {
  const t = todayK(); const [text, setText] = useState(n.text); const [due, setDue] = useState(n.due || ""); const [tag, setTag] = useState(n.tag || "");
  const save = (e) => { e.preventDefault(); if (!text.trim()) return; update("todos", id, (x) => Object.assign(x, { text: text.trim(), due, tag })); onDone(); };
  const chips = [["", "No date"], [t, "Today"], [add(t, 1), "Tomorrow"], [endOfWeek(), "This week"]];
  return (
    <form className="tedit" onSubmit={save}>
      <input autoFocus value={text} onChange={(e) => setText(e.target.value)} aria-label="Edit to-do" />
      <div className="tchips">
        {chips.map(([v, l]) => <button type="button" key={l} className={due === v ? "on" : ""} onClick={() => setDue(v)}>{l}</button>)}
        <input type="date" className="sel-sm" value={due} onChange={(e) => setDue(e.target.value)} aria-label="Due date" />
      </div>
      <div className="tchips tags">{TAGS.map(([tid, l, c]) => <button type="button" key={tid} className={tag === tid ? "on" : ""} style={{ "--c": c }} onClick={() => setTag(tag === tid ? "" : tid)}>{l}</button>)}</div>
      <div className="row sp">
        <button type="button" className="ghost" style={{ color: "var(--rose)" }} onClick={() => { remove("todos", id); onDone(); }}>Delete</button>
        <div className="row" style={{ gap: 6 }}><button type="button" onClick={onDone}>Cancel</button><button className="btn">Save</button></div>
      </div>
    </form>
  );
}

export function TodoRow({ id, n, compact }) {
  const [pop, setPop] = useState(false); const [edit, setEdit] = useState(false);
  if (edit) return <TodoEdit id={id} n={n} onDone={() => setEdit(false)} />;
  const tg = tagOf(n.tag); const t = todayK(); const late = n.due && n.due < t && !n.done;
  const tick = () => { if (!n.done) { setPop(true); setTimeout(() => setPop(false), 450); } toggleTodo(id); };
  return (
    <div className={`todo ${n.done ? "done" : ""} ${pop ? "pop" : ""}`} style={{ "--c": tg ? tg[2] : "var(--forest)" }}>
      <button className="tbox" onClick={tick} aria-pressed={!!n.done} aria-label={n.done ? "Mark not done" : "Mark done"}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></button>
      <div className="ttext" role="button" tabIndex={0} title="Tap to edit" onClick={() => setEdit(true)} onKeyDown={(e) => e.key === "Enter" && setEdit(true)}>
        <span>{n.text}</span>
        {!compact && (n.due || tg) && <small>{n.due && <em className={late ? "late" : ""}>{dueLabel(n.due)}</em>}{tg && <i>{tg[1]}</i>}</small>}
        {compact && n.due && <small><em className={late ? "late" : ""}>{dueLabel(n.due)}</em></small>}
      </div>
      {!compact && !n.done && <button className={`tstar ${n.star ? "on" : ""}`} onClick={() => update("todos", id, (x) => { x.star = !x.star; })} aria-label={n.star ? "Unstar" : "Star"}>★</button>}
      {!compact && !n.done && <button className="tmore" onClick={() => toTop3(n.text)} title="Add to today's Top 3">→ Top 3</button>}
      {!compact && n.done && <button className="tmore" onClick={() => remove("todos", id)} aria-label="Delete">✕</button>}
    </div>
  );
}

export function sortTodos(list) { return list.sort((a, b) => (b[1].star ? 1 : 0) - (a[1].star ? 1 : 0) || (a[1].due || "9999").localeCompare(b[1].due || "9999") || (a[1].upd || 0) - (b[1].upd || 0)); }

export default function Todo() {
  const { S } = useStore(); const t = todayK();
  const [text, setText] = useState(""); const [due, setDue] = useState(""); const [tag, setTag] = useState(""); const [pick, setPick] = useState(false);
  const [filter, setFilter] = useState("all"); const [showDone, setShowDone] = useState(false);
  const all = live(S, "todos");
  const open = all.filter(([, n]) => !n.done && (filter === "all" || n.tag === filter || (filter === "star" && n.star)));
  const done = all.filter(([, n]) => n.done).sort((a, b) => (b[1].upd || 0) - (a[1].upd || 0));
  const doneToday = done.filter(([, n]) => n.doneAt === t).length;
  const groups = [
    ["Overdue", open.filter(([, n]) => n.due && n.due < t)],
    ["Today", open.filter(([, n]) => n.due === t)],
    ["Coming up", open.filter(([, n]) => n.due && n.due > t)],
    ["Anytime", open.filter(([, n]) => !n.due)]
  ];
  const addTodo = (e) => {
    e.preventDefault(); const v = text.trim(); if (!v) return;
    update("todos", nid(), (x) => Object.assign(x, { text: v, due, tag, star: false, done: false }));
    setText(""); setPick(false);
  };
  const dueChips = [["", "No date"], [t, "Today"], [add(t, 1), "Tomorrow"], [endOfWeek(), "This week"]];
  const openCount = all.filter(([, n]) => !n.done).length;
  return (
    <>
      <PageHead hand={openCount ? `${openCount} on the list` : "Clear list, clear head"} title="To-do">
        <div className="donebadge"><b>{doneToday}</b><span>done today</span></div>
      </PageHead>
      <form className="card tadd" onSubmit={addTodo}>
        <div className="row" style={{ flexWrap: "nowrap", gap: 8 }}>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Add something to do…" aria-label="New to-do" />
          <button className="btn">Add</button>
        </div>
        <div className="tchips">
          {dueChips.map(([v, l]) => <button type="button" key={l} className={due === v && !pick ? "on" : ""} onClick={() => { setDue(v); setPick(false); }}>{l}</button>)}
          <button type="button" className={pick ? "on" : ""} onClick={() => setPick(true)}>Pick date</button>
          {pick && <input type="date" className="sel-sm" value={due} onChange={(e) => setDue(e.target.value)} aria-label="Due date" />}
        </div>
        <div className="tchips tags">
          {TAGS.map(([id, l, c]) => <button type="button" key={id} className={tag === id ? "on" : ""} style={{ "--c": c }} onClick={() => setTag(tag === id ? "" : id)}>{l}</button>)}
        </div>
      </form>

      <div className="tfilter">
        {[["all", "All"], ["star", "★ Starred"], ...TAGS.map(([id, l]) => [id, l])].map(([id, l]) => {
          const n = id === "all" ? openCount : id === "star" ? all.filter(([, x]) => !x.done && x.star).length : all.filter(([, x]) => !x.done && x.tag === id).length;
          return (id === "all" || n) ? <button key={id} className={filter === id ? "on" : ""} onClick={() => setFilter(id)}>{l} <span>{n}</span></button> : null;
        })}
      </div>

      {open.length ? (
        <div className="tgroups">
          {groups.map(([g, list]) => list.length ? (
            <section key={g} className={`card tgroup ${g === "Overdue" ? "over" : ""}`}>
              <h2>{g}<span>{list.length}</span></h2>
              {sortTodos(list).map(([id, n]) => <TodoRow key={id} id={id} n={n} />)}
            </section>
          ) : null)}
        </div>
      ) : (
        <div className="card tempty"><div className="tbig">✓</div><Empty>{all.length ? "Nothing open here. Enjoy it." : "Nothing on the list yet. Type above and press Add."}</Empty></div>
      )}

      {done.length > 0 && (
        <section className="card tgroup donegrp">
          <div className="ch"><button className="ghost" onClick={() => setShowDone(!showDone)}>{showDone ? "Hide" : "Show"} done ({done.length})</button>
            {showDone && <button className="ghost" style={{ color: "var(--rose)" }} onClick={() => done.forEach(([id]) => remove("todos", id))}>Clear done</button>}</div>
          {showDone && done.map(([id, n]) => <TodoRow key={id} id={id} n={n} />)}
        </section>
      )}
    </>
  );
}

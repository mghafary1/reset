// Money: a monthly budget, what you spend by category, and savings goals.
import { useState } from "react";
import { useStore, update, remove, live, setting, setSetting, toast, buzz } from "../lib/store.js";
import { todayK, monthK, monthName, addMonth, nid, short } from "../lib/dates.js";
import { Card, Ring, Icon, Empty, Field, money, num, Sheet, CountUp } from "../ui.jsx";

const CATS = ["Food", "Groceries", "Gas", "Bills", "Rent", "Shopping", "Fun", "Family", "Other"];

function Spend({ mk }) {
  const [amt, setAmt] = useState(""); const [cat, setCat] = useState("Food"); const [note, setNote] = useState(""); const [date, setDate] = useState(todayK());
  const add = (e) => {
    e.preventDefault(); const a = num(amt); if (!a) return toast("Type an amount first.");
    update("spend", nid(), (x) => Object.assign(x, { amt: a, cat, note: note.trim(), date })); buzz(12);
    setAmt(""); setNote(""); toast(`${money(a, true)} on ${cat}`);
  };
  return (
    <Card label="Log spending" icon="plus" span={5} delay={60}>
      <form onSubmit={add} className="stack">
        <div className="amt"><span>$</span><input inputMode="decimal" placeholder="0" value={amt} onChange={(e) => setAmt(e.target.value)} aria-label="Amount" /></div>
        <div className="row wrap gap6">{CATS.map((c) => <button type="button" key={c} className={`chip ${cat === c ? "on" : ""}`} onClick={() => { buzz(); setCat(c); }}>{c}</button>)}</div>
        <div className="g2"><Field label="Note"><input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional" /></Field><Field label="Date"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field></div>
        <button className="btn full">Add</button>
      </form>
    </Card>
  );
}

function Savings() {
  const { L } = useStore(); const gs = live(L, "savings").sort((a, b) => (a[1].created || 0) - (b[1].created || 0));
  const [sheet, setSheet] = useState(false); const [f, setF] = useState({ name: "", target: "" });
  const [step, setStep] = useState({});
  const move = (id, sign) => { const a = num(step[id]); if (!a) return toast("Type an amount to add or take out."); update("savings", id, (x) => { x.saved = Math.max(0, (Number(x.saved) || 0) + sign * a); }); buzz(12); setStep({ ...step, [id]: "" }); };
  return (
    <Card label="Savings goals" icon="target" span={12} delay={200} right={<button className="pill acc" onClick={() => setSheet(true)}><Icon n="plus" s={12} w={2.6} /> Goal</button>}>
      {gs.length ? <div className="sgrid">{gs.map(([id, g], i) => { const t = Number(g.target) || 0, s = Number(g.saved) || 0, v = t ? s / t : 0; return (
        <div className="sgoal" key={id} style={{ "--d": i * 60 + "ms" }}>
          <Ring v={v} size={74} stroke={7} color={v >= 1 ? "var(--ok)" : "var(--gold)"}><b>{Math.round(v * 100)}%</b></Ring>
          <div className="sgi">
            <div className="row sp"><b>{g.name}</b><button className="ib sm" aria-label={`Remove ${g.name}`} onClick={() => confirm(`Remove "${g.name}"?`) && remove("savings", id)}><Icon n="x" s={13} /></button></div>
            <span className="mute small">{money(s)} of {t ? money(t) : "no target"}{t > s ? ` · ${money(t - s)} to go` : t ? " · reached" : ""}</span>
            <div className="sstep"><button className="rb" onClick={() => move(id, -1)} aria-label="Take out"><Icon n="minus" s={14} w={2.4} /></button><input inputMode="decimal" placeholder="Amount" value={step[id] || ""} onChange={(e) => setStep({ ...step, [id]: e.target.value })} /><button className="rb acc" onClick={() => move(id, 1)} aria-label="Add"><Icon n="plus" s={14} w={2.4} /></button></div>
          </div>
        </div>); })}</div> : <Empty icon="target" action={<button className="btn sm" onClick={() => setSheet(true)}>Add a savings goal</button>}>Name something you're saving for and the amount, then add to it as you go.</Empty>}
      <Sheet open={sheet} onClose={() => setSheet(false)} title="New savings goal">
        <form className="stack" onSubmit={(e) => { e.preventDefault(); if (!f.name.trim()) return; update("savings", nid(), (x) => Object.assign(x, { name: f.name.trim(), target: num(f.target), saved: 0, created: Date.now() })); setF({ name: "", target: "" }); setSheet(false); toast("Goal added"); }}>
          <Field label="What for"><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Emergency fund, car, trip…" /></Field>
          <Field label="Target amount ($)"><input inputMode="decimal" value={f.target} onChange={(e) => setF({ ...f, target: e.target.value })} /></Field>
          <button className="btn full">Save goal</button>
        </form>
      </Sheet>
    </Card>
  );
}

export default function Money() {
  const { L } = useStore(); const [mk, setMk] = useState(monthK(todayK()));
  const budget = Number(setting(L, "budget", 0));
  const items = live(L, "spend").filter(([, x]) => (x.date || "").slice(0, 7) === mk).sort((a, b) => (b[1].date || "").localeCompare(a[1].date || "") || (b[1].upd || 0) - (a[1].upd || 0));
  const spent = items.reduce((a, [, x]) => a + (Number(x.amt) || 0), 0);
  const byCat = CATS.map((c) => [c, items.filter(([, x]) => x.cat === c).reduce((a, [, x]) => a + (Number(x.amt) || 0), 0)]).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const top = byCat.length ? byCat[0][1] : 0; const [edit, setEdit] = useState(false); const [bv, setBv] = useState("");
  const over = budget && spent > budget;
  return (
    <div className="grid">
      <Card className="hero s7" delay={0}>
        <Ring v={budget ? spent / budget : 0} size={128} stroke={10} color={over ? "var(--bad)" : "var(--acc)"}>
          <b className="big">{budget ? <CountUp to={Math.round(Math.min(999, (spent / budget) * 100))} /> : "–"}{budget ? <small>%</small> : null}</b><span>of budget</span>
        </Ring>
        <div className="herot">
          <div className="mnav"><button className="ib sm" onClick={() => setMk(addMonth(mk, -1))} aria-label="Previous month"><Icon n="back" s={14} /></button><span className="lbl">{monthName(mk)}</span><button className="ib sm" onClick={() => setMk(addMonth(mk, 1))} aria-label="Next month"><Icon n="arrow" s={14} /></button></div>
          <h2 className="num">{budget ? money(budget - spent) : money(spent)}</h2>
          <span className="mute">{budget ? (over ? "over budget" : "left to spend") : "spent so far"}</span>
          {edit ? <form className="row gap6 mt8" onSubmit={(e) => { e.preventDefault(); setSetting("budget", num(bv)); setEdit(false); toast("Budget saved"); }}><input className="sm" inputMode="decimal" autoFocus value={bv} onChange={(e) => setBv(e.target.value)} placeholder="Monthly budget" /><button className="btn sm">Save</button></form>
            : <button className="pill mt8" onClick={() => { setBv(budget ? String(budget) : ""); setEdit(true); }}>{budget ? `Budget ${money(budget)} · change` : "Set a monthly budget"}</button>}
        </div>
      </Card>
      <Spend mk={mk} />
      <Card label="Where it went" icon="chart" span={6} delay={120}>
        {byCat.length ? <div className="cats">{byCat.map(([c, v], i) => <div className="cat" key={c}><div className="row sp"><span>{c}</span><b>{money(v)}</b></div><div className="track"><i style={{ width: (v / top) * 100 + "%", "--i": i }} /></div></div>)}</div> : <Empty icon="chart">Nothing logged for {monthName(mk)} yet.</Empty>}
      </Card>
      <Card label="Recent" icon="wallet" span={6} delay={160}>
        {items.length ? <ul className="list">{items.slice(0, 12).map(([id, x]) => <li key={id}><div><b>{x.note || x.cat}</b><span className="faint small">{x.cat} · {short(x.date)}</span></div><b className="num">{money(x.amt, true)}</b><button className="ib sm" aria-label="Delete" onClick={() => { remove("spend", id); toast("Removed"); }}><Icon n="x" s={13} /></button></li>)}</ul> : <Empty icon="wallet">Your spending shows up here as you log it.</Empty>}
      </Card>
      <Savings />
    </div>
  );
}

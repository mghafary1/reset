// Trading: a daily loss check, your rules before a session, the trade journal (shared with Reset) and backtest notes.
import { useState } from "react";
import { useStore, update, remove, live, get, setting, setSetting, rUpdate, toast, buzz } from "../lib/store.js";
import { todayK, nid, short } from "../lib/dates.js";
import { Card, Ring, Icon, Empty, Field, AddRow, Check, Sheet, money, num, Seg } from "../ui.jsx";

function LossCheck({ k }) {
  const { L } = useStore(); const limit = Number(setting(L, "dailyLoss", 0));
  const p = get(L, "pnl", k) || {}; const es = p.entries || []; const net = es.reduce((a, x) => a + (Number(x.amt) || 0), 0);
  const used = limit && net < 0 ? -net / limit : 0; const hit = limit && net <= -limit; const close = !hit && used >= 0.75;
  const [amt, setAmt] = useState(""); const [lv, setLv] = useState("");
  const log = (sign) => { const a = num(amt); if (!a) return toast("Type the result first."); update("pnl", k, (x) => { x.entries = [...(x.entries || []), { id: nid(), amt: sign * Math.abs(a), t: new Date().toTimeString().slice(0, 5) }]; }); setAmt(""); buzz(14); };
  const state = !limit ? ["Set your limit", "Pick the most you'll lose in a day. Compass tells you when to stop.", ""] : hit ? ["Done for today", "You hit your daily loss limit. Close the charts and walk away.", "bad"] : close ? ["Getting close", `${money(limit + net)} of room left. Only A+ setups.`, "warn"] : ["Clear to trade", es.length ? `${money(limit + net)} of room before your limit.` : "Follow your rules. Log each result here.", "ok"];
  return (
    <Card className={`hero s7 loss ${state[2]}`} delay={0}>
      <Ring v={used} size={128} stroke={10} color={hit ? "var(--bad)" : close ? "var(--warn)" : "var(--ok)"}><b className="big num">{money(net)}</b><span>today</span></Ring>
      <div className="herot">
        <span className="lbl"><i className="lic"><Icon n="shield" s={13} w={2} /></i>Daily loss check</span>
        <h2>{state[0]}</h2><p className="mute">{state[1]}</p>
        {limit ? <>
          <div className="pnl"><button className="rb bad" onClick={() => log(-1)} aria-label="Log a loss"><Icon n="minus" s={16} w={2.4} /></button><input inputMode="decimal" placeholder="Result $" value={amt} onChange={(e) => setAmt(e.target.value)} /><button className="rb okb" onClick={() => log(1)} aria-label="Log a win"><Icon n="plus" s={16} w={2.4} /></button></div>
          {es.length > 0 && <div className="row wrap gap6 mt8">{es.map((x) => <span key={x.id} className={`chip sm ${x.amt < 0 ? "neg" : "pos"}`}>{x.t} {money(x.amt)}<button aria-label="Remove" onClick={() => update("pnl", k, (y) => { y.entries = y.entries.filter((z) => z.id !== x.id); })}>×</button></span>)}</div>}
          <button className="ghost sm mt8" onClick={() => { setLv(String(limit)); setSetting("dailyLoss", 0); }}>Daily limit {money(limit)} · change</button>
        </> : <form className="row gap6 mt8" onSubmit={(e) => { e.preventDefault(); const v = num(lv); if (!v) return; setSetting("dailyLoss", Math.abs(v)); toast("Limit saved"); }}><input className="sm" inputMode="decimal" placeholder="Daily loss limit $" value={lv} onChange={(e) => setLv(e.target.value)} /><button className="btn sm">Save</button></form>}
      </div>
    </Card>
  );
}

function Rules({ k }) {
  const { L } = useStore(); const rs = live(L, "rules").sort((a, b) => (a[1].order || 0) - (b[1].order || 0));
  const ticks = get(L, "ruleTicks", k) || {}; const n = rs.filter(([id]) => ticks[id]).length; const ready = rs.length && n === rs.length;
  return (
    <Card label="Before a session" icon="shield" span={5} delay={60} right={rs.length > 0 && <span className={`pill sm ${ready ? "ok" : ""}`}>{ready ? "Ready" : `${n}/${rs.length}`}</span>}>
      {rs.length ? <div className="rules">{rs.map(([id, r]) => (
        <div className="rrow" key={id}><Check on={!!ticks[id]} label={r.text} strike={false} onChange={(v) => update("ruleTicks", k, (x) => { x[id] = v; })} /><button className="ib sm" aria-label="Remove rule" onClick={() => remove("rules", id)}><Icon n="x" s={12} /></button></div>
      ))}</div> : <p className="faint small">Write your trading rules once. Tick through them before every session.</p>}
      <AddRow placeholder="Add a rule, like: no trade before the 9:30 open" onAdd={(v) => update("rules", nid(), (x) => Object.assign(x, { text: v, order: Date.now() }))} />
    </Card>
  );
}

function Journal() {
  const { R } = useStore(); const [open, setOpen] = useState(false);
  const ts = Object.entries(R.trades || {}).filter(([, t]) => t && !t.del).sort((a, b) => (b[1].date || "").localeCompare(a[1].date || ""));
  const fol = ts.filter(([, t]) => t.followed === "Yes").length, pts = ts.reduce((a, [, t]) => a + (Number(t.result) || 0), 0);
  const blank = { date: todayK(), kind: "Backtest", session: "NY", dir: "Long", setup: "", result: "", followed: "Yes", feel: "", link: "", notes: "" };
  const [f, setF] = useState(blank); const s = (x) => (e) => setF({ ...f, [x]: e.target.value });
  return (
    <Card label="Trade journal" icon="chart" span={7} delay={120} right={<button className="pill acc" onClick={() => setOpen(true)}><Icon n="plus" s={12} w={2.6} /> Trade</button>}>
      <div className="minis"><div><b className="num">{ts.length}</b><span>logged</span></div><div><b className="num">{ts.length ? Math.round((fol / ts.length) * 100) + "%" : "–"}</b><span>followed plan</span></div><div><b className="num">{ts.length ? (pts > 0 ? "+" : "") + Math.round(pts * 100) / 100 : "–"}</b><span>net points</span></div></div>
      {ts.length ? <ul className="list">{ts.slice(0, 8).map(([id, t]) => <li key={id}><div><b>{t.kind} · {t.session} {t.dir}</b><span className="faint small">{short(t.date)}{t.setup ? " · " + t.setup : ""}</span></div><span className={`pill sm ${t.followed === "No" ? "badp" : ""}`}>{t.followed === "No" ? "Plan broken" : "Plan kept"}</span><b className="num">{t.result !== "" && t.result != null ? t.result + " pts" : ""}</b></li>)}</ul>
        : <Empty icon="chart">No trades logged yet. Backtests and sim trades go here, and they're shared with Reset.</Empty>}
      <Sheet open={open} onClose={() => setOpen(false)} title="Log a trade">
        <form className="stack" onSubmit={(e) => { e.preventDefault(); if (rUpdate("trades", nid(), (t) => Object.assign(t, f))) { toast("Trade saved"); setF({ ...blank, kind: f.kind, session: f.session }); setOpen(false); } }}>
          <div className="g2"><Field label="Date"><input type="date" value={f.date} onChange={s("date")} /></Field><Field label="Type"><select value={f.kind} onChange={s("kind")}><option>Backtest</option><option>Sim</option></select></Field></div>
          <Seg value={f.session} onChange={(v) => setF({ ...f, session: v })} options={["Asia", "London", "NY"]} />
          <Seg value={f.dir} onChange={(v) => setF({ ...f, dir: v })} options={["Long", "Short"]} />
          <Field label="Setup and entry reason"><input value={f.setup} onChange={s("setup")} /></Field>
          <div className="g2"><Field label="Result (pts)"><input type="number" step="any" inputMode="decimal" value={f.result} onChange={s("result")} /></Field><Field label="Followed the plan?"><select value={f.followed} onChange={s("followed")}><option>Yes</option><option>No</option></select></Field></div>
          <Field label="How I felt before entering"><input value={f.feel} onChange={s("feel")} /></Field>
          <Field label="Notes"><textarea value={f.notes} onChange={s("notes")} /></Field>
          <button className="btn full">Save trade</button>
        </form>
      </Sheet>
    </Card>
  );
}

function Notes() {
  const { L, R } = useStore(); const ns = live(L, "btnotes").sort((a, b) => (b[1].created || 0) - (a[1].created || 0));
  const study = Object.values(R.notes || {}).filter((n) => n && !n.del).length;
  return (
    <Card label="Backtest notes" icon="note" span={5} delay={180} right={study > 0 && <a className="faint small" href="../#notes">{study} study note{study === 1 ? "" : "s"} in Reset</a>}>
      <AddRow placeholder="What did the backtest show?" onAdd={(v) => update("btnotes", nid(), (x) => Object.assign(x, { text: v, date: todayK(), created: Date.now() }))} />
      {ns.length ? <ul className="lines">{ns.slice(0, 8).map(([id, n]) => <li key={id}><b>{short(n.date)}</b><span>{n.text}</span><button className="ib sm" aria-label="Remove" onClick={() => remove("btnotes", id)}><Icon n="x" s={12} /></button></li>)}</ul> : <p className="faint small">Quick notes from replay and backtesting. One line each.</p>}
    </Card>
  );
}

export default function Trading() {
  const k = todayK();
  return <div className="grid"><LossCheck k={k} /><Rules k={k} /><Journal /><Notes /></div>;
}

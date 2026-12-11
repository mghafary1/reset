import { useState } from "react";
import { useStore, live, update, remove } from "../lib/store.js";
import { nid, todayK } from "../lib/dates.js";
import { Card, PageHead, Stats, Field, Empty, DeleteButton, toast } from "../ui/ui.jsx";

const NEW = () => ({ date: todayK(), kind: "Backtest", session: "NY", dir: "Long", setup: "", result: "", followed: "Yes", feel: "", link: "", notes: "" });

export default function Trading() {
  const { S } = useStore();
  const [f, setF] = useState(NEW);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const ts = live(S, "trades").sort((a, b) => (b[1].date || "").localeCompare(a[1].date || ""));
  const fol = ts.filter(([, t]) => t.followed === "Yes").length, pts = ts.reduce((a, [, t]) => a + (Number(t.result) || 0), 0), bt = ts.filter(([, t]) => t.kind === "Backtest").length;
  const save = (e) => { e.preventDefault(); update("trades", nid(), (t) => Object.assign(t, f)); setF({ ...NEW(), kind: f.kind, session: f.session, setup: f.setup }); toast("Trade saved"); };
  return (
    <>
      <PageHead hand="One model · sim and backtest only" title="Trading journal" />
      <div className="grid">
        <Card span={12}><Stats items={[[ts.length, `Logged · ${bt} backtests`], [ts.length ? Math.round((fol / ts.length) * 100) + "%" : "–", "Followed the plan"], [(pts > 0 ? "+" : "") + Math.round(pts * 100) / 100, "Net points"]]} /></Card>
        <form className="card s5 g2" onSubmit={save} style={{ alignContent: "start" }}>
          <h2 className="full">Log a trade</h2>
          <Field label="Date"><input type="date" value={f.date} onChange={set("date")} /></Field>
          <Field label="Type"><select value={f.kind} onChange={set("kind")}><option>Backtest</option><option>Sim</option></select></Field>
          <Field label="Session"><select value={f.session} onChange={set("session")}><option>Asia</option><option>London</option><option>NY</option></select></Field>
          <Field label="Direction"><select value={f.dir} onChange={set("dir")}><option>Long</option><option>Short</option></select></Field>
          <Field label="Setup and entry reason" full><input value={f.setup} onChange={set("setup")} /></Field>
          <Field label="Result (pts)"><input type="number" step="any" inputMode="decimal" value={f.result} onChange={set("result")} /></Field>
          <Field label="Followed the plan?"><select value={f.followed} onChange={set("followed")}><option>Yes</option><option>No</option></select></Field>
          <Field label="How I felt before entering" full><input value={f.feel} onChange={set("feel")} /></Field>
          <Field label="Chart link" full><input type="url" placeholder="https://" value={f.link} onChange={set("link")} /></Field>
          <Field label="Notes" full><textarea value={f.notes} onChange={set("notes")} /></Field>
          <button className="btn full">Save trade</button>
        </form>
        <Card title="History" span={7}>
          {ts.length ? ts.map(([id, t]) => (
            <div className="ent" key={id}>
              <div className="row sp"><h3>{t.date} · {t.kind} · {t.session} {t.dir}</h3><b className="serif">{t.result !== "" && t.result != null ? t.result + " pts" : ""}</b></div>
              {t.setup && <p className="mute">{t.setup}</p>}{t.feel && <p className="mute">Felt: {t.feel}</p>}{t.notes && <p>{t.notes}</p>}
              <div className="row"><span className={`pill ${t.followed === "No" ? "bad" : ""}`}>Plan {t.followed === "Yes" ? "followed" : "broken"}</span>{/^https:\/\//.test(t.link || "") && <a href={t.link} target="_blank" rel="noopener noreferrer">Chart</a>}<span style={{ marginLeft: "auto" }}><DeleteButton onDelete={() => remove("trades", id)} /></span></div>
            </div>
          )) : <Empty>No trades logged yet. The first backtest goes here.</Empty>}
        </Card>
      </div>
    </>
  );
}

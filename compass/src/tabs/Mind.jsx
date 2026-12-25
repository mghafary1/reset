// Mind: one line a day plus Reset's nightly journal, your reading (from Reset) and a weekly look back.
import { useState } from "react";
import { useStore, update, get, live, rDay, rDone, TOTAL } from "../lib/store.js";
import { todayK, add, weekOf, monday, nice, short, dow, resetDay, RESET_DAYS } from "../lib/dates.js";
import { Card, Seg, Empty, BufInput, Icon } from "../ui.jsx";
import { OneLine } from "./Today.jsx";

function Journal() {
  const { R } = useStore();
  const ks = Object.keys(R.days || {}).filter((k) => { const d = R.days[k]; const j = (d && !d.del && d.journal) || {}; return j.good || j.hard || j.win; }).sort().reverse().slice(0, 8);
  return (
    <>
      <OneLine k={todayK()} span={5} delay={40} />
      <Card label="Nightly journal" icon="moon" span={7} delay={100} right={<a className="faint small" href="../#tonight">write in Reset</a>}>
        {ks.length ? <div className="jents">{ks.map((k) => { const j = R.days[k].journal; return (
          <div className="jent" key={k}><span className="lbl sm">{nice(k)}</span>{j.good && <p>{j.good}</p>}{j.win && <p><b>Win:</b> {j.win}</p>}{j.hard && <p className="mute"><b>Hard:</b> {j.hard}</p>}</div>); })}</div>
          : <Empty icon="moon">Entries from Reset's Tonight page show up here.</Empty>}
      </Card>
    </>
  );
}

function Reading() {
  const { R } = useStore(); const t = todayK();
  const bs = Object.entries(R.books || {}).filter(([, b]) => b && !b.del && b.title);
  const g = (s) => bs.filter(([, b]) => b.status === s);
  const pages = (ks) => ks.reduce((a, k) => a + (Number(rDay(R, k).pages) || 0), 0);
  const week = pages(weekOf(t)); const all = Object.keys(R.days || {}).reduce((a, k) => a + (Number(rDay(R, k).pages) || 0), 0);
  return (
    <>
      <Card label="Reading now" icon="book" span={7} delay={40} right={<a className="faint small" href="../#read">open the reader</a>}>
        {g("Reading").length ? <div className="books">{g("Reading").map(([id, b]) => (
          <div className="bk" key={id}><div className="bcov"><b>{b.title}</b></div><div className="bki"><b>{b.title}</b><span className="mute small">{b.author}</span><div className="track mt8"><i style={{ width: Math.round((b.pct || 0) * 100) + "%" }} /></div><span className="faint small">{Math.round((b.pct || 0) * 100)}% read</span></div></div>))}</div>
          : <Empty icon="book">Nothing marked as reading in Reset right now.</Empty>}
      </Card>
      <Card label="Pages" icon="spark" span={5} delay={100}>
        <div className="minis"><div><b className="num">{week}</b><span>this week</span></div><div><b className="num">{all}</b><span>logged</span></div><div><b className="num">{g("Finished").length}</b><span>finished</span></div></div>
        {g("Up next").length > 0 && <><span className="lbl sm mt12">Up next</span><ul className="plain">{g("Up next").map(([id, b]) => <li key={id}>{b.title}<span className="faint"> · {b.author}</span></li>)}</ul></>}
      </Card>
    </>
  );
}

function LookBack() {
  const { L, R } = useStore(); const [w, setW] = useState(monday(todayK()));
  const days = weekOf(w); const t = todayK(); const r = get(L, "reviews", w) || {};
  const inW = (k) => k >= days[0] && k <= days[6];
  const kept = days.filter((k) => resetDay(k) >= 1 && resetDay(k) <= RESET_DAYS && rDone(R, k) >= TOTAL).length;
  const gym = days.filter((k) => rDay(R, k).checks.gym).length;
  const pages = days.reduce((a, k) => a + (Number(rDay(R, k).pages) || 0), 0);
  const apps = Object.values(R.jobs || {}).filter((j) => j && !j.del && j.date && inW(j.date) && j.status !== "Saved").length;
  const trades = Object.values(R.trades || {}).filter((x) => x && !x.del && x.date && inW(x.date)).length;
  const moods = days.map((k) => (get(L, "checkins", k) || {}).mood).filter(Boolean);
  const lines = days.filter((k) => (get(L, "lines", k) || {}).text).length;
  const stats = [[gym, "gym days"], [pages, "pages"], [apps, "applications"], [trades, "trades logged"], [lines, "one-lines"], [moods.length ? (moods.reduce((a, b) => a + b, 0) / moods.length).toFixed(1) : "–", "avg mood /5"]];
  if (days.some((k) => resetDay(k) >= 1 && resetDay(k) <= RESET_DAYS)) stats.unshift([kept, "Reset days kept"]);
  const set = (f) => (v) => update("reviews", w, (x) => { x[f] = v; });
  return (
    <>
      <Card label="The week in numbers" icon="chart" span={12} delay={40} right={<div className="mnav"><button className="ib sm" onClick={() => setW(add(w, -7))} aria-label="Previous week"><Icon n="back" s={14} /></button><span className="small">{short(days[0])} – {short(days[6])}</span><button className="ib sm" disabled={add(w, 7) > t} onClick={() => setW(add(w, 7))} aria-label="Next week"><Icon n="arrow" s={14} /></button></div>}>
        <div className="wnums">{stats.map(([v, l], i) => <div key={l} style={{ "--i": i }}><b className="num">{v}</b><span>{l}</span></div>)}</div>
      </Card>
      <Card label="Look back" icon="pen" span={12} delay={100}>
        <div className="g3">
          <label className="fld"><span>What went well</span><BufInput area value={r.good || ""} onSave={set("good")} rows={3} /></label>
          <label className="fld"><span>What was hard</span><BufInput area value={r.hard || ""} onSave={set("hard")} rows={3} /></label>
          <label className="fld"><span>One thing to change next week</span><BufInput area value={r.change || ""} onSave={set("change")} rows={3} /></label>
        </div>
      </Card>
    </>
  );
}

export default function Mind() {
  const [v, setV] = useState("journal");
  return (
    <div className="grid">
      <div className="s12 segw"><Seg value={v} onChange={setV} options={[["journal", "Journal"], ["reading", "Reading"], ["week", "Look back"]]} /></div>
      {v === "journal" ? <Journal /> : v === "reading" ? <Reading /> : <LookBack />}
    </div>
  );
}

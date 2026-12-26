import { useState } from "react";
import { useStore, getDay, updateDay, settings } from "../lib/store.js";
import { hhmm } from "../lib/dates.js";
import { usePrayerTimes } from "../lib/prayer.js";
import { Card, PageHead, DayNav, Top3, Minimums, Field, toast, TimePick } from "../ui/ui.jsx";
import { PrayerCard } from "./home.jsx";

function Cravings({ k }) {
  const { S } = useStore(); const d = getDay(S, k);
  const [s, setS] = useState("5"); const [trig, setTrig] = useState("");
  const log = () => { updateDay(k, (x) => { x.cravings = [...(x.cravings || []), { t: hhmm(), s, trig: trig.trim() }]; }); setTrig(""); toast("Logged. Ride it out."); };
  return (
    <>
      <div className="crave">
        <select value={s} onChange={(e) => setS(e.target.value)} aria-label="Strength 1 to 10">{Array.from({ length: 10 }, (_, i) => <option key={i} value={i + 1}>{i + 1}/10</option>)}</select>
        <input value={trig} onChange={(e) => setTrig(e.target.value)} placeholder="What set it off?" onKeyDown={(e) => e.key === "Enter" && log()} />
        <button className="btn ember" onClick={log}>Log</button>
      </div>
      <div>{d.cravings.length ? d.cravings.map((c, i) => (
        <span className="chip" key={i}>{c.t} · {c.s}/10{c.trig ? " · " + c.trig : ""}<button aria-label="Remove" onClick={() => updateDay(k, (x) => { x.cravings = x.cravings.filter((_, j) => j !== i); })}>×</button></span>
      )) : <p className="mute" style={{ margin: "12px 0 0" }}>None logged. Each one passes.</p>}</div>
    </>
  );
}

function DayLog({ k }) {
  const { S } = useStore(); const d = getDay(S, k);
  const set = (f) => (e) => updateDay(k, (x) => { x[f] = e.target.value; });
  return (
    <div className="g2">
      <Field label="Bed time"><TimePick label="Bed time" value={d.bed || ""} onChange={(v) => set("bed")({ target: { value: v } })} /></Field>
      <Field label="Wake time"><TimePick label="Wake time" value={d.wake || ""} onChange={(v) => set("wake")({ target: { value: v } })} /></Field>
      <Field label="Pages read"><input type="number" inputMode="numeric" min="0" value={d.pages || ""} onChange={set("pages")} /></Field>
      <Field label="Saved, no delivery ($)"><input type="number" inputMode="decimal" min="0" value={d.money || ""} onChange={set("money")} /></Field>
    </div>
  );
}

export default function Today({ sel, setSel }) {
  const { S } = useStore(); const { times } = usePrayerTimes(settings(S).prayer, sel);
  return (
    <>
      <PageHead hand="One day at a time" title="Today" />
      <DayNav sel={sel} setSel={setSel} />
      <div className="grid">
        <div className="s7 stackcol">
          <Card title="Top 3"><Top3 k={sel} /></Card>
          <Card title="Minimums"><Minimums k={sel} /></Card>
          <PrayerCard k={sel} />
        </div>
        <div className="s5 stackcol">
          <Card title="Cravings"><Cravings k={sel} /></Card>
          <Card title="Log"><DayLog k={sel} /></Card>
        </div>
      </div>
    </>
  );
}

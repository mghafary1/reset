import { useStore, getDay, updateDay } from "../lib/store.js";
import { add, nice } from "../lib/dates.js";
import { Card, PageHead, DayNav, Top3, Field } from "../ui/ui.jsx";

export default function Tonight({ sel, setSel }) {
  const { S } = useStore(); const d = getDay(S, sel), t = add(sel, 1), n = getDay(S, t);
  const j = (f) => (e) => updateDay(sel, (x) => { x.journal = { ...(x.journal || {}), [f]: e.target.value }; });
  return (
    <>
      <PageHead hand="Close the book on today" title="Tonight" />
      <DayNav sel={sel} setSel={setSel} />
      <div className="grid">
        <Card title={`Close out ${nice(sel)}`} span={6} className="page">
          <Field label="How did today go?"><textarea value={d.journal.good || ""} onChange={j("good")} /></Field>
          <Field label="What was hard?"><textarea value={d.journal.hard || ""} onChange={j("hard")} /></Field>
          <Field label="One win"><input value={d.journal.win || ""} onChange={j("win")} /></Field>
        </Card>
        <Card title={`Plan ${nice(t)}`} span={6}>
          <p className="mute" style={{ marginTop: 0 }}>Gym at 6:00. What three things make tomorrow a good day?</p>
          <Top3 k={t} />
          <Field label="Evening plan, for the craving window"><input value={n.evening || ""} onChange={(e) => updateDay(t, (x) => { x.evening = e.target.value; })} /></Field>
        </Card>
      </div>
    </>
  );
}

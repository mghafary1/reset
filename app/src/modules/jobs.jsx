import { useState } from "react";
import { useStore, live, update, remove } from "../lib/store.js";
import { nid, todayK, nice } from "../lib/dates.js";
import { Card, PageHead, Stats, Field, Empty, DeleteButton, toast } from "../ui/ui.jsx";

const STATUS = ["Saved", "Applied", "Interview", "Offer", "Rejected"];
const NEW = () => ({ company: "", role: "", date: todayK(), status: "Applied", follow: "", link: "", notes: "" });

export default function Jobs() {
  const { S } = useStore(); const t = todayK();
  const [f, setF] = useState(NEW); const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const js = live(S, "jobs").sort((a, b) => (b[1].date || "").localeCompare(a[1].date || ""));
  const c = (s) => js.filter(([, j]) => j.status === s).length;
  const isDue = (j) => j.follow && j.follow <= t && ["Applied", "Interview"].includes(j.status);
  const save = (e) => { e.preventDefault(); update("jobs", nid(), (j) => Object.assign(j, f)); setF(NEW()); toast("Application saved"); };
  return (
    <>
      <PageHead hand="Keep Walmart until an offer is signed" title="Job tracker" />
      <div className="grid">
        <Card span={12}><Stats items={[[js.length - c("Saved"), "Applied"], [c("Interview"), "Interviews"], [js.filter(([, j]) => isDue(j)).length, "Follow-ups due"]]} /></Card>
        <form className="card s5 g2" onSubmit={save} style={{ alignContent: "start" }}>
          <h2 className="full">Add an application</h2>
          <Field label="Company"><input required value={f.company} onChange={set("company")} /></Field>
          <Field label="Role"><input required value={f.role} onChange={set("role")} /></Field>
          <Field label="Date applied"><input type="date" value={f.date} onChange={set("date")} /></Field>
          <Field label="Status"><select value={f.status} onChange={set("status")}>{STATUS.map((s) => <option key={s}>{s}</option>)}</select></Field>
          <Field label="Follow up on"><input type="date" value={f.follow} onChange={set("follow")} /></Field>
          <Field label="Link"><input type="url" placeholder="https://" value={f.link} onChange={set("link")} /></Field>
          <Field label="Notes" full><input value={f.notes} onChange={set("notes")} /></Field>
          <button className="btn full">Save</button>
        </form>
        <Card title="Applications" span={7}>
          {js.length ? js.map(([id, j]) => (
            <div className="ent" key={id}>
              <div className="row sp"><div><h3>{j.role}</h3><div className="mute">{j.company} · {j.date}</div></div>
                <select className="sel-sm" value={j.status} onChange={(e) => update("jobs", id, (x) => { x.status = e.target.value; })} aria-label="Status">{STATUS.map((s) => <option key={s}>{s}</option>)}</select></div>
              {j.follow && <div className={isDue(j) ? "due" : "mute"}>Follow up {nice(j.follow)}</div>}{j.notes && <p>{j.notes}</p>}
              <div className="row">{/^https:\/\//.test(j.link || "") && <a href={j.link} target="_blank" rel="noopener noreferrer">Posting</a>}<span style={{ marginLeft: "auto" }}><DeleteButton onDelete={() => remove("jobs", id)} /></span></div>
            </div>
          )) : <Empty>No applications yet.</Empty>}
        </Card>
      </div>
    </>
  );
}

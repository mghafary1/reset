// Career: your job applications (the same list as Reset's job tracker), follow-ups and interviews.
import { useState } from "react";
import { useStore, update, remove, live, rUpdate, rRemove, toast, buzz } from "../store.js";
import { todayK, add, nid, nice, short, diff } from "../dates.js";
import { Card, Icon, Empty, Field, Seg, Sheet, CountUp } from "../ui.jsx";
import { TimePick } from "../../ui/ui.jsx";

const STATUS = ["Saved", "Applied", "Interview", "Offer", "Rejected"];
const KINDS = ["Phone", "Video", "On-site"];
const rJobs = (R) => Object.entries(R.jobs || {}).filter(([, j]) => j && !j.del && (j.role || j.company));

function AddJob({ open, onClose }) {
  const blank = { company: "", role: "", date: todayK(), status: "Applied", follow: add(todayK(), 7), link: "", notes: "" };
  const [f, setF] = useState(blank); const s = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <Sheet open={open} onClose={onClose} title="Add an application">
      <form className="stack" onSubmit={(e) => { e.preventDefault(); if (rUpdate("jobs", nid(), (j) => Object.assign(j, f))) { toast("Saved, and it's in Reset too"); setF(blank); onClose(); } }}>
        <div className="g2"><Field label="Company"><input required value={f.company} onChange={s("company")} /></Field><Field label="Role"><input required value={f.role} onChange={s("role")} /></Field></div>
        <div className="g2"><Field label="Date applied"><input type="date" value={f.date} onChange={s("date")} /></Field><Field label="Status"><select value={f.status} onChange={s("status")}>{STATUS.map((x) => <option key={x}>{x}</option>)}</select></Field></div>
        <div className="g2"><Field label="Follow up on"><input type="date" value={f.follow} onChange={s("follow")} /></Field><Field label="Link"><input type="url" placeholder="https://" value={f.link} onChange={s("link")} /></Field></div>
        <Field label="Notes"><input value={f.notes} onChange={s("notes")} /></Field>
        <button className="btn full">Save application</button>
      </form>
    </Sheet>
  );
}

function AddInterview({ job, onClose }) {
  const [f, setF] = useState({ date: todayK(), time: "", kind: "Video", notes: "" }); const s = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <Sheet open={!!job} onClose={onClose} title={job ? `Interview · ${job[1].company}` : "Interview"}>
      {job && <form className="stack" onSubmit={(e) => {
        e.preventDefault(); update("interviews", nid(), (x) => Object.assign(x, f, { job: job[0], company: job[1].company, role: job[1].role }));
        if (job[1].status !== "Interview" && job[1].status !== "Offer") rUpdate("jobs", job[0], (j) => { j.status = "Interview"; });
        toast("Interview added. Good luck."); onClose();
      }}>
        <div className="g2"><Field label="Date"><input type="date" required value={f.date} onChange={s("date")} /></Field><Field label="Time"><TimePick label="Time" value={f.time || ""} onChange={(v) => setF({ ...f, time: v })} /></Field></div>
        <Seg value={f.kind} onChange={(v) => setF({ ...f, kind: v })} options={KINDS} />
        <Field label="Notes (who, what to prepare)"><textarea value={f.notes} onChange={s("notes")} /></Field>
        <button className="btn full">Save interview</button>
      </form>}
    </Sheet>
  );
}

export default function Career() {
  const { L, R } = useStore(); const t = todayK();
  const [filter, setFilter] = useState("active"); const [adding, setAdding] = useState(false); const [iv, setIv] = useState(null);
  const js = rJobs(R).sort((a, b) => (b[1].date || "").localeCompare(a[1].date || ""));
  const c = (s) => js.filter(([, j]) => j.status === s).length;
  const due = js.filter(([, j]) => j.follow && j.follow <= t && ["Applied", "Interview"].includes(j.status));
  const ivs = live(L, "interviews").sort((a, b) => (a[1].date + (a[1].time || "")).localeCompare(b[1].date + (b[1].time || "")));
  const next = ivs.filter(([, x]) => x.date >= t);
  const shown = js.filter(([, j]) => filter === "all" || (filter === "active" ? !["Rejected"].includes(j.status) : j.status === "Rejected"));
  const applied = js.length - c("Saved");
  const stages = [["Applied", applied], ["Interview", c("Interview") + c("Offer")], ["Offer", c("Offer")]];
  return (
    <div className="grid">
      <Card className="s12 pipe" label="Pipeline" icon="brief" delay={0} right={<button className="pill acc" onClick={() => setAdding(true)}><Icon n="plus" s={12} w={2.6} /> Application</button>}>
        <div className="stages">{stages.map(([l, v], i) => <div className="stage" key={l} style={{ "--i": i }}><b className="num"><CountUp to={v} /></b><span>{l}</span><div className="track"><i style={{ width: applied ? Math.max(4, (v / applied) * 100) + "%" : "0%" }} /></div></div>)}</div>
      </Card>
      <Card label="Needs you" icon="bolt" span={5} delay={80}>
        {due.length || next.length ? <ul className="list">
          {next.map(([id, x]) => <li key={id} className="hi"><div><b>{x.kind} interview · {x.company}</b><span className="faint small">{nice(x.date)}{x.time ? " · " + x.time : ""} · {diff(t, x.date) === 0 ? "today" : `in ${diff(t, x.date)} day${diff(t, x.date) > 1 ? "s" : ""}`}</span>{x.notes && <span className="small mute">{x.notes}</span>}</div><button className="ib sm" aria-label="Remove interview" onClick={() => remove("interviews", id)}><Icon n="x" s={13} /></button></li>)}
          {due.map(([id, j]) => <li key={id}><div><b>Follow up · {j.company}</b><span className="faint small">{j.role} · was due {short(j.follow)}</span></div><button className="pill sm" onClick={() => { rUpdate("jobs", id, (x) => { x.follow = add(t, 7); }); buzz(); toast("Done. Next check in a week."); }}>Done</button></li>)}
        </ul> : <Empty icon="check">No follow-ups due and no interviews coming up.</Empty>}
      </Card>
      <Card label="Applications" icon="brief" span={7} delay={140} right={<Seg value={filter} onChange={setFilter} options={[["active", "Active"], ["all", "All"], ["closed", "Closed"]]} />}>
        {shown.length ? <div className="jobs">{shown.map(([id, j], i) => (
          <div className="job" key={id} style={{ "--d": Math.min(i, 10) * 30 + "ms" }}>
            <div className="row sp"><div><b>{j.role}</b><span className="mute small">{j.company} · {j.date ? short(j.date) : ""}</span></div>
              <select className={`st st-${(j.status || "").toLowerCase()}`} value={j.status} onChange={(e) => { rUpdate("jobs", id, (x) => { x.status = e.target.value; }); buzz(); }} aria-label="Status">{STATUS.map((s) => <option key={s}>{s}</option>)}</select></div>
            <div className="row wrap gap6 mt8">
              <label className={`pill sm ${j.follow && j.follow <= t ? "warnp" : ""}`}><Icon n="cal" s={12} /> {j.follow ? `Follow up ${short(j.follow)}` : "Set follow-up"}<input type="date" className="hid" value={j.follow || ""} onChange={(e) => rUpdate("jobs", id, (x) => { x.follow = e.target.value; })} /></label>
              <button className="pill sm" onClick={() => setIv([id, j])}><Icon n="plus" s={12} /> Interview</button>
              {/^https:\/\//.test(j.link || "") && <a className="pill sm" href={j.link} target="_blank" rel="noopener noreferrer"><Icon n="link" s={12} /> Posting</a>}
              <button className="ghost sm danger" style={{ marginLeft: "auto" }} onClick={() => { if (confirm(`Delete ${j.role} at ${j.company}?`)) { rRemove("jobs", id); toast("Deleted"); } }}>Delete</button>
            </div>
            {j.notes && <p className="small mute">{j.notes}</p>}
          </div>))}</div> : <Empty icon="brief" action={<button className="btn sm" onClick={() => setAdding(true)}>Add an application</button>}>{js.length ? "Nothing in this view." : "No applications yet. They're shared with Reset's job tracker."}</Empty>}
      </Card>
      <AddJob open={adding} onClose={() => setAdding(false)} />
      <AddInterview job={iv} onClose={() => setIv(null)} />
    </div>
  );
}

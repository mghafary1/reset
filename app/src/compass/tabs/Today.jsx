// Today: what today is about, a quick check-in, one line a day, and tonight's plan for tomorrow.
// The three focus items are Reset's "top 3" for the day, so planning here also counts in Reset.
import { useState } from "react";
import { useStore, update, get, live, rDay, rUpdateDay, rDone, TOTAL, setting, toast, buzz } from "../store.js";
import { todayK, add, nice, dow, hour, weekOf, resetDay, RESET_DAYS, monthK, nid } from "../dates.js";
import { Card, Ring, Check, Dots, Icon, BufInput, AddRow, Empty, Bars, CountUp, money } from "../ui.jsx";
import { go } from "../nav.js";
import { DaySheet as GymSheet } from "./Body.jsx";
import { GROUP_LABEL } from "../../lib/exercises.js";

export const AREAS = [["body", "Body"], ["career", "Career"], ["trading", "Trading"], ["money", "Money"], ["mind", "Mind"], ["people", "People"]];
const MOOD = ["Low", "Meh", "Okay", "Good", "Great"], ENERGY = ["Drained", "Tired", "Steady", "Strong", "Charged"];
const plan = (L, k) => get(L, "plans", k) || {};
const upPlan = (k, fn) => update("plans", k, fn, { direction: "", done: [false, false, false], extras: [], areas: [] });

/** Today's progress: focus items done plus Reset's minimums for the day. */
export function todayScore(L, R, k) {
  const d = rDay(R, k), p = plan(L, k);
  const items = d.top3.map((t, i) => [t, (p.done || [])[i]]).filter(([t]) => t && t.trim());
  const ex = (p.extras || []).filter((x) => x.text);
  const inReset = resetDay(k) >= 1 && resetDay(k) <= RESET_DAYS;
  const total = items.length + ex.length + (inReset ? TOTAL : 0);
  const done = items.filter(([, x]) => x).length + ex.filter((x) => x.done).length + (inReset ? rDone(R, k) : 0);
  return { total, done, v: total ? done / total : 0 };
}

function Hero({ k }) {
  const { L, R } = useStore(); const s = todayScore(L, R, k); const p = plan(L, k); const rd = resetDay(k);
  return (
    <Card className="hero s7" delay={0}>
      <Ring v={s.v} size={128} stroke={10}><b className="big"><CountUp to={Math.round(s.v * 100)} /><small>%</small></b><span>today</span></Ring>
      <div className="herot">
        <span className="lbl"><i className="lic"><Icon n="spark" s={13} w={2} /></i>Today is about</span>
        <h2>{p.direction || <span className="faint">No direction set yet. Give today one line below, or plan it tonight.</span>}</h2>
        <div className="row wrap gap8">
          <span className="pill">{s.done} of {s.total || 0} done</span>
          {rd >= 1 && rd <= RESET_DAYS && <button className="pill acc" onClick={() => go("home")}>Reset day {rd} of {RESET_DAYS}</button>}
        </div>
      </div>
    </Card>
  );
}

function Focus({ k }) {
  const { L, R } = useStore(); const d = rDay(R, k), p = plan(L, k);
  const setDone = (i, v) => { upPlan(k, (x) => { x.done = [...(x.done || [false, false, false])]; x.done[i] = v; }); if (v) toast("Nice. One down."); };
  const setText = (i, v) => rUpdateDay(k, (x) => { x.top3 = [...(x.top3 || ["", "", ""])]; x.top3[i] = v; });
  return (
    <Card label="Today's focus" icon="target" span={7} delay={60} right={<span className="faint small">shared with Reset</span>}>
      <BufInput className="dir" value={p.direction || ""} placeholder="Today is about…" onSave={(v) => upPlan(k, (x) => { x.direction = v; })} />
      <div className="focus">
        {[0, 1, 2].map((i) => (
          <div className={`frow ${(p.done || [])[i] ? "done" : ""}`} key={i}>
            <button type="button" className={`rc ${(p.done || [])[i] ? "on" : ""}`} disabled={!(d.top3[i] || "").trim()} onClick={() => { buzz(); setDone(i, !(p.done || [])[i]); }} aria-label={`Mark focus ${i + 1} done`}><Icon n="check" s={14} w={2.6} /></button>
            <BufInput value={d.top3[i] || ""} placeholder={["The one thing that matters most", "Then this", "And this"][i]} onSave={(v) => setText(i, v)} />
          </div>
        ))}
      </div>
      {(p.extras || []).length > 0 && <div className="extras"><span className="lbl sm">If there's room</span>{p.extras.map((x) => <Check key={x.id} on={x.done} label={x.text} onChange={(v) => upPlan(k, (y) => { y.extras = y.extras.map((e) => e.id === x.id ? { ...e, done: v } : e); })} />)}</div>}
      {(p.areas || []).length > 0 && <div className="row wrap gap6 mt8">{p.areas.map((a) => <button key={a} className="chip" onClick={() => go(a === "body" ? "body" : a)}>{(AREAS.find((x) => x[0] === a) || [a, a])[1]}</button>)}</div>}
    </Card>
  );
}

function CheckIn({ k }) {
  const { L } = useStore(); const c = get(L, "checkins", k) || {};
  const set = (f) => (v) => update("checkins", k, (x) => { x[f] = v; });
  const week = weekOf(k).map((x) => { const r = get(L, "checkins", x); return { k: x, v: r && r.mood ? r.mood / 5 : null, label: dow(x)[0], today: x === k, title: r && r.mood ? MOOD[r.mood - 1] : "" }; });
  return (
    <Card label="Check-in" icon="heart" span={5} delay={120}>
      <div className="ci"><span>Mood</span><Dots value={c.mood || 0} onChange={set("mood")} labels={MOOD} /><b>{c.mood ? MOOD[c.mood - 1] : "–"}</b></div>
      <div className="ci"><span>Energy</span><Dots value={c.energy || 0} onChange={set("energy")} labels={ENERGY} /><b>{c.energy ? ENERGY[c.energy - 1] : "–"}</b></div>
      <Bars vals={week} h={52} />
      <p className="faint small center">Mood this week</p>
    </Card>
  );
}

export function OneLine({ k, span = 6, delay = 180 }) {
  const { L } = useStore(); const cur = get(L, "lines", k);
  const recent = live(L, "lines").filter(([d, x]) => d !== k && x.text).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 4);
  return (
    <Card label="One line a day" icon="pen" span={span} delay={delay}>
      <BufInput area className="oneline" value={(cur && cur.text) || ""} placeholder="What's worth remembering about today?" onSave={(v) => { update("lines", k, (x) => { x.text = v; }); if (v) toast("Saved"); }} rows={2} />
      {recent.length ? <ul className="lines">{recent.map(([d, x]) => <li key={d}><b>{dow(d)} {d.slice(8)}</b><span>{x.text}</span></li>)}</ul> : <p className="faint small">Your past lines show up here.</p>}
    </Card>
  );
}

function Tonight({ k }) {
  const { L, R } = useStore(); const t = add(k, 1); const p = plan(L, t), d = rDay(R, t);
  const evening = hour() >= 17; const [open, setOpen] = useState(evening);
  const isPlanned = d.top3.some((x) => x && x.trim()) || !!p.direction;
  const setText = (i, v) => rUpdateDay(t, (x) => { x.top3 = [...(x.top3 || ["", "", ""])]; x.top3[i] = v; });
  return (
    <Card label="Tonight · plan tomorrow" icon="moon" span={12} className={`tonight ${evening ? "glow" : ""}`} delay={240}
      right={isPlanned ? <span className="pill ok"><Icon n="check" s={12} w={2.6} /> Planned</span> : !open && <button className="pill acc" onClick={() => setOpen(true)}>Plan now</button>}>
      {!open && !isPlanned ? <p className="mute">Before bed, give tomorrow a direction and up to three things. No times, just where you're headed.</p> : (
        <div className="tgrid">
          <div>
            <span className="lbl sm">{nice(t, true)} is about</span>
            <BufInput className="dir" value={p.direction || ""} placeholder="One line. Where's tomorrow headed?" onSave={(v) => upPlan(t, (x) => { x.direction = v; })} />
            <span className="lbl sm mt12">Three things that make it a good day</span>
            {[0, 1, 2].map((i) => <div className="frow plain" key={i}><span className="n">{i + 1}</span><BufInput value={d.top3[i] || ""} placeholder={["Most important", "Second", "Third"][i]} onSave={(v) => setText(i, v)} /></div>)}
          </div>
          <div>
            <span className="lbl sm">If there's room</span>
            {(p.extras || []).map((x) => <div className="xrow" key={x.id}><span>{x.text}</span><button className="ib sm" aria-label="Remove" onClick={() => upPlan(t, (y) => { y.extras = y.extras.filter((e) => e.id !== x.id); })}><Icon n="x" s={14} /></button></div>)}
            <AddRow placeholder="Something extra, no pressure" onAdd={(v) => upPlan(t, (y) => { y.extras = [...(y.extras || []), { id: nid(), text: v, done: false }]; })} />
            <span className="lbl sm mt12">Tomorrow touches</span>
            <div className="row wrap gap6">{AREAS.map(([a, l]) => { const on = (p.areas || []).includes(a); return <button key={a} className={`chip ${on ? "on" : ""}`} aria-pressed={on} onClick={() => { buzz(); upPlan(t, (y) => { y.areas = on ? (y.areas || []).filter((z) => z !== a) : [...(y.areas || []), a]; }); }}>{l}</button>; })}</div>
          </div>
        </div>
      )}
    </Card>
  );
}

function Glance({ k }) {
  const { L, R } = useStore();
  const rd = resetDay(k), inReset = rd >= 1 && rd <= RESET_DAYS;
  const limit = Number(setting(L, "dailyLoss", 0)); const pnl = (get(L, "pnl", k) || {}).entries || []; const net = pnl.reduce((a, x) => a + (Number(x.amt) || 0), 0);
  const jobs = Object.entries(R.jobs || {}).filter(([, j]) => j && !j.del);
  const due = jobs.filter(([, j]) => j.follow && j.follow <= k && ["Applied", "Interview"].includes(j.status)).length;
  const ivs = live(L, "interviews").filter(([, x]) => x.date >= k).sort((a, b) => a[1].date.localeCompare(b[1].date));
  const budget = Number(setting(L, "budget", 0)); const spent = live(L, "spend").filter(([, x]) => (x.date || "").slice(0, 7) === monthK(k)).reduce((a, [, x]) => a + (Number(x.amt) || 0), 0);
  const [gym, setGym] = useState(false);
  const gd = rDay(R, k); const ge = (R.gym || {})[k]; const gl = ge && !ge.del ? ge : null;
  const gymTile = ["gym", "Gym", gd.checks.rest ? "Rest" : gl && (gl.groups || []).length ? (gl.groups || []).slice(0, 2).map((x) => GROUP_LABEL[x] || x).join(" + ") : gd.checks.gym ? "Done" : "Log", gd.checks.rest ? "rest day" : gl && (gl.ex || []).length ? `${gl.ex.length} exercise${gl.ex.length > 1 ? "s" : ""}` : "tap to log today"];
  const tiles = [
    gymTile,
    inReset && ["home", "Reset today", `${rDone(R, k)}/${TOTAL}`, "minimums kept"],
    ["trading", "Trading", limit ? (net <= -limit ? "Done" : money(net)) : "–", limit ? (net <= -limit ? "daily limit reached" : `of ${money(limit)} daily limit`) : "set a daily loss limit"],
    ["career", "Career", ivs.length ? nice(ivs[0][1].date).split(",")[0] : String(due), ivs.length ? "next interview" : due === 1 ? "follow-up due" : "follow-ups due"],
    ["money", "Money", budget ? money(budget - spent) : spent ? money(spent) : "–", budget ? "left this month" : spent ? "spent this month" : "set a budget"]
  ].filter(Boolean);
  return (
    <div className="glance s5">
      {tiles.map(([t, l, v, s], i) => <button key={t} className={`card tile ${t === "gym" ? "gymt" : ""}`} style={{ "--d": 300 + i * 50 + "ms" }} onClick={() => (t === "gym" ? setGym(true) : go(t))}><span className="lbl sm">{l}</span><b>{v}</b><span className="faint small">{s}</span></button>)}
      <GymSheet k={gym ? k : null} onClose={() => setGym(false)} />
    </div>
  );
}

function Week({ k }) {
  const { L, R } = useStore();
  return (
    <Card label="This week" icon="cal" span={6} delay={360}>
      <div className="wk">{weekOf(k).map((x) => { const s = todayScore(L, R, x); const p = plan(L, x); return (
        <div key={x} className={`wd ${x === k ? "now" : ""} ${x > k ? "fut" : ""}`} title={p.direction || ""}>
          <span>{dow(x)}</span><b>{x.slice(8)}</b><i style={{ "--v": x > k ? 0 : s.v }} /><em>{p.direction ? "•" : ""}</em>
        </div>); })}</div>
      <p className="faint small">A dot means that day had a direction. The bar fills with what got done.</p>
    </Card>
  );
}

export default function Today() {
  const k = todayK();
  return (
    <div className="grid">
      {hour() >= 17 && <Tonight k={k} />}
      <Hero k={k} />
      <CheckIn k={k} />
      <Focus k={k} />
      <Glance k={k} />
      <OneLine k={k} />
      <Week k={k} />
      {hour() < 17 && <Tonight k={k} />}
    </div>
  );
}

// Today: what today is about, a quick check-in, one line a day, and tonight's plan for tomorrow.
// The three focus items are Reset's "top 3" for the day, so planning here also counts in Reset.
import { useState } from "react";
import { useStore, update, get, live, rDay, rUpdateDay, rDone, TOTAL, setting, toast, buzz, MINS, planned } from "../store.js";
import { todayK, add, nice, dow, hour, weekOf, resetDay, RESET_DAYS, RESET_START, RESET_ENDED, monthK, nid } from "../dates.js";
import { Card, Ring, Check, Dots, Icon, BufInput, AddRow, Empty, Bars, CountUp, money } from "../ui.jsx";
import { go } from "../nav.js";
import { DaySheet as GymSheet } from "./Body.jsx";
import { GROUP_LABEL } from "../../lib/exercises.js";
import { planState } from "../../lib/gymplan.js";
import { gymWeek } from "../../lib/store.js";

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
    <Card className="hero s5" delay={0}>
      <Ring v={s.v} size={128} stroke={10}><b className="big"><CountUp to={Math.round(s.v * 100)} /><small>%</small></b><span>today</span></Ring>
      <div className="herot">
        <span className="lbl"><i className="lic"><Icon n="spark" s={13} w={2} /></i>Today is about</span>
        <h2>{p.direction || <span className="faint">No direction set yet. Give today one line below, or plan it tonight.</span>}</h2>
        <div className="row wrap gap8">
          <span className="pill">{s.done} of {s.total || 0} done</span>
          {rd >= 1 && rd <= RESET_DAYS && !RESET_ENDED && <button className="pill acc" onClick={() => go("home")}>Reset day {rd} of {RESET_DAYS}</button>}
        </div>
      </div>
      {<div className="mins">{[...MINS.map(([m, l]) => [m === "clean" ? "Clean" : l, !!(rDay(R, k).checks[m] || (m === "gym" && rDay(R, k).checks.rest))]), ["Prayers", (rDay(R, k).prayers || []).every(Boolean)], ["Planned", planned(R, k)]].map(([l, on]) => <button key={l} className={`min ${on ? "on" : ""}`} onClick={() => go("today")}><i>{on && <Icon n="check" s={11} w={3} />}</i>{l}</button>)}</div>}
    </Card>
  );
}

function Focus({ k }) {
  const { L, R } = useStore(); const d = rDay(R, k), p = plan(L, k);
  const setDone = (i, v) => { upPlan(k, (x) => { x.done = [...(x.done || [false, false, false])]; x.done[i] = v; }); if (v) toast("Nice. One down."); };
  const setText = (i, v) => rUpdateDay(k, (x) => { x.top3 = [...(x.top3 || ["", "", ""])]; x.top3[i] = v; });
  return (
    <Card label="Today's focus" icon="target" span={5} delay={60} right={<span className="faint small">shared with Reset</span>}>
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
    <Card label="Check-in" icon="heart" span={4} delay={120}>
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
  const rd = resetDay(k), inReset = rd >= 1 && rd <= RESET_DAYS && !RESET_ENDED;
  const limit = Number(setting(L, "dailyLoss", 0)); const pnl = (get(L, "pnl", k) || {}).entries || []; const net = pnl.reduce((a, x) => a + (Number(x.amt) || 0), 0);
  const jobs = Object.entries(R.jobs || {}).filter(([, j]) => j && !j.del);
  const due = jobs.filter(([, j]) => j.follow && j.follow <= k && ["Applied", "Interview"].includes(j.status)).length;
  const ivs = live(L, "interviews").filter(([, x]) => x.date >= k).sort((a, b) => a[1].date.localeCompare(b[1].date));
  const budget = Number(setting(L, "budget", 0)); const spent = live(L, "spend").filter(([, x]) => (x.date || "").slice(0, 7) === monthK(k)).reduce((a, [, x]) => a + (Number(x.amt) || 0), 0);
  const [gym, setGym] = useState(false);
  const gd = rDay(R, k); const ge = (R.gym || {})[k]; const gl = ge && !ge.del ? ge : null;
  const ps = planState(R, k); const nxt = ps ? ps.plan[ps.next] : null; const nxtL = nxt === "rest" ? "Rest" : GROUP_LABEL[nxt] || nxt;
  const logged = gd.checks.rest || (gl && (gl.groups || []).length) || gd.checks.gym;
  const gymTile = ["gym", "Gym", gd.checks.rest ? "Rest" : gl && (gl.groups || []).length ? (gl.groups || []).slice(0, 2).map((x) => GROUP_LABEL[x] || x).join(" + ") : gd.checks.gym ? "Done" : nxt ? nxtL : "Log",
    !logged && nxt ? "today, from your plan" : gd.checks.rest ? (nxt ? `rest day · next: ${nxtL}` : "rest day") : gl && (gl.ex || []).length ? `${gl.ex.length} exercise${gl.ex.length > 1 ? "s" : ""}${nxt ? ` · next: ${nxtL}` : ""}` : logged && nxt ? `next: ${nxtL}` : "tap to log today"];
  const tiles = [
    gymTile,
    inReset && ["home", "Reset today", `${rDone(R, k)}/${TOTAL}`, "minimums kept"],
    ["trading", "Trading", limit ? (net <= -limit ? "Done" : money(net)) : "–", limit ? (net <= -limit ? "daily limit reached" : `of ${money(limit)} daily limit`) : "set a daily loss limit"],
    ["career", "Career", ivs.length ? nice(ivs[0][1].date).split(",")[0] : String(due), ivs.length ? "next interview" : due === 1 ? "follow-up due" : "follow-ups due"],
    ["money", "Money", budget ? money(budget - spent) : spent ? money(spent) : "–", budget ? "left this month" : spent ? "spent this month" : "set a budget"]
  ].filter(Boolean);
  return (
    <div className="glance s4">
      {tiles.map(([t, l, v, s], i) => <button key={t} className={`card tile ${t === "gym" ? "gymt" : ""}`} style={{ "--d": 300 + i * 50 + "ms" }} onClick={() => (t === "gym" ? setGym(true) : go(t))}><span className="lbl sm">{l}</span><b>{v}</b><span className="faint small">{s}</span></button>)}
      <GymSheet k={gym ? k : null} onClose={() => setGym(false)} />
    </div>
  );
}


/* ---------- dashboard tiles ---------- */
const liveR = (R, col) => Object.entries((R && R[col]) || {}).filter(([, x]) => x && !x.del);
const hasJournal = (d) => { const j = (d && d.journal) || {}; return !!(j.good || j.hard || j.win); };
const allPrayers = (d) => !!(d && (d.prayers || []).length === 5 && d.prayers.every(Boolean));

/** Counts from your own data. Before 2027 it counts everything so far; from Jan 1, 2027 it counts 2027. */
function Numbers({ k }) {
  const { L, R } = useStore();
  const y27 = k >= "2027-01-01";
  const [scope, setScope] = useState(y27 ? "2027" : "all");
  const inScope = (d) => !!d && (scope === "all" || d.slice(0, 4) === "2027");
  const days = Object.entries(R.days || {}).filter(([d, x]) => x && !x.del && inScope(d) && d <= k);
  const jobs = liveR(R, "jobs").filter(([, j]) => j.status !== "Saved" && inScope(j.date));
  const trades = liveR(R, "trades").filter(([, t]) => inScope(t.date));
  const saved = live(L, "savings").reduce((a, [, g]) => a + (Number(g.saved) || 0), 0);
  // Change lines: the last 7 days against the 7 days before, from dated records only.
  const w1 = add(k, -6), w0 = add(k, -13), p1 = add(k, -7);
  const inW = (d, a, b) => !!d && d >= a && d <= b;
  const allDays = Object.entries(R.days || {}).filter(([, x]) => x && !x.del);
  const dayCount = (test) => [allDays.filter(([d, x]) => inW(d, w1, k) && test(x)).length, allDays.filter(([d, x]) => inW(d, w0, p1) && test(x)).length];
  const daySum = (f) => [allDays.filter(([d]) => inW(d, w1, k)).reduce((a, [, x]) => a + f(x), 0), allDays.filter(([d]) => inW(d, w0, p1)).reduce((a, [, x]) => a + f(x), 0)];
  const sent = liveR(R, "jobs").filter(([, j]) => j.status !== "Saved");
  const allTr = liveR(R, "trades");
  const recCount = (rows) => [rows.filter(([, x]) => inW(x.date, w1, k)).length, rows.filter(([, x]) => inW(x.date, w0, p1)).length];
  const dayKinds = (rows) => [new Set(rows.filter(([, x]) => inW(x.date, w1, k)).map(([, x]) => x.date)).size, new Set(rows.filter(([, x]) => inW(x.date, w0, p1)).map(([, x]) => x.date)).size];
  const delta = {
    "gym days": dayCount((d) => d.checks && d.checks.gym),
    "pages read": daySum((d) => Number(d.pages) || 0),
    "journal entries": dayCount(hasJournal),
    "prayer days, all 5": dayCount(allPrayers),
    "applications sent": recCount(sent),
    "trading days": dayKinds(allTr),
    "trades logged": recCount(allTr)
  };
  const cells = [
    ["body", "gym days", days.filter(([, d]) => d.checks && d.checks.gym).length],
    ["read", "pages read", days.reduce((a, [, d]) => a + (Number(d.pages) || 0), 0)],
    ["read", "books finished", liveR(R, "books").filter(([, b]) => b.status === "Finished").length],
    ["journal", "journal entries", days.filter(([, d]) => hasJournal(d)).length],
    ["home", "prayer days, all 5", days.filter(([, d]) => allPrayers(d)).length],
    ["career", "applications sent", jobs.length],
    ["career", "interviews", jobs.filter(([, j]) => ["Interview", "Offer"].includes(j.status)).length],
    ["trades", "trading days", new Set(trades.map(([, t]) => t.date)).size],
    ["trades", "trades logged", trades.length],
    ["money", "saved toward goals", saved, true]
  ];
  return (
    <Card label={scope === "2027" ? "2027 in numbers" : "So far, in numbers"} icon="spark" span={7} delay={40}
      right={<div className="seg">{[["all", "All time"], ["2027", "2027"]].map(([v, l]) => <button key={v} className={scope === v ? "on" : ""} onClick={() => setScope(v)}>{l}</button>)}</div>}>
      <div className="nums">{cells.map(([to, l, v, m], i) => (
        <button key={l} className="numc" style={{ "--d": 80 + i * 30 + "ms" }} onClick={() => go(to)}>
          <b>{m ? money(v) : <CountUp to={v} />}</b><span>{l}</span>
          <Change d={delta[l]} />
        </button>))}</div>
      {scope === "2027" && !y27 && <p className="faint small mt8">2027 starts on Friday. These fill in from Jan 1.</p>}
    </Card>
  );
}

/** Up or down against last week. Shows nothing when neither week has any data. */
function Change({ d }) {
  if (!d) return null; const [now, before] = d;
  if (!now && !before) return null;
  const n = now - before; const c = n > 0 ? "up" : n < 0 ? "down" : "same";
  return <em className={`chg ${c}`} title={`${now} in the last 7 days, ${before} the 7 days before`}>{n > 0 ? `▲ ${n}` : n < 0 ? `▼ ${-n}` : "same"}<small>{n === 0 ? " as last week" : " vs last week"}</small></em>;
}

/** Gym, reading, journal, trading and prayers, one tick per day this week. */
function Habits({ k }) {
  const { R } = useStore();
  const wk = weekOf(k); const tradeDays = new Set(liveR(R, "trades").map(([, t]) => t.date));
  const rows = [
    ["Gym", (d, x) => !!(d && d.checks && (d.checks.gym || d.checks.rest)), "body"],
    ["Read", (d) => !!(d && d.checks && d.checks.read), "read"],
    ["Journal", (d) => hasJournal(d), "journal"],
    ["Trading", (d, x) => tradeDays.has(x), "trades"],
    ["Prayers", (d) => allPrayers(d), "home"]
  ];
  return (
    <Card label="This week" icon="cal" span={4} delay={100}>
      <div className="hab">
        <div className="habh"><span />{wk.map((x) => <span key={x} className={x === k ? "now" : ""}>{dow(x)[0]}</span>)}<span>Wk</span></div>
        {rows.map(([l, test, to]) => { const v = wk.map((x) => x <= k && test((R.days || {})[x], x)); return (
          <button key={l} className="habr" onClick={() => go(to)}>
            <span className="habl">{l}</span>
            {wk.map((x, i) => <i key={x} className={`${v[i] ? "on" : ""} ${x > k ? "fut" : ""} ${x === k ? "now" : ""}`} />)}
            <b>{v.filter(Boolean).length}</b>
          </button>); })}
      </div>
    </Card>
  );
}

function Bar({ label, v, note, to, empty }) {
  return (
    <button className="gbar" onClick={() => go(to)}>
      <div className="row sp"><span className="gbl">{label}</span><b>{empty ? "–" : Math.round(Math.min(1, v) * 100) + "%"}</b></div>
      <div className="gtrack"><i style={{ "--v": empty ? 0 : Math.min(1, v) }} /></div>
      <span className="faint small">{note}</span>
    </button>
  );
}

/** Goals: each bar comes from your own data and stays empty until there's something to measure. */
function Goals({ k }) {
  const { L, R } = useStore();
  const sv = live(L, "savings"); const tgt = sv.reduce((a, [, g]) => a + (Number(g.target) || 0), 0), sav = sv.reduce((a, [, g]) => a + (Number(g.saved) || 0), 0);
  const wk = weekOf(k); const inWk = (d) => d && d >= wk[0] && d <= wk[6];
  const appsWk = liveR(R, "jobs").filter(([, j]) => j.status !== "Saved" && inWk(j.date)).length; const appsT = Number(setting(L, "appsWeek", 0));
  const tr = liveR(R, "trades"); const fol = tr.filter(([, t]) => t.followed === "Yes").length;
  const gw = gymWeek(R, k);
  const map = live(L, "goals").sort((a, b) => (a[1].order || 0) - (b[1].order || 0)).slice(0, 3);
  return (
    <Card label="Goals" icon="target" span={4} delay={160}>
      <div className="gbars">
        {tgt > 0 && <Bar label="Money" to="money" v={sav / tgt} note={`${money(sav)} of ${money(tgt)} saved`} />}
        {appsT > 0 && <Bar label="Career" to="career" v={appsWk / appsT} note={`${appsWk} of ${appsT} applications this week`} />}
        {tr.length > 0 && <Bar label="Trading" to="trades" v={fol / tr.length} note={`plan followed on ${fol} of ${tr.length} trades`} />}
        <Bar label="Body" to="body" v={gw.gym / gw.target} note={`${gw.gym} of ${gw.target} gym days this week`} />
        {map.filter(([, g]) => (g.branches || []).some((x) => x.text)).map(([id, g]) => { const b = g.branches.filter((x) => x.text); const d = b.filter((x) => x.done).length; return <Bar key={id} label={g.title} to="map" v={d / b.length} note={`${d} of ${b.length} steps`} />; })}
      </div>
      {(() => { const todo = [
        !tgt && ["Money", "add a savings goal", () => go("money")],
        !appsT && ["Career", "set a weekly applications target", () => { const v = parseInt(prompt("How many applications a week?"), 10); if (v > 0) update("settings", "main", (x) => { x.appsWeek = v; }); }],
        !tr.length && ["Trading", "log a trade", () => go("trades")],
        ...map.filter(([, g]) => !(g.branches || []).some((x) => x.text)).map(([, g]) => [g.title, "add steps on the 2027 map", () => go("map")])
      ].filter(Boolean); return todo.length ? (
        <div className="gset"><span className="lbl sm">Not tracking yet</span>{todo.map(([l, h, f]) => <button key={l} className="gchip" onClick={f}><b>{l}</b><span>{h}</span></button>)}</div>) : null; })()}
    </Card>
  );
}

/** The reset: a ring for days done (gold) and one for minimums kept (blue). Once it's over, a finished summary. */
function ResetTile({ k }) {
  const { R } = useStore(); const rd = resetDay(k); const d = rDay(R, k);
  const done = RESET_ENDED || rd > RESET_DAYS;
  const inR = rd >= 1 && rd <= RESET_DAYS && !done; const thru = done ? RESET_DAYS : Math.min(Math.max(rd, 0), RESET_DAYS); const left = RESET_DAYS - thru;
  const plan3 = d.top3.filter((t) => t && t.trim());
  const kept = thru > 0 && TOTAL ? Array.from({ length: thru }, (_, i) => rDone(R, add(RESET_START, i)) / TOTAL).reduce((a, x) => a + x, 0) / thru : 0;
  const full = Array.from({ length: thru }, (_, i) => rDone(R, add(RESET_START, i)) >= TOTAL).filter(Boolean).length;
  const pct = Math.round((thru / RESET_DAYS) * 100);
  if (done) return (
    <Card label="The reset · finished" icon="reset" span={3} delay={130} className="rtile">
      <div className="rring">
        <Ring v={1} size={132} stroke={9} color="var(--gold)">
          <Ring v={kept} size={100} stroke={5} color="var(--acc)">
            <b className="big">{RESET_DAYS}</b><span>days done</span>
          </Ring>
        </Ring>
        <div className="rkey">
          <span><i className="kg" />Dec 12 to Jan 1</span>
          <span><i className="ka" />{Math.round(kept * 100)}% of minimums kept</span>
          <span className="faint">{full} {full === 1 ? "day" : "days"} with every minimum</span>
        </div>
      </div>
      <span className="lbl sm mt12">Today's plan</span>
      {plan3.length ? <ol className="rplan">{plan3.map((t, i) => <li key={i}>{t}</li>)}</ol> : <p className="faint small">Nothing planned for today yet.</p>}
      <button className="pill acc mt8" onClick={() => go("home")}>Look back at it</button>
    </Card>
  );
  return (
    <Card label="30-day reset" icon="reset" span={3} delay={130} className="rtile">
      <div className="rring">
        <Ring v={thru / RESET_DAYS} size={132} stroke={9} color="var(--gold)">
          <Ring v={kept} size={100} stroke={5} color="var(--acc)">
            <b className="big">{thru ? <CountUp to={pct} /> : "–"}{thru > 0 && <small>%</small>}</b><span>{inR ? `day ${rd} of ${RESET_DAYS}` : "soon"}</span>
          </Ring>
        </Ring>
        <div className="rkey">
          <span><i className="kg" />{left} {left === 1 ? "day" : "days"} left</span>
          <span><i className="ka" />{thru ? `${Math.round(kept * 100)}% minimums kept` : "minimums kept"}</span>
          <span className="faint">{rDone(R, k)} of {TOTAL} kept today</span>
        </div>
      </div>
      <span className="lbl sm mt12">Today's plan</span>
      {plan3.length ? <ol className="rplan">{plan3.map((t, i) => <li key={i}>{t}</li>)}</ol> : <p className="faint small">Nothing planned for today yet.</p>}
      <button className="pill acc mt8" onClick={() => go("home")}>Open the reset</button>
    </Card>
  );
}

function Week({ k }) {
  const { L, R } = useStore();
  return (
    <Card label="Week at a glance" icon="cal" span={6} delay={360}>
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
    <div className="grid dash">
      {hour() >= 17 && <Tonight k={k} />}
      <Hero k={k} />
      <Numbers k={k} />
      <Focus k={k} />
      <Habits k={k} />
      <ResetTile k={k} />
      <Goals k={k} />
      <Glance k={k} />
      <CheckIn k={k} />
      <OneLine k={k} />
      <Week k={k} />
      {hour() < 17 && <Tonight k={k} />}
    </div>
  );
}

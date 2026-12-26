// Body: gym days this week (shared with Reset) and how you felt. Nothing counted to death.
import { useState } from "react";
import { useStore, update, get, rDay, rUpdateDay, toast, buzz } from "../store.js";
import { todayK, add, weekOf, dow, nice, short } from "../dates.js";
import { Card, Ring, Icon, Dots, Sheet, Empty, Bars, BufInput, CountUp } from "../ui.jsx";

const FEEL = ["Drained", "Heavy", "Okay", "Good", "Strong"];
import { GROUP_LABEL as GROUPS } from "../../lib/exercises.js";
import { DayEditor, GymPlan } from "../../modules/gym.jsx";
import { planState } from "../../lib/gymplan.js";
import { GROUP_LABEL as GL } from "../../lib/exercises.js";
const gymOn = (R, k) => { const g = (R.gym || {})[k]; if (g && !g.del) return g; return Object.values(R.gym || {}).find((x) => x && !x.del && x.date === k) || null; };
const mins = (a, b) => { if (!a || !b) return 0; const [h1, m1] = a.split(":").map(Number), [h2, m2] = b.split(":").map(Number); let d = h2 * 60 + m2 - (h1 * 60 + m1); if (d < 0) d += 1440; return d; };

/** A day's gym sheet: gym or rest, how it felt, and the exercises. Also opened from Today. */
export function DaySheet({ k, onClose }) {
  const { L, R } = useStore(); if (!k) return <Sheet open={false} onClose={onClose} title="" />;
  const d = rDay(R, k), f = get(L, "feel", k) || {}, g = gymOn(R, k);
  const ps = k === todayK() ? planState(R, k) : null;
  const setCheck = (c, v) => rUpdateDay(k, (x) => { x.checks = { ...(x.checks || {}), [c]: v }; if (v) x.checks[c === "gym" ? "rest" : "gym"] = false; });
  return (
    <Sheet open={!!k} onClose={onClose} title={nice(k, true)}>
      <div className="stack">
        <div className="row gap8">
          <button className={`tog ${d.checks.gym ? "on" : ""}`} onClick={() => { buzz(); setCheck("gym", !d.checks.gym); }}><Icon n="body" /> Gym</button>
          <button className={`tog ${d.checks.rest ? "on soft" : ""}`} onClick={() => { buzz(); setCheck("rest", !d.checks.rest); }}><Icon n="moon" /> Rest day</button>
        </div>
        <div className="ci"><span>Felt</span><Dots value={f.v || 0} onChange={(v) => update("feel", k, (x) => { x.v = v; })} labels={FEEL} /><b>{f.v ? FEEL[f.v - 1] : "–"}</b></div>
        <BufInput area value={f.note || ""} placeholder="A word on the session (optional)" onSave={(v) => update("feel", k, (x) => { x.note = v; })} rows={2} />
        {ps && !ps.today && <p className="small" style={{ margin: 0, color: "var(--gold)" }}>{ps.plan[ps.next] === "rest" ? "Your plan says rest today." : `From your plan: ${GL[ps.plan[ps.next]] || ps.plan[ps.next]}`}</p>}
        {d.checks.rest ? <button className="btn ghost full" onClick={onClose}>Done</button> : <div className="rx bodygym"><DayEditor key={k} k={k} bare onClose={onClose} suggest={ps && !ps.today && ps.plan[ps.next] !== "rest" ? ps.plan[ps.next] : null} /></div>}
        <div className="rx bodygym"><GymPlan k={k} compact /></div>
      </div>
    </Sheet>
  );
}

export default function Body() {
  const { L, R } = useStore(); const t = todayK(); const [sel, setSel] = useState(null);
  const wk = weekOf(t); const target = Number(((R.settings || {}).main || {}).gymTarget) || 5;
  const gymDays = wk.filter((k) => rDay(R, k).checks.gym).length;
  const last14 = Array.from({ length: 14 }, (_, i) => add(t, i - 13));
  const feels = last14.map((k) => { const f = get(L, "feel", k); return { k, v: f && f.v ? f.v / 5 : null, label: dow(k)[0], today: k === t, title: f && f.v ? FEEL[f.v - 1] : "" }; });
  const sessions = last14.slice().reverse().map((k) => [k, rDay(R, k), gymOn(R, k), get(L, "feel", k)]).filter(([, d, g]) => d.checks.gym || g).slice(0, 8);
  const monthCount = Object.keys(R.days || {}).filter((k) => k.slice(0, 7) === t.slice(0, 7) && rDay(R, k).checks.gym).length;
  return (
    <div className="grid">
      <Card className="hero s12 tall" delay={0}>
        <Ring v={gymDays / target} size={128} stroke={10} color="var(--gold)"><b className="big"><CountUp to={gymDays} /><small>/{target}</small></b><span>this week</span></Ring>
        <div className="herot">
          <span className="lbl"><i className="lic"><Icon n="body" s={13} w={2} /></i>Gym week</span>
          <div className="week7">{wk.map((k) => { const d = rDay(R, k), f = get(L, "feel", k); return (
            <button key={k} className={`d7 ${d.checks.gym ? "gym" : d.checks.rest ? "rest" : ""} ${k === t ? "now" : ""} ${k > t ? "fut" : ""}`} onClick={() => setSel(k)} aria-label={`${nice(k)}${d.checks.gym ? ", gym" : d.checks.rest ? ", rest" : ""}`}>
              <span>{dow(k)[0]}</span><i>{d.checks.gym ? <Icon n="check" s={14} w={2.6} /> : d.checks.rest ? <Icon n="moon" s={12} /> : ""}</i><em style={{ opacity: f && f.v ? 1 : 0 }}>{f && f.v ? FEEL[f.v - 1] : "·"}</em>
            </button>); })}</div>
          <button className="btn sm" style={{ alignSelf: "flex-start" }} onClick={() => setSel(t)}><Icon n="body" s={15} /> Log today's gym</button>
          <span className="faint small">Or tap any day to pick the exercises you did. {monthCount ? `${monthCount} gym day${monthCount > 1 ? "s" : ""} this month.` : ""}</span>
        </div>
      </Card>
      <Card label="How you've felt" icon="heart" span={5} delay={80}>
        {feels.some((x) => x.v != null) ? <Bars vals={feels} h={80} /> : <Empty icon="heart">After a session, tap the day above and pick how you felt.</Empty>}
      </Card>
      <Card label="Recent sessions" icon="flame" span={7} delay={140}>
        {sessions.length ? <ul className="list">{sessions.map(([k, d, g, f]) => <li key={k}><div><b>{g && (g.groups || []).length ? g.groups.map((x) => GROUPS[x] || x).join(" · ") : "Gym"}</b>{g && (g.ex || []).length > 0 && <span className="small mute">{g.ex.map((e) => e.n).join(", ")}</span>}<span className="faint small">{short(k)}{g && g.start && g.end ? ` · ${mins(g.start, g.end)} min` : ""}{f && f.note ? ` · ${f.note}` : ""}</span></div>{f && f.v ? <span className="pill sm">{FEEL[f.v - 1]}</span> : <button className="pill sm" onClick={() => setSel(k)}>How was it?</button>}</li>)}</ul> : <Empty icon="flame">No gym days in the last two weeks yet.</Empty>}
      </Card>
      <DaySheet k={sel} onClose={() => setSel(null)} />
    </div>
  );
}

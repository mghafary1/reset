// The 30-day reset, as one section of Compass. Same data as the Reset app.
import { useStore, rDay, rUpdateDay, rDone, keptDays, runOf, MINS, PRAYERS, TOTAL, buzz, toast } from "../lib/store.js";
import { todayK, add, resetDay, RESET_START, RESET_DAYS, nice, short } from "../lib/dates.js";
import { Card, Ring, Check, Icon, CountUp } from "../ui.jsx";

export default function ResetTab() {
  const { R } = useStore(); const t = todayK(); const rd = resetDay(t);
  const inside = rd >= 1 && rd <= RESET_DAYS, over = rd > RESET_DAYS;
  const shownDay = inside ? t : add(RESET_START, RESET_DAYS - 1);
  const d = rDay(R, t); const kept = keptDays(R);
  const full = (k) => resetDay(k) >= 1 && resetDay(k) <= RESET_DAYS && rDone(R, k) >= TOTAL;
  const keptRun = runOf((k) => full(k) || (k === t && false));
  const cleanRun = runOf((k) => resetDay(k) >= 1 && rDay(R, k).checks.clean);
  const prayRun = runOf((k) => { const p = rDay(R, k).prayers || []; return p.length === 5 && p.every(Boolean); });
  const setCheck = (m, v) => { if (rUpdateDay(t, (x) => { x.checks = { ...(x.checks || {}), [m]: v }; }) && v && rDone(R, t) + 1 >= TOTAL) toast("Full day. Well done."); };
  const setPrayer = (i) => { buzz(); rUpdateDay(t, (x) => { const p = [...(x.prayers || [0, 0, 0, 0, 0])]; p[i] = p[i] ? 0 : 1; x.prayers = p; }); };
  const dots = Array.from({ length: RESET_DAYS }, (_, i) => add(RESET_START, i));
  return (
    <div className="grid">
      <Card className="hero s7" delay={0}>
        <Ring v={Math.min(RESET_DAYS, Math.max(0, inside ? rd : over ? RESET_DAYS : 0)) / RESET_DAYS} size={132} stroke={10} color="var(--gold)">
          <b className="big">{inside ? <CountUp to={rd} /> : over ? RESET_DAYS : 0}<small>/{RESET_DAYS}</small></b><span>{over ? "complete" : "day"}</span>
        </Ring>
        <div className="herot">
          <span className="lbl"><i className="lic"><Icon n="reset" s={13} w={2} /></i>30-day reset</span>
          <h2>{over ? "You finished the 30 days." : inside ? `${RESET_DAYS - rd} day${RESET_DAYS - rd === 1 ? "" : "s"} to go` : `Starts ${nice(RESET_START)}`}</h2>
          <div className="minis left"><div><b className="num"><CountUp to={kept} /></b><span>full days</span></div><div><b className="num">{keptRun}</b><span>in a row</span></div><div><b className="num">{cleanRun}</b><span>clean streak</span></div></div>
          <a className="pill acc mt8" href="../">Open Reset <Icon n="arrow" s={12} /></a>
        </div>
      </Card>
      {inside && (
        <Card label="Today's minimums" icon="check" span={5} delay={60} right={<span className="pill sm">{rDone(R, t)}/{TOTAL}</span>}>
          {MINS.map(([m, l]) => <Check key={m} on={!!(d.checks[m] || (m === "gym" && d.checks.rest))} label={l} sub={m === "gym" && d.checks.rest ? "Rest day counts" : null} onChange={(v) => setCheck(m, v)} />)}
          <div className="prs"><span className="lbl sm">Prayers</span><div className="row gap6">{PRAYERS.map((p, i) => <button key={p} className={`pr ${(d.prayers || [])[i] ? "on" : ""}`} onClick={() => setPrayer(i)} aria-pressed={!!(d.prayers || [])[i]}>{p}</button>)}</div><span className="faint small">{prayRun} day{prayRun === 1 ? "" : "s"} with all five</span></div>
          <Check on={(() => { const n = rDay(R, add(t, 1)); return n.top3.some((x) => x && x.trim()); })()} label="Planned tomorrow" sub="Fill tonight's plan on Today" onChange={() => { location.hash = "today"; }} strike={false} />
        </Card>
      )}
      <Card label="The 30 days" icon="cal" span={12} delay={120} right={<span className="faint small">{short(RESET_START)} – {short(add(RESET_START, RESET_DAYS - 1))}</span>}>
        <div className="month30">{dots.map((k, i) => { const n = rDone(R, k), fut = k > t; return (
          <div key={k} className={`m30 ${k === t ? "now" : ""} ${fut ? "fut" : ""} ${!fut && n >= TOTAL ? "full" : ""}`} style={{ "--v": fut ? 0 : n / TOTAL, "--i": i }} title={`${nice(k)} · ${n}/${TOTAL}`}><span>{i + 1}</span></div>); })}</div>
        <p className="faint small">Each square fills with that day's minimums. Gold means all {TOTAL} were kept.</p>
      </Card>
    </div>
  );
}

import { useEffect, useState } from "react";
import { useStore, done, streak, live, settings, getDay, updateDay, getS, gymWeek } from "../lib/store.js";
import { TOTAL, DAYS, START } from "../lib/config.js";
import { todayK, dayNum, nice, key, add } from "../lib/dates.js";
import { QUOTES } from "../lib/content.js";
import { usePrayerTimes, nextPrayer, ampm, leftText } from "../lib/prayer.js";
import { Card, MonthDots, Top3, Minimums, Tally, celebrate } from "../ui/ui.jsx";
import { PRAYERS } from "../lib/config.js";
import { Cover, lastBook, openBook, hasFile } from "./reading.jsx";
import { TodoRow, sortTodos } from "./todo.jsx";
import { bookFile } from "../lib/content.js";

/** Re-render every minute (for the prayer countdown). */
function useMinute() { const [, set] = useState(0); useEffect(() => { const t = setInterval(() => set((x) => x + 1), 30000); return () => clearInterval(t); }, []); }

export function Streaks() {
  const { S } = useStore();
  const has = (m) => (k) => !!(S.days[k] && S.days[k].checks && S.days[k].checks[m]);
  const rows = [["Clean", has("clean"), "var(--rose)"], ["Prayers", (k) => !!(S.days[k] && (S.days[k].prayers || []).every(Boolean)), "var(--teal)"], ["Gym", has("gym"), "var(--ember)"], ["Cooked", has("cooked"), "var(--ochre)"], ["Read", has("read"), "var(--blue)"]];
  const gw = gymWeek(S, todayK());
  return (
    <div className="tally">
      {rows.map(([l, t, c]) => l === "Gym"
        ? <div className="tl" key={l}><span>Gym</span><div className="gweek">{Array.from({ length: gw.target }, (_, i) => <i key={i} className={i < gw.gym ? "on" : ""} />)}{gw.rest > 0 && <em>+{gw.rest} rest</em>}</div><b>{gw.gym}/{gw.target}</b></div>
        : (() => { const n = streak(t); return <div className="tl" key={l}><span>{l}</span><Tally n={n} color={c} /><b>{n}</b></div>; })())}
    </div>
  );
}

/** The one place for prayers: times for the day, tap a prayer to mark it done. */
export function PrayerCard({ k }) {
  useMinute();
  const { S } = useStore(); const s = settings(S).prayer; const t = todayK(); const day = k || t;
  const { times, err } = usePrayerTimes(s, day); const nx = day === t ? nextPrayer(times) : null; const d = getDay(S, day);
  const count = (d.prayers || []).filter(Boolean).length;
  const toggle = (i) => { const before = done(getS(), day); updateDay(day, (x) => { x.prayers = [...(x.prayers || [0, 0, 0, 0, 0])]; x.prayers[i] = x.prayers[i] ? 0 : 1; }); celebrate(getS(), day, before); };
  return (
    <Card title="Prayers" right={<span className="pcount">{count}/5</span>}>
      {!s || s.lat == null ? <p className="mute" style={{ margin: "0 0 10px" }}>Times appear once you <a href="#settings">set your location</a>.</p> : null}
      {err && <p className="mute">{err}</p>}
      {nx && !nx.tomorrow && <div className="next"><span className="mute">Next</span><b className="serif">{nx.name}</b><span className="mute">in {leftText(nx.left)}</span></div>}
      <div className="plist">
        {PRAYERS.map((p, i) => (
          <button key={p} className={`prow ${d.prayers[i] ? "on" : ""} ${nx && nx.name === p && !nx.tomorrow ? "now" : ""}`} onClick={() => toggle(i)} aria-pressed={!!d.prayers[i]}>
            <span className="pc" /><span className="pn">{p}</span><span className="pt">{times ? ampm(times[p]) : ""}</span>
          </button>
        ))}
      </div>
    </Card>
  );
}
export default function Home({ go }) {
  useMinute();
  const { S } = useStore();
  const t = todayK(), n = dayNum(t), h = new Date().getHours(), got = done(S, t);
  const hi = h < 5 ? "Up before the sun" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  const q = QUOTES[((n % QUOTES.length) + QUOTES.length) % QUOTES.length];
  const reading = live(S, "books").filter(([, b]) => b.status === "Reading");
  const s = settings(S).prayer; const { times } = usePrayerTimes(s, t);
  const weekGym = live(S, "gym").filter(([, g]) => g.date > add(t, -7) && g.date <= t).length;
  const shop = live(S, "grocery").filter(([, g]) => !g.done && !g.archived);
  const todos = live(S, "todos").filter(([, x]) => !x.done);
  // Everything open: overdue and today first, then starred, then upcoming, then anytime.
  const rank = ([, x]) => (x.due && x.due <= t ? 0 : x.star ? 1 : x.due ? 2 : 3);
  const todoNow = sortTodos([...todos]).sort((a, b) => rank(a) - rank(b));
  return (
    <>
      <div className="pagehead"><div><div className="hand">{hi}</div><h1>{nice(t, true)}</h1></div></div>
      <div className="grid">
        <section className="card hero s8">
          {got >= TOTAL && <div className="kept-stamp">KEPT</div>}
          <div>
            <div className="daybig">{n < 1 ? "Day 1" : n > DAYS ? "Done" : `Day ${n}`}</div>
            <div className="mute dsub">{n < 1 ? `starts tomorrow, ${nice(key(START))}` : n > DAYS ? "30 days complete" : "of 30 · Dec 12 to Jan 10"}</div>
            <div className="score"><b>{got}/{TOTAL}</b><span className="mute">minimums today</span></div>
          </div>
          <div><MonthDots onPick={(k) => go("today", k)} /><div className="mute" style={{ marginTop: 10 }}>Filled dots are kept days. Tap one to open it.</div></div>
        </section>
        <section className="card note s4"><div className="mute">Today's line</div><q>{q[0]}</q><div className="who">{q[1]}</div></section>

        <div className="s5 stackcol">
          <Card title="Top 3 today" right={<a className="ghost" href="#todo">To-do ›</a>}>
            <Top3 k={t} />
            <div className="listsplit"><span>To-do</span></div>
            {todoNow.length ? <>{todoNow.slice(0, 6).map(([id, x]) => <TodoRow key={id} id={id} n={x} compact />)}{todoNow.length > 6 && <a className="ghost" href="#todo">+ {todoNow.length - 6} more</a>}</> : <p className="mute" style={{ margin: "4px 0 0" }}>Nothing else on the list. <a href="#todo">Add something</a></p>}
          </Card>
          <PrayerCard />
        </div>
        <Card title="Minimums" span={7}><Minimums k={t} /></Card>

        <Card title="Streaks" span={6}><Streaks /></Card>
        <Card title={h >= 17 ? "Close the day" : "At a glance"} span={6}>
          {h >= 17 ? <div className="row" style={{ marginBottom: 14 }}><p className="mute" style={{ margin: 0, flex: 1 }}>Three questions and tomorrow's top 3. Five minutes.</p><a className="btn" href="#tonight">Open tonight's page</a></div> : null}
          <div className="mini glance">
            <a href="#gym"><b className="serif">{weekGym}</b><span>gym sessions, last 7 days</span></a>
            <a href="#shopping"><b className="serif">{shop.length}</b><span>{shop.length === 1 ? "thing" : "things"} to buy</span></a>
            <a href="#jobs"><b className="serif">{live(S, "jobs").filter(([, j]) => j.status !== "Saved").length}</b><span>job applications sent</span></a>
          </div>
        </Card>

        <Card title="Reading now" span={12} right={<a className="ghost" href="#read">The shelf ›</a>}>
          <div className="nowreading">
            {(() => {
              const last = lastBook(S);
              const list = last ? [last, ...reading.filter(([id]) => id !== last[0])] : reading;
              return list.length ? list.slice(0, 3).map(([id, b]) => (
                <div key={id} className="nowbook">
                  <Cover id={id} b={b} small />
                  <div>
                    <b>{b.title}</b><div className="mute">{b.author}</div>
                    {b.pct > 0 && <div className="bprog" style={{ margin: "8px 0 2px" }}><i style={{ width: (b.pct * 100).toFixed(1) + "%" }} /></div>}
                    {hasFile(id, b)
                      ? <button className="btn" style={{ marginTop: 10 }} onClick={() => { openBook(id); go("read"); }}>{b.pct > 0 ? `Continue · ${Math.round(b.pct * 100)}%` : "Start reading"}</button>
                      : b.note && <div className="hand" style={{ color: "var(--ember)", fontSize: 19 }}>{b.note}</div>}
                  </div>
                </div>
              )) : <p className="mute" style={{ margin: 0 }}>No book open. Pick one from the shelf.</p>;
            })()}
          </div>
        </Card>
      </div>
    </>
  );
}

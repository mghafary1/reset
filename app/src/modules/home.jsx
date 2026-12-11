import { useEffect, useState } from "react";
import { useStore, done, streak, live, settings, getDay } from "../lib/store.js";
import { TOTAL, DAYS, START } from "../lib/config.js";
import { todayK, dayNum, nice, key, add } from "../lib/dates.js";
import { QUOTES } from "../lib/content.js";
import { usePrayerTimes, nextPrayer, ampm, leftText } from "../lib/prayer.js";
import { Card, MonthDots, Top3, Minimums, Prayers, Tally } from "../ui/ui.jsx";
import { Cover, lastBook, openBook, hasFile } from "./reading.jsx";
import { bookFile } from "../lib/content.js";

/** Re-render every minute (for the prayer countdown). */
function useMinute() { const [, set] = useState(0); useEffect(() => { const t = setInterval(() => set((x) => x + 1), 30000); return () => clearInterval(t); }, []); }

export function Streaks() {
  const { S } = useStore();
  const has = (m) => (k) => !!(S.days[k] && S.days[k].checks && S.days[k].checks[m]);
  const rows = [["Clean", has("clean"), "var(--rose)"], ["Prayers", (k) => !!(S.days[k] && (S.days[k].prayers || []).every(Boolean)), "var(--teal)"], ["Gym", has("gym"), "var(--ember)"], ["Cooked", has("cooked"), "var(--ochre)"], ["Read", has("read"), "var(--blue)"]];
  return <div className="tally">{rows.map(([l, t, c]) => { const n = streak(t); return <div className="tl" key={l}><span>{l}</span><Tally n={n} color={c} /><b>{n}</b></div>; })}</div>;
}

export function PrayerCard() {
  useMinute();
  const { S } = useStore(); const s = settings(S).prayer; const t = todayK();
  const { times, err } = usePrayerTimes(s, t); const nx = nextPrayer(times); const d = getDay(S, t);
  if (!s || s.lat == null) return <Card title="Prayer times"><p className="mute" style={{ marginTop: 0 }}>Set your location once and the times show up here every day.</p><a className="btn" href="#settings">Set location</a></Card>;
  return (
    <Card title="Prayer times" right={<span className="mute">{s.city || "Your location"}</span>}>
      {err && <p className="mute">{err}</p>}
      {nx && <div className="next"><span className="mute">Next</span><b className="serif">{nx.name}</b><span>{ampm(nx.at)} · in {leftText(nx.left)}</span></div>}
      {times && <ul className="ptimes">{["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"].map((p, i) => <li key={p} className={`${nx && nx.name === p && !nx.tomorrow ? "now" : ""} ${d.prayers[i] ? "prayed" : ""}`}><span>{p}</span><span>{ampm(times[p])}</span></li>)}</ul>}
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
  const grocery = live(S, "grocery").filter(([, g]) => !g.done);
  return (
    <>
      <div className="pagehead"><div><div className="hand">{hi}</div><h1>{nice(t, true)}</h1></div></div>
      <div className="grid">
        <section className="card hero s8">
          {got >= TOTAL && <div className="kept-stamp">KEPT</div>}
          <div>
            <div className="daybig">{n < 1 ? "Day 1" : n > DAYS ? "Done" : `Day ${n}`}<small>{n < 1 ? `starts tomorrow, ${nice(key(START))}` : n > DAYS ? "30 days complete" : "of 30 · Dec 12 to Jan 10"}</small></div>
            <div className="score"><b>{got}/{TOTAL}</b><span className="mute">minimums today</span></div>
          </div>
          <div><MonthDots onPick={(k) => go("today", k)} /><div className="mute" style={{ marginTop: 10 }}>Filled dots are kept days. Tap one to open it.</div></div>
        </section>
        <section className="card note s4"><div className="mute">Today's line</div><q>{q[0]}</q><div className="who">{q[1]}</div></section>

        <div className="s5 stackcol">
          <Card title="Top 3 today"><Top3 k={t} /></Card>
          <PrayerCard />
        </div>
        <Card title="Minimums" span={7}><Minimums k={t} /><div style={{ marginTop: 14 }}><Prayers k={t} times={times} /></div></Card>

        <Card title="Streaks" span={6}><Streaks /></Card>
        <Card title={h >= 17 ? "Close the day" : "This week"} span={6}>
          {h >= 17 ? <><p className="mute" style={{ marginTop: 0 }}>Three questions and tomorrow's top 3. Five minutes.</p><a className="btn" href="#tonight">Open tonight's page</a></> : null}
          <div className="mini" style={{ marginTop: h >= 17 ? 16 : 0 }}>
            <a href="#gym"><b className="serif">{weekGym}</b><span>gym sessions, last 7 days</span></a>
            <a href="#meals"><b className="serif">{grocery.length}</b><span>{grocery.length === 1 ? "thing" : "things"} on the grocery list</span></a>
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

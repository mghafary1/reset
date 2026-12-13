import { useStore, streak, kept } from "../lib/store.js";
import { Card, PageHead, Stats } from "../ui/ui.jsx";
import { Streaks } from "./home.jsx";

export default function Plan() {
  const { S } = useStore();
  const saved = Object.values(S.days).reduce((a, d) => a + (Number(d.money) || 0), 0);
  return (
    <>
      <PageHead hand="A direction, not a schedule" title="The plan" />
      <div className="grid">
        <Card span={12}><Stats items={[[kept(S), "Days kept"], [streak((k) => !!(S.days[k] && S.days[k].checks && S.days[k].checks.clean)), "Clean streak"], ["$" + Math.round(saved), "Saved on delivery"]]} /></Card>
        <Card title="Streaks" span={12}><Streaks /></Card>
        <Card title="Dec 12 to Jan 10" span={7} className="plan">
          <ul>
            <li><b>Base first.</b> Sleep is protected, prayers on time, stay clean, cook.</li>
            <li><b>Trading.</b> One model and a one-page written plan in week 1. Sim and backtest only, and journal everything. At the end, decide in writing what has to be true to go live.</li>
            <li><b>Jobs.</b> Resume numbers first, then steady applications and follow-ups.</li>
            <li><b>Reading.</b> A book replaces the phone at night.</li>
          </ul>
        </Card>
        <section className="card note s5"><div className="mute">On a bad day</div><q style={{ fontSize: 19 }}>Do only the floor: prayers, stay clean, gym, one cooked meal, a few pages, plan tomorrow.</q><div className="who">Never miss two in a row.</div></section>
        <Card span={12} className="plan">
          <details><summary>Weekly review questions</summary>
            <ul style={{ marginTop: 10 }}>
              <li>Days clean, and what triggered the hardest moment?</li><li>Average bed and wake time?</li><li>Which prayers slipped?</li><li>Gym days, and meals cooked vs ordered?</li><li>Applications sent, and replies back?</li><li>Backtests logged, and sim trades that followed the plan?</li><li>One thing to change next week.</li>
            </ul>
          </details>
        </Card>
      </div>
    </>
  );
}

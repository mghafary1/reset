import { useStore } from "../lib/store.js";
import { nice, dayNum } from "../lib/dates.js";
import { DAYS } from "../lib/config.js";
import { Card, PageHead, Empty } from "../ui/ui.jsx";

export default function Journal() {
  const { S } = useStore();
  const ks = Object.keys(S.days).filter((k) => { const j = S.days[k].journal || {}; return j.good || j.hard || j.win; }).sort().reverse();
  return (
    <>
      <PageHead hand="Every night, a page" title="Journal" />
      <div className="grid">
        {ks.length ? ks.map((k) => {
          const j = S.days[k].journal, n = dayNum(k);
          return (
            <Card key={k} span={6} className="page" title={<>{nice(k)} {n >= 1 && n <= DAYS && <span className="hand" style={{ color: "var(--ember)", fontSize: 22 }}>day {n}</span>}</>}>
              {j.good && <p>{j.good}</p>}{j.hard && <p className="mute"><b>Hard:</b> {j.hard}</p>}{j.win && <p><b>Win:</b> {j.win}</p>}
            </Card>
          );
        }) : <Card span={12}><Empty>Your entries from the Tonight page land here.</Empty></Card>}
      </div>
    </>
  );
}

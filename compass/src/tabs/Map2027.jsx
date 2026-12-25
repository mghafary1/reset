// 2027: a focus map (your goals around a glowing centre, each with its own branches) and a life wheel.
import { useRef, useState } from "react";
import { useStore, update, remove, live, get, setting, toast, buzz } from "../lib/store.js";
import { nid, todayK, nice } from "../lib/dates.js";
import { Card, Icon, AddRow, Editable, Empty } from "../ui.jsx";

const SUGGEST = ["A better-paying remote job", "Get funded in trading", "Stronger body", "Money saved", "Read more", "Time with family"];
const HUES = ["#8b93ff", "#f4dd8c", "#7fd8c4", "#f2a07b", "#c79bff", "#7ab8ff", "#ff9bb5"];
const prog = (g) => { const b = (g.branches || []).filter((x) => x.text); return b.length ? b.filter((x) => x.done).length / b.length : 0; };

function useDrag(onMove, onTap) {
  const st = useRef(null);
  return {
    onPointerDown: (e) => { e.currentTarget.setPointerCapture(e.pointerId); st.current = { x: e.clientX, y: e.clientY, moved: false }; },
    onPointerMove: (e) => { const s = st.current; if (!s) return; if (!s.moved && Math.hypot(e.clientX - s.x, e.clientY - s.y) > 6) s.moved = true; if (s.moved) onMove(e); },
    onPointerUp: (e) => { const s = st.current; st.current = null; if (s && !s.moved) onTap(e); else if (s) onMove(e, true); },
    onPointerCancel: () => (st.current = null)
  };
}

function GoalNode({ id, g, i, box, onOpen }) {
  const [pos, setPos] = useState(null);
  const p = pos || { x: g.x, y: g.y };
  const d = useDrag((e, end) => {
    const r = box.current.getBoundingClientRect();
    const x = Math.min(88, Math.max(12, ((e.clientX - r.left) / r.width) * 100)), y = Math.min(88, Math.max(12, ((e.clientY - r.top) / r.height) * 100));
    if (end) { update("goals", id, (z) => { z.x = x; z.y = y; }); setPos(null); } else setPos({ x, y });
  }, () => { buzz(); onOpen(id); });
  const pr = prog(g), n = (g.branches || []).length, C = 2 * Math.PI * 47;
  return (
    <div className={`gnode ${pos ? "drag" : ""}`} style={{ left: p.x + "%", top: p.y + "%", "--h": HUES[i % HUES.length], "--i": i }} {...d} role="button" tabIndex={0} aria-label={`Open ${g.title}`} onKeyDown={(e) => e.key === "Enter" && onOpen(id)}>
      <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="47" className="gtrack" /><circle cx="50" cy="50" r="47" className="garc" strokeDasharray={C} strokeDashoffset={C * (1 - pr)} transform="rotate(-90 50 50)" /></svg>
      <span className="gn">{i + 1}</span>
      <b>{g.title}</b>
      <small>{n ? `${n} branch${n > 1 ? "es" : ""}` : "Tap to start"}</small>
    </div>
  );
}

function GoalView({ id, g, i, onBack }) {
  const bs = g.branches || []; const h = HUES[i % HUES.length];
  const setB = (fn) => update("goals", id, (z) => { z.branches = fn(z.branches || []); });
  const n = bs.length || 1;
  return (
    <div className="gview" style={{ "--h": h }}>
      <button className="pill backb" onClick={onBack}><Icon n="back" s={14} /> All goals</button>
      <div className="gstage">
        <svg className="glines" viewBox="0 0 100 100" preserveAspectRatio="none">
          {bs.map((b, j) => { const a = (j / n) * Math.PI * 2 - Math.PI / 2, x = 50 + Math.cos(a) * 36, y = 50 + Math.sin(a) * 36; return <path key={b.id} d={`M50 50 Q ${50 + Math.cos(a) * 14} ${50 + Math.sin(a) * 24} ${x} ${y}`} className={b.done ? "on" : ""} style={{ "--j": j }} />; })}
        </svg>
        <div className="gcenter"><Editable value={g.title} onSave={(v) => v && update("goals", id, (z) => { z.title = v; })} /><small>{bs.filter((b) => b.done).length} of {bs.length} done</small></div>
        {bs.map((b, j) => { const a = (j / n) * Math.PI * 2 - Math.PI / 2; return (
          <div key={b.id} className={`branch ${b.done ? "on" : ""}`} style={{ left: 50 + Math.cos(a) * 36 + "%", top: 50 + Math.sin(a) * 36 + "%", "--j": j }}>
            <button className="bt" onClick={() => { buzz(); setB((x) => x.map((y) => y.id === b.id ? { ...y, done: !y.done } : y)); if (!b.done) toast("Branch done"); }}>{b.done && <Icon n="check" s={12} w={2.6} />}{b.text}</button>
            <button className="bx" aria-label={`Remove ${b.text}`} onClick={() => setB((x) => x.filter((y) => y.id !== b.id))}><Icon n="x" s={11} w={2.4} /></button>
          </div>); })}
      </div>
      <AddRow placeholder={bs.length ? "Add a branch: a step, habit or milestone" : "First branch: what's one thing you'll do about this?"} onAdd={(v) => setB((x) => [...x, { id: nid(), text: v, done: false }])} />
      <div className="row sp mt8"><span className="faint small">Tap a branch to mark it done. Tap the name to rename.</span><button className="ghost sm danger" onClick={() => { if (confirm(`Remove "${g.title}" and its branches?`)) { remove("goals", id); onBack(); } }}>Remove goal</button></div>
    </div>
  );
}

function FocusMap() {
  const { L } = useStore(); const box = useRef(null); const [open, setOpen] = useState(null);
  const gs = live(L, "goals").sort((a, b) => (a[1].order || 0) - (b[1].order || 0));
  const name = setting(L, "name", "");
  const addGoal = (title) => {
    if (gs.length >= 7) return toast("Seven is plenty. Finish or remove one first.");
    const n = gs.length, a = (n / 6) * Math.PI * 2 - Math.PI / 2;
    update("goals", nid(), (z) => Object.assign(z, { title, x: 50 + Math.cos(a) * 33, y: 50 + Math.sin(a) * 33, branches: [], order: Date.now() }));
    buzz(12);
  };
  const og = open && gs.find(([id]) => id === open);
  return (
    <Card label="2027 focus map" icon="map" span={12} className="mapcard" delay={0} right={!og && <span className="faint small">drag to move · tap to open</span>}>
      {og ? <GoalView id={og[0]} g={og[1]} i={gs.indexOf(og)} onBack={() => setOpen(null)} /> : (
        <>
          <div className="mapw" ref={box}>
            <svg className="mlines" viewBox="0 0 100 100" preserveAspectRatio="none">{gs.map(([id, g], i) => <line key={id} x1="50" y1="50" x2={g.x} y2={g.y} style={{ "--i": i }} />)}</svg>
            <div className="mcenter"><b>{name ? `${name}'s` : "My"} 2027</b><small>{gs.length ? `${gs.length} focus${gs.length > 1 ? " areas" : ""}` : "add a goal"}</small></div>
            {gs.map(([id, g], i) => <GoalNode key={id} id={id} g={g} i={i} box={box} onOpen={setOpen} />)}
          </div>
          {!gs.length && <div className="row wrap gap6 center mb8">{SUGGEST.map((s) => <button key={s} className="chip" onClick={() => addGoal(s)}>+ {s}</button>)}</div>}
          <AddRow placeholder={gs.length ? "Add another 2027 goal" : "Or type your own goal"} onAdd={addGoal} />
        </>
      )}
    </Card>
  );
}

export const WHEEL = ["Body", "Mind", "Money", "Career", "Trading", "Family", "Growth", "Fun"];
function LifeWheel() {
  const { L } = useStore(); const w = get(L, "wheel", "main") || {}; const svg = useRef(null); const [drag, setDrag] = useState(null);
  const set = (a, v) => update("wheel", "main", (z) => { z[a] = v; z.on = todayK(); });
  const N = WHEEL.length, R = 38, pt = (i, v) => { const a = (i / N) * Math.PI * 2 - Math.PI / 2; return [50 + Math.cos(a) * R * (v / 10), 50 + Math.sin(a) * R * (v / 10)]; };
  const vals = WHEEL.map((a) => (drag && drag.a === a ? drag.v : Number(w[a]) || 0));
  const rated = WHEEL.filter((a) => w[a] > 0); const all = rated.length === N;
  const low = all ? WHEEL.reduce((m, a) => (w[a] < w[m] ? a : m), WHEEL[0]) : null;
  const move = (e, i, end) => {
    const r = svg.current.getBoundingClientRect(); const x = ((e.clientX - r.left) / r.width) * 100 - 50, y = ((e.clientY - r.top) / r.height) * 100 - 50;
    const a = (i / N) * Math.PI * 2 - Math.PI / 2; const proj = (x * Math.cos(a) + y * Math.sin(a)) / R;
    const v = Math.max(1, Math.min(10, Math.round(proj * 10)));
    if (end) { set(WHEEL[i], v); setDrag(null); } else setDrag({ a: WHEEL[i], v });
  };
  return (
    <>
      <Card label="Life wheel" icon="wheel" span={6} delay={80} right={w.on && <span className="faint small">updated {nice(w.on)}</span>}>
        <svg ref={svg} className="radar" viewBox="0 0 100 100">
          {[2, 4, 6, 8, 10].map((l) => <polygon key={l} points={WHEEL.map((_, i) => pt(i, l).join(",")).join(" ")} className="rgrid" />)}
          {WHEEL.map((_, i) => { const [x, y] = pt(i, 10); return <line key={i} x1="50" y1="50" x2={x} y2={y} className="rgrid" />; })}
          <polygon points={vals.map((v, i) => pt(i, v || 0.001).join(",")).join(" ")} className="rshape" />
          {WHEEL.map((a, i) => { const [x, y] = pt(i, 11.9); return <text key={a} x={x} y={y} className={`rlab ${low === a ? "low" : ""}`} textAnchor="middle" dominantBaseline="middle">{a.toUpperCase()} {vals[i] || ""}</text>; })}
          {vals.map((v, i) => { const [x, y] = pt(i, v || 0.001); return <circle key={i} cx={x} cy={y} r={v ? 2.6 : 1.6} className="rpt" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setDrag({ a: WHEEL[i], v: v || 1, i }); }} onPointerMove={(e) => drag && drag.i === i && move(e, i)} onPointerUp={(e) => drag && drag.i === i && move(e, i, true)} />; })}
        </svg>
        <p className="center small">{all ? <>Lowest right now: <b>{low}</b>. Start there.</> : <span className="faint">Rate each area from 1 to 10. Drag a dot or tap the bars.</span>}</p>
      </Card>
      <Card label="Rate each area" icon="spark" span={6} delay={140} right={<span className="faint small">tap a bar or drag the wheel</span>}>
        <div className="rates">{WHEEL.map((a) => { const v = Number(w[a]) || 0; return (
          <div className="rate" key={a}><div className="row sp"><span>{a}</span><b>{v || "–"}</b></div>
            <div className="cells">{Array.from({ length: 10 }, (_, j) => <button key={j} className={j < v ? "on" : ""} aria-label={`${a} ${j + 1}`} onClick={() => { buzz(); set(a, j + 1); }} style={{ "--j": j }} />)}</div></div>); })}</div>
      </Card>
    </>
  );
}

export default function Map2027() {
  return <div className="grid"><FocusMap /><LifeWheel /></div>;
}

// Draw on a picture: pen, line, arrow, horizontal level, zone box, text.
// Shapes are kept as data, so a marked-up picture can be opened again and edited.
// Pinch or use the zoom buttons to zoom; two fingers (or the Move tool) to pan.
import { useEffect, useRef, useState } from "react";

const COLORS = [["#22c55e", "Green"], ["#ef4444", "Red"], ["#3b82f6", "Blue"], ["#facc15", "Yellow"], ["#ffffff", "White"]];
const TOOLS = [["pen", "Pen", "M4 20c4-1 5-5 8-9s5-6 8-7"], ["line", "Line", "M5 19 19 5"], ["arrow", "Arrow", "M5 19 19 5M10 5h9v9"], ["hline", "Level", "M3 12h18"], ["box", "Zone", "M5 7h14v10H5z"], ["text", "Text", "M6 6h12M12 6v13"], ["move", "Move", "M12 3v18M3 12h18M12 3l-3 3m3-3 3 3M12 21l-3-3m3 3 3-3M3 12l3-3m-3 3 3 3M21 12l-3-3m3 3-3 3"]];
const MAX = 2600;

export default function MarkupEditor({ src, shapes: initial = [], onSave, onClose }) {
  const wrap = useRef(null), cv = useRef(null), img = useRef(null);
  const [size, setSize] = useState(null); // canvas size {w,h}
  const [tool, setTool] = useState("pen"); const [color, setColor] = useState(COLORS[0][0]); const [thick, setThick] = useState(false);
  const [hist, setHist] = useState({ past: [], now: initial, future: [] });
  const [view, setView] = useState({ s: 1, x: 0, y: 0 }); // zoom and pan on top of "fit"
  const [fit, setFit] = useState(1);
  const [draft, setDraft] = useState(null); // shape being drawn
  const [textAt, setTextAt] = useState(null); const [textVal, setTextVal] = useState("");
  const [saving, setSaving] = useState(false); const [err, setErr] = useState("");
  const ptrs = useRef(new Map()); const pinch = useRef(null); const pan = useRef(null);

  // Load the picture through a blob URL so the canvas can be exported.
  useEffect(() => {
    let off = false, obj = "";
    fetch(src).then((r) => r.blob()).then((b) => { obj = URL.createObjectURL(b); const im = new Image(); im.onload = () => { if (off) return; img.current = im; const k = Math.min(1, MAX / Math.max(im.width, im.height)); setSize({ w: Math.round(im.width * k), h: Math.round(im.height * k) }); }; im.src = obj; })
      .catch(() => setErr("Couldn't load the picture."));
    return () => { off = true; if (obj) URL.revokeObjectURL(obj); };
  }, [src]);

  // Fit the picture into the space available.
  useEffect(() => {
    if (!size || !wrap.current) return;
    const f = () => { const r = wrap.current.getBoundingClientRect(); setFit(Math.min(r.width / size.w, r.height / size.h)); };
    f(); const ro = new ResizeObserver(f); ro.observe(wrap.current); return () => ro.disconnect();
  }, [size]);

  // Redraw.
  useEffect(() => {
    const c = cv.current; if (!c || !size || !img.current) return;
    const g = c.getContext("2d"); g.clearRect(0, 0, size.w, size.h); g.drawImage(img.current, 0, 0, size.w, size.h);
    [...hist.now, ...(draft ? [draft] : [])].forEach((sh) => draw(g, sh, size));
  }, [size, hist, draft]);

  const lw = () => (size ? Math.max(2, size.w / (thick ? 180 : 420)) : 3);
  const toImg = (e) => { const r = cv.current.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * size.w, y: ((e.clientY - r.top) / r.height) * size.h }; };
  const commit = (next) => setHist((h) => ({ past: [...h.past, h.now], now: next, future: [] }));
  const undo = () => setHist((h) => (h.past.length ? { past: h.past.slice(0, -1), now: h.past[h.past.length - 1], future: [h.now, ...h.future] } : h));
  const redo = () => setHist((h) => (h.future.length ? { past: [...h.past, h.now], now: h.future[0], future: h.future.slice(1) } : h));

  /* pointer handling: one pointer draws (or pans with Move), two pointers pinch-zoom and pan */
  const down = (e) => {
    if (!size || textAt) return; e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId);
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.current.size === 2) { setDraft(null); const [a, b] = [...ptrs.current.values()]; pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, v: view }; return; }
    if (tool === "move") { pan.current = { x: e.clientX, y: e.clientY, v: view }; return; }
    const p = toImg(e), base = { color, w: lw() };
    if (tool === "text") { setTextAt(p); setTextVal(""); return; }
    if (tool === "pen") setDraft({ t: "pen", pts: [p], ...base });
    else if (tool === "hline") setDraft({ t: "hline", y: p.y, ...base });
    else setDraft({ t: tool, a: p, b: p, ...base });
  };
  const move = (e) => {
    if (!ptrs.current.has(e.pointerId)) return;
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch.current && ptrs.current.size === 2) {
      const [a, b] = [...ptrs.current.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); const P = pinch.current;
      const s = clamp(P.v.s * (d / P.d), 1, 6); setView({ s, x: P.v.x + ((a.x + b.x) / 2 - P.cx), y: P.v.y + ((a.y + b.y) / 2 - P.cy) }); return;
    }
    if (pan.current) { const P = pan.current; setView({ ...P.v, x: P.v.x + e.clientX - P.x, y: P.v.y + e.clientY - P.y }); return; }
    if (!draft) return; const p = toImg(e);
    if (draft.t === "pen") setDraft({ ...draft, pts: [...draft.pts, p] });
    else if (draft.t === "hline") setDraft({ ...draft, y: p.y });
    else setDraft({ ...draft, b: p });
  };
  const up = (e) => {
    ptrs.current.delete(e.pointerId);
    if (ptrs.current.size < 2) pinch.current = null;
    if (pan.current && !ptrs.current.size) { pan.current = null; return; }
    if (draft && !ptrs.current.size) {
      const tiny = draft.a && Math.hypot(draft.a.x - draft.b.x, draft.a.y - draft.b.y) < size.w / 150;
      if (!(tiny && draft.t !== "hline") && !(draft.t === "pen" && draft.pts.length < 2)) commit([...hist.now, draft]);
      setDraft(null);
    }
  };
  const wheel = (e) => { if (!size) return; e.preventDefault(); setView((v) => ({ ...v, s: clamp(v.s * (e.deltaY < 0 ? 1.12 : 1 / 1.12), 1, 6) })); };
  useEffect(() => { const el = wrap.current; if (!el) return; el.addEventListener("wheel", wheel, { passive: false }); return () => el.removeEventListener("wheel", wheel); }, [size]);
  useEffect(() => { const k = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); e.shiftKey ? redo() : undo(); } if (e.key === "Escape" && !textAt) onClose(); }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [textAt]);

  const addText = () => { if (textVal.trim()) commit([...hist.now, { t: "text", x: textAt.x, y: textAt.y, s: textVal.trim(), color, w: lw() }]); setTextAt(null); };
  const save = () => {
    setSaving(true); setErr("");
    cv.current.toBlob(async (blob) => {
      try { await onSave(blob, hist.now); } catch (e) { setErr(e.message || "Couldn't save."); setSaving(false); }
    }, "image/jpeg", 0.9);
  };

  const scale = fit * view.s;
  return (
    <div className="mk" role="dialog" aria-label="Mark up picture">
      <header className="mktop">
        <button className="rbtn" onClick={onClose}>Cancel</button>
        <div className="row" style={{ gap: 6, flexWrap: "nowrap" }}>
          <button className="rbtn" onClick={undo} disabled={!hist.past.length} aria-label="Undo">↶</button>
          <button className="rbtn" onClick={redo} disabled={!hist.future.length} aria-label="Redo">↷</button>
          <button className="rbtn" onClick={() => hist.now.length && commit([])} disabled={!hist.now.length}>Clear</button>
        </div>
        <button className="btn" onClick={save} disabled={saving || !size}>{saving ? "Saving…" : "Save"}</button>
      </header>
      <div className="mkstage" ref={wrap}>
        {!size && <p className="mkmsg">{err || "Loading the picture…"}</p>}
        {size && (
          <canvas ref={cv} width={size.w} height={size.h} className={`mkcv tool-${tool}`}
            style={{ width: size.w * scale, height: size.h * scale, transform: `translate(calc(-50% + ${view.x}px), calc(-50% + ${view.y}px))` }}
            onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
        )}
        {textAt && (
          <form className="mktext" onSubmit={(e) => { e.preventDefault(); addText(); }}>
            <input autoFocus value={textVal} onChange={(e) => setTextVal(e.target.value)} placeholder="Label, like sweep or entry" aria-label="Label text" />
            <button className="btn">Add</button><button type="button" className="rbtn" onClick={() => setTextAt(null)}>✕</button>
          </form>
        )}
        <div className="mkzoom">
          <button className="rbtn" onClick={() => setView((v) => ({ ...v, s: clamp(v.s / 1.25, 1, 6) }))} aria-label="Zoom out">−</button>
          <button className="rbtn" onClick={() => setView({ s: 1, x: 0, y: 0 })}>Fit</button>
          <button className="rbtn" onClick={() => setView((v) => ({ ...v, s: clamp(v.s * 1.25, 1, 6) }))} aria-label="Zoom in">+</button>
        </div>
        {err && size && <p className="mkmsg err">{err}</p>}
      </div>
      <footer className="mkbar">
        <div className="mktools">{TOOLS.map(([id, l, d]) => (
          <button key={id} className={tool === id ? "on" : ""} onClick={() => setTool(id)} aria-pressed={tool === id}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>{l}
          </button>
        ))}</div>
        <div className="mkcolors">
          {COLORS.map(([c, l]) => <button key={c} className={`sw ${color === c ? "on" : ""}`} style={{ background: c }} onClick={() => setColor(c)} aria-label={l} />)}
          <button className={`thick ${thick ? "on" : ""}`} onClick={() => setThick(!thick)} aria-pressed={thick}><span style={{ height: thick ? 6 : 2 }} />{thick ? "Thick" : "Thin"}</button>
        </div>
      </footer>
    </div>
  );
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function draw(g, s, size) {
  g.save(); g.strokeStyle = s.color; g.fillStyle = s.color; g.lineWidth = s.w; g.lineCap = "round"; g.lineJoin = "round";
  if (s.t === "pen") { g.beginPath(); s.pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.stroke(); }
  else if (s.t === "line" || s.t === "arrow") {
    g.beginPath(); g.moveTo(s.a.x, s.a.y); g.lineTo(s.b.x, s.b.y); g.stroke();
    if (s.t === "arrow") { const ang = Math.atan2(s.b.y - s.a.y, s.b.x - s.a.x), h = s.w * 5; g.beginPath(); g.moveTo(s.b.x, s.b.y); g.lineTo(s.b.x - h * Math.cos(ang - 0.45), s.b.y - h * Math.sin(ang - 0.45)); g.lineTo(s.b.x - h * Math.cos(ang + 0.45), s.b.y - h * Math.sin(ang + 0.45)); g.closePath(); g.fill(); }
  } else if (s.t === "hline") { g.beginPath(); g.moveTo(0, s.y); g.lineTo(size.w, s.y); g.stroke(); }
  else if (s.t === "box") {
    const x = Math.min(s.a.x, s.b.x), y = Math.min(s.a.y, s.b.y), w = Math.abs(s.a.x - s.b.x), h = Math.abs(s.a.y - s.b.y);
    g.globalAlpha = 0.22; g.fillRect(x, y, w, h); g.globalAlpha = 1; g.lineWidth = Math.max(1.5, s.w * 0.7); g.strokeRect(x, y, w, h);
  } else if (s.t === "text") {
    const fs = Math.max(14, size.w / 38); g.font = `700 ${fs}px Figtree, system-ui, sans-serif`; g.textBaseline = "middle";
    const tw = g.measureText(s.s).width, pad = fs * 0.35;
    g.fillStyle = "rgba(15,18,16,.78)"; roundRect(g, s.x - pad, s.y - fs * 0.7, tw + pad * 2, fs * 1.4, fs * 0.3); g.fill();
    g.fillStyle = s.color; g.fillText(s.s, s.x, s.y);
  }
  g.restore();
}
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

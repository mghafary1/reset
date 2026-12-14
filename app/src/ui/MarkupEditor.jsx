// Draw on a picture: pen, line, arrow, horizontal level, zone box, text.
// Every shape can carry a label (above or below it) with its own size.
// Tap a shape with Select (or right after drawing it) to label, recolour, resize text, move or delete it.
// Shapes are kept as data, so a marked-up picture can be opened again and edited.
// Pinch or use the zoom buttons to zoom; two fingers (or the Move tool) to pan.
import { useEffect, useRef, useState } from "react";

const COLORS = [["#22c55e", "Green"], ["#ef4444", "Red"], ["#3b82f6", "Blue"], ["#facc15", "Yellow"], ["#ffffff", "White"]];
const TOOLS = [
  ["select", "Select", "M5 3l13 8-6 1.5L9.5 19z"],
  ["pen", "Pen", "M4 20c4-1 5-5 8-9s5-6 8-7"],
  ["line", "Line", "M5 19 19 5"],
  ["arrow", "Arrow", "M5 19 19 5M10 5h9v9"],
  ["hline", "Level", "M3 12h18"],
  ["box", "Zone", "M5 7h14v10H5z"],
  ["text", "Text", "M6 6h12M12 6v13"],
  ["move", "Move", "M12 3v18M3 12h18M12 3l-3 3m3-3 3 3M12 21l-3-3m3 3 3-3M3 12l3-3m-3 3 3 3M21 12l-3-3m3 3-3 3"]
];
const SIZES = [["s", "S", 0.72], ["m", "M", 1], ["l", "L", 1.45]];
const MAX = 2600;

export default function MarkupEditor({ src, shapes: initial = [], onSave, onClose }) {
  const wrap = useRef(null), cv = useRef(null), img = useRef(null);
  const [size, setSize] = useState(null);
  const [tool, setTool] = useState("hline"); const [color, setColor] = useState(COLORS[0][0]); const [thick, setThick] = useState(false);
  const [hist, setHist] = useState({ past: [], now: initial, future: [] });
  const [sel, setSel] = useState(-1); // index of the selected shape
  const [view, setView] = useState({ s: 1, x: 0, y: 0 });
  const [fit, setFit] = useState(1);
  const [draft, setDraft] = useState(null);
  const [textAt, setTextAt] = useState(null); const [textVal, setTextVal] = useState("");
  const [saving, setSaving] = useState(false); const [err, setErr] = useState("");
  const ptrs = useRef(new Map()); const pinch = useRef(null); const pan = useRef(null); const drag = useRef(null);
  const before = useRef(null); // shapes before a label edit started (one undo step per edit)

  useEffect(() => {
    let off = false, obj = "";
    fetch(src).then((r) => r.blob()).then((b) => { obj = URL.createObjectURL(b); const im = new Image(); im.onload = () => { if (off) return; img.current = im; const k = Math.min(1, MAX / Math.max(im.width, im.height)); setSize({ w: Math.round(im.width * k), h: Math.round(im.height * k) }); }; im.src = obj; })
      .catch(() => setErr("Couldn't load the picture."));
    return () => { off = true; if (obj) URL.revokeObjectURL(obj); };
  }, [src]);

  useEffect(() => {
    if (!size || !wrap.current) return;
    const f = () => { const r = wrap.current.getBoundingClientRect(); setFit(Math.min(r.width / size.w, r.height / size.h)); };
    f(); const ro = new ResizeObserver(f); ro.observe(wrap.current); return () => ro.disconnect();
  }, [size]);

  useEffect(() => {
    const c = cv.current; if (!c || !size || !img.current) return;
    const g = c.getContext("2d"); g.clearRect(0, 0, size.w, size.h); g.drawImage(img.current, 0, 0, size.w, size.h);
    hist.now.forEach((sh) => draw(g, sh, size));
    if (draft) draw(g, draft, size);
    if (sel >= 0 && hist.now[sel]) outline(g, hist.now[sel], size);
  }, [size, hist, draft, sel]);

  const lw = () => (size ? Math.max(2, size.w / (thick ? 180 : 420)) : 3);
  const toImg = (e) => { const r = cv.current.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * size.w, y: ((e.clientY - r.top) / r.height) * size.h }; };
  const commit = (next) => setHist((h) => ({ past: [...h.past, h.now], now: next, future: [] }));
  const undo = () => { setSel(-1); setHist((h) => (h.past.length ? { past: h.past.slice(0, -1), now: h.past[h.past.length - 1], future: [h.now, ...h.future] } : h)); };
  const redo = () => { setSel(-1); setHist((h) => (h.future.length ? { past: [...h.past, h.now], now: h.future[0], future: h.future.slice(1) } : h)); };

  /** Change the selected shape. Typing goes into one undo step. */
  const patchSel = (p, live) => {
    if (sel < 0) return;
    if (live) {
      if (!before.current) before.current = hist.now;
      setHist((h) => ({ ...h, now: h.now.map((s, i) => (i === sel ? { ...s, ...p } : s)) }));
    } else {
      const base = before.current || hist.now; before.current = null;
      setHist((h) => ({ past: [...h.past, base], now: h.now.map((s, i) => (i === sel ? { ...s, ...p } : s)), future: [] }));
    }
  };
  const endTyping = () => { if (before.current) { const base = before.current; before.current = null; setHist((h) => ({ past: [...h.past, base], now: h.now, future: [] })); } };
  const deselect = () => { endTyping(); setSel(-1); };

  const down = (e) => {
    if (!size || textAt) return; e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId);
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.current.size === 2) { setDraft(null); drag.current = null; const [a, b] = [...ptrs.current.values()]; pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, v: view }; return; }
    if (tool === "move") { pan.current = { x: e.clientX, y: e.clientY, v: view }; return; }
    const p = toImg(e);
    if (tool === "select") {
      const i = hitTest(hist.now, p, size, fit * view.s);
      endTyping(); setSel(i);
      if (i >= 0) drag.current = { p, orig: hist.now[i], base: hist.now, moved: false };
      return;
    }
    deselect();
    const base = { color, w: lw(), label: "", lpos: "above", lsize: "m" };
    if (tool === "text") { setTextAt(p); setTextVal(""); return; }
    if (tool === "pen") setDraft({ ...base, t: "pen", pts: [p] });
    else if (tool === "hline") setDraft({ ...base, t: "hline", y: p.y, lalign: "left" });
    else setDraft({ ...base, t: tool, a: p, b: p });
  };
  const move = (e) => {
    if (!ptrs.current.has(e.pointerId)) return;
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch.current && ptrs.current.size === 2) {
      const [a, b] = [...ptrs.current.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); const P = pinch.current;
      const s = clamp(P.v.s * (d / P.d), 1, 6); setView({ s, x: P.v.x + ((a.x + b.x) / 2 - P.cx), y: P.v.y + ((a.y + b.y) / 2 - P.cy) }); return;
    }
    if (pan.current) { const P = pan.current; setView({ ...P.v, x: P.v.x + e.clientX - P.x, y: P.v.y + e.clientY - P.y }); return; }
    const p = toImg(e);
    if (drag.current) {
      const D = drag.current; const dx = p.x - D.p.x, dy = p.y - D.p.y; if (Math.hypot(dx, dy) > 2) D.moved = true;
      setHist((h) => ({ ...h, now: h.now.map((s, i) => (i === sel ? shift(D.orig, dx, dy) : s)) })); return;
    }
    if (!draft) return;
    if (draft.t === "pen") setDraft({ ...draft, pts: [...draft.pts, p] });
    else if (draft.t === "hline") setDraft({ ...draft, y: p.y });
    else setDraft({ ...draft, b: p });
  };
  const up = (e) => {
    ptrs.current.delete(e.pointerId);
    if (ptrs.current.size < 2) pinch.current = null;
    if (pan.current && !ptrs.current.size) { pan.current = null; return; }
    if (drag.current && !ptrs.current.size) { const D = drag.current; drag.current = null; if (D.moved) setHist((h) => ({ past: [...h.past, D.base], now: h.now, future: [] })); return; }
    if (draft && !ptrs.current.size) {
      const tiny = draft.a && Math.hypot(draft.a.x - draft.b.x, draft.a.y - draft.b.y) < size.w / 150;
      if (!(tiny && draft.t !== "hline") && !(draft.t === "pen" && draft.pts.length < 2)) { commit([...hist.now, draft]); setSel(hist.now.length); }
      setDraft(null);
    }
  };
  const wheel = (e) => { if (!size) return; e.preventDefault(); setView((v) => ({ ...v, s: clamp(v.s * (e.deltaY < 0 ? 1.12 : 1 / 1.12), 1, 6) })); };
  useEffect(() => { const el = wrap.current; if (!el) return; el.addEventListener("wheel", wheel, { passive: false }); return () => el.removeEventListener("wheel", wheel); }, [size]);
  useEffect(() => {
    const k = (e) => {
      if (/INPUT|TEXTAREA/.test((e.target || {}).tagName)) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); e.shiftKey ? redo() : undo(); }
      if ((e.key === "Delete" || e.key === "Backspace") && sel >= 0) { commit(hist.now.filter((_, i) => i !== sel)); setSel(-1); }
      if (e.key === "Escape" && !textAt) sel >= 0 ? deselect() : onClose();
    };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, [textAt, sel, hist]);

  const addText = () => { if (textVal.trim()) { commit([...hist.now, { t: "text", x: textAt.x, y: textAt.y, s: textVal.trim(), color, w: lw(), lsize: "m" }]); setSel(hist.now.length); } setTextAt(null); };
  const save = () => {
    deselect(); setSaving(true); setErr("");
    // Export from a clean copy, so the selection outline never ends up in the picture.
    const c = document.createElement("canvas"); c.width = size.w; c.height = size.h; const g = c.getContext("2d");
    g.drawImage(img.current, 0, 0, size.w, size.h); hist.now.forEach((sh) => draw(g, sh, size));
    c.toBlob(async (blob) => {
      try { await onSave(blob, hist.now); } catch (e) { setErr(e.message || "Couldn't save."); setSaving(false); }
    }, "image/jpeg", 0.9);
  };

  const S = sel >= 0 ? hist.now[sel] : null;
  const scale = fit * view.s;
  return (
    <div className="mk" role="dialog" aria-label="Mark up picture">
      <header className="mktop">
        <button className="rbtn" onClick={onClose}>Cancel</button>
        <div className="row" style={{ gap: 6, flexWrap: "nowrap" }}>
          <button className="rbtn" onClick={undo} disabled={!hist.past.length} aria-label="Undo">↶</button>
          <button className="rbtn" onClick={redo} disabled={!hist.future.length} aria-label="Redo">↷</button>
          <button className="rbtn" onClick={() => { if (hist.now.length) { commit([]); setSel(-1); } }} disabled={!hist.now.length}>Clear</button>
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
            <input autoFocus value={textVal} onChange={(e) => setTextVal(e.target.value)} placeholder="Text, like sweep or entry" aria-label="Text" />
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
        {S ? (
          /* properties of the selected shape */
          <div className="mkprops">
            <div className="row" style={{ flexWrap: "nowrap", gap: 8 }}>
              <input value={S.t === "text" ? S.s : S.label || ""} placeholder={S.t === "hline" ? "Name this level, like Asia high" : S.t === "box" ? "Name this zone, like FVG" : "Add a label"}
                onChange={(e) => patchSel(S.t === "text" ? { s: e.target.value } : { label: e.target.value }, true)} onBlur={endTyping} aria-label="Label" />
              <button className="btn" onClick={deselect}>Done</button>
            </div>
            <div className="mkrow">
              {S.t !== "text" && <div className="seg">{[["above", "Above"], ["below", "Below"]].map(([v, l]) => <button key={v} className={(S.lpos || "above") === v ? "on" : ""} onClick={() => patchSel({ lpos: v })}>{l}</button>)}</div>}
              {S.t === "hline" && <div className="seg">{[["left", "Left"], ["center", "Middle"], ["right", "Right"]].map(([v, l]) => <button key={v} className={(S.lalign || "left") === v ? "on" : ""} onClick={() => patchSel({ lalign: v })}>{l}</button>)}</div>}
              <div className="seg">{SIZES.map(([v, l]) => <button key={v} className={(S.lsize || "m") === v ? "on" : ""} onClick={() => patchSel({ lsize: v })} aria-label={`Text size ${l}`}>{l}</button>)}</div>
            </div>
            <div className="mkcolors">
              {COLORS.map(([c, l]) => <button key={c} className={`sw ${S.color === c ? "on" : ""}`} style={{ background: c }} onClick={() => patchSel({ color: c })} aria-label={l} />)}
              {S.t !== "text" && <button className={`thick ${S.w > size.w / 300 ? "on" : ""}`} onClick={() => patchSel({ w: S.w > size.w / 300 ? Math.max(2, size.w / 420) : Math.max(2, size.w / 180) })}><span style={{ height: S.w > size.w / 300 ? 6 : 2 }} />{S.w > size.w / 300 ? "Thick" : "Thin"}</button>}
              <button className="thick del" onClick={() => { commit(hist.now.filter((_, i) => i !== sel)); setSel(-1); }}>Delete</button>
            </div>
            <div className="mkhint">Drag it with Select to move it.</div>
          </div>
        ) : (
          <>
            <div className="mktools">{TOOLS.map(([id, l, d]) => (
              <button key={id} className={tool === id ? "on" : ""} onClick={() => setTool(id)} aria-pressed={tool === id}>
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>{l}
              </button>
            ))}</div>
            <div className="mkcolors">
              {COLORS.map(([c, l]) => <button key={c} className={`sw ${color === c ? "on" : ""}`} style={{ background: c }} onClick={() => setColor(c)} aria-label={l} />)}
              <button className={`thick ${thick ? "on" : ""}`} onClick={() => setThick(!thick)} aria-pressed={thick}><span style={{ height: thick ? 6 : 2 }} />{thick ? "Thick" : "Thin"}</button>
            </div>
          </>
        )}
      </footer>
    </div>
  );
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fsOf = (s, size) => Math.max(13, size.w / 40) * (SIZES.find((x) => x[0] === (s.lsize || "m")) || SIZES[1])[2];

function shift(s, dx, dy) {
  if (s.t === "pen") return { ...s, pts: s.pts.map((p) => ({ x: p.x + dx, y: p.y + dy })) };
  if (s.t === "hline") return { ...s, y: s.y + dy };
  if (s.t === "text") return { ...s, x: s.x + dx, y: s.y + dy };
  return { ...s, a: { x: s.a.x + dx, y: s.a.y + dy }, b: { x: s.b.x + dx, y: s.b.y + dy } };
}
function distSeg(p, a, b) { const l2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2; if (!l2) return Math.hypot(p.x - a.x, p.y - a.y); const t = clamp(((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / l2, 0, 1); return Math.hypot(p.x - (a.x + t * (b.x - a.x)), p.y - (a.y + t * (b.y - a.y))); }
/** Which shape is under point p (topmost first). Tolerance grows when zoomed out. */
function hitTest(shapes, p, size, scale) {
  const tol = Math.max(10, 16 / scale);
  for (let i = shapes.length - 1; i >= 0; i--) {
    const s = shapes[i];
    if (s.t === "hline" && Math.abs(p.y - s.y) < tol) return i;
    if ((s.t === "line" || s.t === "arrow") && distSeg(p, s.a, s.b) < tol) return i;
    if (s.t === "pen" && s.pts.some((q, j) => j && distSeg(p, s.pts[j - 1], q) < tol)) return i;
    if (s.t === "box") { const x = Math.min(s.a.x, s.b.x) - tol, y = Math.min(s.a.y, s.b.y) - tol, w = Math.abs(s.a.x - s.b.x) + tol * 2, h = Math.abs(s.a.y - s.b.y) + tol * 2; if (p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h) return i; }
    if (s.t === "text") { const fs = fsOf(s, size); const w = s.s.length * fs * 0.6 + fs; if (p.x >= s.x - fs * 0.5 && p.x <= s.x + w && Math.abs(p.y - s.y) < fs) return i; }
    const lb = labelBox(s, size); if (lb && p.x >= lb.x && p.x <= lb.x + lb.w && p.y >= lb.y && p.y <= lb.y + lb.h) return i;
  }
  return -1;
}

/** Where a shape's label goes: { x, y (centre line), align }. */
function labelAt(s, size) {
  const fs = fsOf(s, size), gap = fs * 0.9 + s.w, below = (s.lpos || "above") === "below";
  if (s.t === "hline") { const al = s.lalign || "left"; return { x: al === "left" ? fs * 0.6 : al === "right" ? size.w - fs * 0.6 : size.w / 2, y: s.y + (below ? gap : -gap), align: al }; }
  if (s.t === "box") { const x = Math.min(s.a.x, s.b.x), y1 = Math.min(s.a.y, s.b.y), y2 = Math.max(s.a.y, s.b.y); return { x: x + fs * 0.2, y: below ? y2 + gap : y1 - gap, align: "left" }; }
  if (s.t === "line" || s.t === "arrow") { const mx = (s.a.x + s.b.x) / 2, my = (s.a.y + s.b.y) / 2; return { x: mx, y: my + (below ? gap : -gap), align: "center" }; }
  if (s.t === "pen") { const ys = s.pts.map((p) => p.y), xs = s.pts.map((p) => p.x); return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: below ? Math.max(...ys) + gap : Math.min(...ys) - gap, align: "center" }; }
  return null;
}
function labelBox(s, size) {
  if (s.t === "text" || !s.label) return null;
  const L = labelAt(s, size), fs = fsOf(s, size), w = s.label.length * fs * 0.6 + fs * 0.7;
  const x = L.align === "left" ? L.x - fs * 0.35 : L.align === "right" ? L.x - w + fs * 0.35 : L.x - w / 2;
  return { x, y: L.y - fs * 0.7, w, h: fs * 1.4 };
}

function pill(g, text, x, y, fs, color, align) {
  g.font = `700 ${fs}px Figtree, system-ui, sans-serif`; g.textBaseline = "middle";
  const tw = g.measureText(text).width, pad = fs * 0.35;
  const left = align === "left" ? x : align === "right" ? x - tw : x - tw / 2;
  g.fillStyle = "rgba(15,18,16,.78)"; roundRect(g, left - pad, y - fs * 0.7, tw + pad * 2, fs * 1.4, fs * 0.3); g.fill();
  g.fillStyle = color; g.textAlign = "left"; g.fillText(text, left, y);
}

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
  } else if (s.t === "text") { pill(g, s.s, s.x, s.y, fsOf(s, size), s.color, "left"); }
  if (s.t !== "text" && s.label) { const L = labelAt(s, size); pill(g, s.label, L.x, L.y, fsOf(s, size), s.color, L.align); }
  g.restore();
}
/** Dashed box around the selected shape. */
function outline(g, s, size) {
  let x1, y1, x2, y2; const pad = Math.max(6, size.w / 200);
  if (s.t === "hline") { x1 = 0; x2 = size.w; y1 = y2 = s.y; }
  else if (s.t === "pen") { const xs = s.pts.map((p) => p.x), ys = s.pts.map((p) => p.y); x1 = Math.min(...xs); x2 = Math.max(...xs); y1 = Math.min(...ys); y2 = Math.max(...ys); }
  else if (s.t === "text") { const fs = fsOf(s, size); g.font = `700 ${fs}px Figtree, system-ui, sans-serif`; x1 = s.x; x2 = s.x + g.measureText(s.s).width; y1 = s.y - fs * 0.7; y2 = s.y + fs * 0.7; }
  else { x1 = Math.min(s.a.x, s.b.x); x2 = Math.max(s.a.x, s.b.x); y1 = Math.min(s.a.y, s.b.y); y2 = Math.max(s.a.y, s.b.y); }
  const lb = labelBox(s, size); if (lb) { x1 = Math.min(x1, lb.x); x2 = Math.max(x2, lb.x + lb.w); y1 = Math.min(y1, lb.y); y2 = Math.max(y2, lb.y + lb.h); }
  g.save(); g.setLineDash([size.w / 160, size.w / 220]); g.lineWidth = Math.max(1.5, size.w / 900); g.strokeStyle = "#fff"; g.shadowColor = "rgba(0,0,0,.8)"; g.shadowBlur = 4;
  g.strokeRect(x1 - pad, y1 - pad, x2 - x1 + pad * 2, y2 - y1 + pad * 2); g.restore();
}
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

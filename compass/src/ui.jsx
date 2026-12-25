// Shared pieces every section builds from.
import { useEffect, useRef, useState } from "react";
import { onToast, buzz } from "./lib/store.js";

const P = {
  sun: "M12 4V2M12 22v-2M4 12H2M22 12h-2M5.6 5.6 4.2 4.2M19.8 19.8l-1.4-1.4M5.6 18.4l-1.4 1.4M19.8 4.2l-1.4 1.4M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z",
  moon: "M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z",
  map: "M12 12m-3 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0M12 3v6M12 15v6M3 12h6M15 12h6",
  wallet: "M3 7h15a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7Zm0 0 1-2a2 2 0 0 1 2-1h10M16 14h2",
  brief: "M4 8h16v11H4zM9 8V5h6v3M4 13h16",
  chart: "M4 19V5M4 19h16M8 15l3-4 3 2 4-6",
  body: "M12 5a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM6 9l6 1 6-1M12 10v5l-3 7M12 15l3 7",
  mind: "M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 3 4 3 3 0 0 0 5 1V5a3 3 0 0 0-3-1Zm6 0a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-3 4 3 3 0 0 1-5 1",
  people: "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM3 20a6 6 0 0 1 12 0M16 11a3 3 0 1 0 0-6M17 14a5 5 0 0 1 4 6",
  reset: "M4 12a8 8 0 1 0 3-6.2M4 4v4h4",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  check: "M5 12.5l4.5 4.5L19 7.5",
  x: "M6 6l12 12M18 6 6 18",
  pen: "M4 20h4L19 9l-4-4L4 16v4Z",
  flame: "M12 22c4 0 7-3 7-7 0-5-4-7-5-12-3 3-5 6-5 9-1-1-2-2-2-4-2 2-2 4-2 7 0 4 3 7 7 7Z",
  heart: "M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10Z",
  bolt: "M13 2 4 14h7l-1 8 9-12h-7l1-8Z",
  book: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5Zm0 16a2 2 0 0 1 2-2h13",
  cal: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  shield: "M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Z",
  target: "M12 12m-8 0a8 8 0 1 0 16 0 8 8 0 1 0-16 0M12 12m-4 0a4 4 0 1 0 8 0 4 4 0 1 0-8 0M12 12h.01",
  gear: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7 7 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z",
  arrow: "M5 12h14M13 6l6 6-6 6",
  back: "M19 12H5M11 6l-6 6 6 6",
  spark: "M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6",
  link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  wheel: "M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9L12 3ZM12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9",
  note: "M5 4h10l4 4v12H5zM15 4v4h4M8 12h8M8 16h5"
};
export const Icon = ({ n, s = 18, w = 1.8 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[n] || ""} /></svg>
);

export function Card({ label, icon, right, children, className = "", span, style, onClick, delay = 0 }) {
  return (
    <section className={`card ${span ? "s" + span : ""} ${className}`} style={{ "--d": delay + "ms", ...style }} onClick={onClick}>
      {(label || right) && <header className="ch">{label && <span className="lbl">{icon && <i className="lic"><Icon n={icon} s={13} w={2} /></i>}{label}</span>}{right && <span className="chr">{right}</span>}</header>}
      {children}
    </section>
  );
}

/** Animated progress ring. v from 0 to 1. */
export function Ring({ v = 0, size = 120, stroke = 9, children, color = "var(--acc)" }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const [shown, setShown] = useState(0);
  useEffect(() => { const t = requestAnimationFrame(() => setShown(Math.max(0, Math.min(1, v)))); return () => cancelAnimationFrame(t); }, [v]);
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,.07)" strokeWidth={stroke} fill="none" />
        <circle className="ringv" cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - shown)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <div className="ringc">{children}</div>
    </div>
  );
}

/** Round checkbox with a little pop. */
export function Check({ on, onChange, label, sub, strike = true }) {
  return (
    <button type="button" className={`chk ${on ? "on" : ""} ${strike ? "st" : ""}`} onClick={() => { buzz(); onChange(!on); }} aria-pressed={!!on}>
      <span className="box"><Icon n="check" s={14} w={2.6} /></span>
      <span className="ct"><span className="cl">{label}</span>{sub && <span className="cs">{sub}</span>}</span>
    </button>
  );
}

/** A row of dots to pick 1..n (tap the same one again to clear). */
export function Dots({ value, onChange, n = 5, labels }) {
  return (
    <div className="dots" role="radiogroup">
      {Array.from({ length: n }, (_, i) => (
        <button type="button" key={i} role="radio" aria-checked={value === i + 1} aria-label={labels ? labels[i] : String(i + 1)} className={value && i < value ? "on" : ""} onClick={() => { buzz(); onChange(value === i + 1 ? 0 : i + 1); }} style={{ "--i": i }} />
      ))}
    </div>
  );
}

export function Stepper({ onMinus, onPlus, children }) {
  return (
    <div className="step">
      <button type="button" className="rb" onClick={() => { buzz(); onMinus(); }} aria-label="Less"><Icon n="minus" s={16} w={2.4} /></button>
      <div className="stv">{children}</div>
      <button type="button" className="rb acc" onClick={() => { buzz(); onPlus(); }} aria-label="More"><Icon n="plus" s={16} w={2.4} /></button>
    </div>
  );
}

export function Seg({ value, onChange, options }) {
  const i = Math.max(0, options.findIndex((o) => (o[0] ?? o) === value));
  return (
    <div className="seg" style={{ "--n": options.length, "--i": i }}>
      <i className="segk" />
      {options.map((o) => { const v = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o; return <button type="button" key={v} className={v === value ? "on" : ""} onClick={() => { buzz(); onChange(v); }}>{l}</button>; })}
    </div>
  );
}

export function Sheet({ open, onClose, title, children }) {
  const [show, setShow] = useState(open);
  useEffect(() => { if (open) setShow(true); else { const t = setTimeout(() => setShow(false), 260); return () => clearTimeout(t); } }, [open]);
  useEffect(() => { if (!open) return; const k = (e) => e.key === "Escape" && onClose(); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [open, onClose]);
  if (!show) return null;
  return (
    <div className={`sheetw ${open ? "in" : "out"}`} onClick={onClose}>
      <div className="sheet" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        <div className="sh"><h3>{title}</h3><button className="ib" onClick={onClose} aria-label="Close"><Icon n="x" /></button></div>
        {children}
      </div>
    </div>
  );
}

export const Empty = ({ children, icon = "spark", action }) => (
  <div className="empty"><i><Icon n={icon} s={20} /></i><p>{children}</p>{action}</div>
);
export const Field = ({ label, children, full }) => <label className={`fld ${full ? "full" : ""}`}><span>{label}</span>{children}</label>;

/** Small bars, for a week of values. vals: [{k, v, label}] with v from 0 to 1 (null = nothing logged). */
export function Bars({ vals, h = 56 }) {
  return (
    <div className="bars" style={{ height: h }}>
      {vals.map((x, i) => (
        <div className={`bar ${x.today ? "now" : ""}`} key={x.k || i} title={x.title}>
          <i style={{ height: x.v == null ? "6%" : Math.max(8, x.v * 100) + "%", opacity: x.v == null ? 0.25 : 1, "--i": i }} />
          <span>{x.label}</span>
        </div>
      ))}
    </div>
  );
}

/** Inline edit: shows text, tap to edit, Enter or blur saves. */
export function Editable({ value, onSave, placeholder, className = "" }) {
  const [ed, setEd] = useState(false); const [v, setV] = useState(value || ""); const r = useRef(null);
  useEffect(() => setV(value || ""), [value]);
  useEffect(() => { if (ed && r.current) r.current.focus(); }, [ed]);
  if (!ed) return <button type="button" className={`edt ${value ? "" : "ph"} ${className}`} onClick={() => setEd(true)}>{value || placeholder}</button>;
  const done = () => { setEd(false); if (v.trim() !== (value || "")) onSave(v.trim()); };
  return <input ref={r} className={`edti ${className}`} value={v} placeholder={placeholder} onChange={(e) => setV(e.target.value)} onBlur={done} onKeyDown={(e) => { if (e.key === "Enter") done(); if (e.key === "Escape") { setV(value || ""); setEd(false); } }} />;
}

/** Text input with an add button; Enter adds. */
export function AddRow({ placeholder, onAdd, button = "Add" }) {
  const [v, setV] = useState("");
  const go = (e) => { e && e.preventDefault(); if (!v.trim()) return; onAdd(v.trim()); setV(""); buzz(); };
  return (
    <form className="addrow" onSubmit={go}>
      <input value={v} onChange={(e) => setV(e.target.value)} placeholder={placeholder} />
      <button className="rb acc" aria-label={button}><Icon n="plus" s={16} w={2.4} /></button>
    </form>
  );
}

export const money = (n, cents) => { const v = Number(n) || 0; return (v < 0 ? "−$" : "$") + Math.abs(v).toLocaleString(undefined, { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 }); };
export const num = (v) => { const n = parseFloat(String(v).replace(/[^0-9.\-]/g, "")); return isFinite(n) ? n : 0; };

export function ToastHost() {
  const [t, setT] = useState(null);
  useEffect(() => { let tm; onToast((x) => { setT({ x, id: Date.now() }); clearTimeout(tm); tm = setTimeout(() => setT(null), 2400); }); }, []);
  return <div className={`toast ${t ? "in" : ""}`} role="status">{t && t.x}</div>;
}

/** Counts up to a number when it changes. */
export function CountUp({ to = 0, dec = 0 }) {
  const [v, setV] = useState(to); const from = useRef(to);
  useEffect(() => {
    const a = from.current, b = Number(to) || 0, t0 = performance.now(); let raf;
    const step = (t) => { const p = Math.min(1, (t - t0) / 600), e = 1 - Math.pow(1 - p, 3); setV(a + (b - a) * e); if (p < 1) raf = requestAnimationFrame(step); else from.current = b; };
    raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf);
  }, [to]);
  return <>{Number(v).toFixed(dec)}</>;
}

/** Input that saves when you leave it or press Enter, not on every key. */
export function BufInput({ value, onSave, area, ...rest }) {
  const [v, setV] = useState(value || ""); const focused = useRef(false);
  useEffect(() => { if (!focused.current) setV(value || ""); }, [value]);
  const done = () => { focused.current = false; if ((v || "") !== (value || "")) onSave(v); };
  const P = { value: v, onChange: (e) => setV(e.target.value), onFocus: () => (focused.current = true), onBlur: done, ...rest };
  return area ? <textarea {...P} /> : <input {...P} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />;
}

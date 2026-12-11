// Notes: write in any order, read it back as clean bullet points. Categories, tags, pictures.
import { useEffect, useMemo, useRef, useState } from "react";
import { useStore, live, update, remove, images } from "../lib/store.js";
import { nid, todayK, nice } from "../lib/dates.js";
import { PageHead, Empty, DeleteButton, toast } from "../ui/ui.jsx";
import Icon from "../ui/icons.jsx";
import MarkupEditor from "../ui/MarkupEditor.jsx";

// A picture shows its marked-up copy when there is one.
const shown = (n, p) => (n.marks && n.marks[p] && n.marks[p].path) || p;
const markPaths = (n, keep = []) => Object.entries(n.marks || {}).filter(([p]) => !keep.includes(p)).map(([, m]) => m.path);

// Sections. Add or rename here: [id, label, colour, short line]
export const CATS = [
  ["trading", "Trading", "var(--forest)", "Concepts, setups, rules, chart examples"],
  ["life", "Life", "var(--ember)", "Faith, health, habits, people, the reset"],
  ["general", "General", "var(--blue)", "Everything else: ideas, work, reading"]
];
// Older notes used more categories; they land in one of the three.
const OLD = { faith: "life", health: "life", work: "general", reading: "general", ideas: "general", other: "general" };
const secOf = (c) => (CATS.some((x) => x[0] === c) ? c : OLD[c] || "general");
const catOf = (id) => CATS.find((c) => c[0] === secOf(id));
const tagsOf = (n) => String(n.tags || "").split(",").map((t) => t.trim()).filter(Boolean);

/* ---------- turning raw text into tidy bullets ----------
   # Heading  or a line ending with ":"   -> section heading
   - item, * item, • item, 1. item, plain line   -> bullet
   indented (2+ spaces or a tab) or "--"   -> sub-bullet
   "Term: explanation" with a short term   -> the term in bold
   > something   -> highlighted key point                      */
export function parse(body) {
  const out = [];
  for (const raw of String(body || "").split(/\r?\n/)) {
    if (!raw.trim()) continue;
    const indent = /^(\s{2,}|\t)/.test(raw) || /^\s*--\s/.test(raw);
    let t = raw.trim();
    if (/^#{1,3}\s+/.test(t)) { out.push({ k: "h", t: t.replace(/^#+\s+/, "") }); continue; }
    if (/^>\s*/.test(t)) { out.push({ k: "key", t: t.replace(/^>\s*/, "") }); continue; }
    t = t.replace(/^(--|[-*•]|\d+[.)])\s+/, "");
    if (/:$/.test(t) && t.length < 60 && !indent) { out.push({ k: "h", t: t.slice(0, -1) }); continue; }
    const m = t.match(/^([^:]{1,32}):\s+(.+)$/);
    out.push({ k: indent ? "sub" : "li", term: m ? m[1] : "", t: m ? m[2] : t });
  }
  return out;
}
function Bullets({ body, limit }) {
  const items = parse(body); const shown = limit ? items.slice(0, limit) : items;
  if (!items.length) return <p className="mute" style={{ margin: 0 }}>No text yet.</p>;
  return (
    <div className="bul">
      {shown.map((x, i) => x.k === "h" ? <h4 key={i}>{x.t}</h4>
        : x.k === "key" ? <div key={i} className="keypt">{x.t}</div>
        : <div key={i} className={x.k === "sub" ? "bi sub" : "bi"}>{x.term && <b>{x.term}: </b>}{x.t}</div>)}
      {limit && items.length > limit && <div className="mute more">+ {items.length - limit} more</div>}
    </div>
  );
}

/* ---------- pictures ---------- */
function Img({ path, onOpen, className = "" }) {
  const [url, setUrl] = useState("");
  useEffect(() => { let off = false; images.url(path).then((u) => !off && setUrl(u)); return () => { off = true; }; }, [path]);
  return url ? <img className={className} src={url} alt="" loading="lazy" onClick={onOpen ? () => onOpen(url) : undefined} /> : <div className={`${className} imgph`} />;
}
function Lightbox({ n, path, onClose, onMark }) {
  const marked = !!(n.marks && n.marks[path]); const [orig, setOrig] = useState(false); const [url, setUrl] = useState("");
  useEffect(() => { let off = false; images.url(orig ? path : shown(n, path)).then((u) => !off && setUrl(u)); return () => { off = true; }; }, [path, orig, n.marks]);
  useEffect(() => { const k = (e) => e.key === "Escape" && onClose(); addEventListener("keyup", k); return () => removeEventListener("keyup", k); }, []);
  return (
    <div className="lightbox" onClick={onClose} role="dialog" aria-label="Picture">
      {url && <img src={url} alt="" />}
      <div className="lbbar" onClick={(e) => e.stopPropagation()}>
        {marked && <button className="rbtn" onClick={() => setOrig(!orig)}>{orig ? "Show marked up" : "Show original"}</button>}
        <button className="btn" onClick={onMark}>Mark up</button>
        <button className="rbtn" onClick={onClose} aria-label="Close">✕</button>
      </div>
    </div>
  );
}

/* ---------- editor ---------- */
function Editor({ id, note, onDone }) {
  const [f, setF] = useState(() => ({ title: "", cat: "trading", tags: "", body: "", images: [], pinned: false, ...(note || {}) }));
  const [busy, setBusy] = useState(0); const fileRef = useRef(null);
  const original = useRef((note && note.images) || []);
  const add = async (files) => {
    const list = [...files].filter((x) => /^image\//.test(x.type)); if (!list.length) return;
    if (!images.ready) return toast("Sign in to add pictures.");
    setBusy((b) => b + list.length);
    for (const file of list) {
      try { const p = await images.upload(file); setF((x) => ({ ...x, images: [...x.images, p] })); }
      catch (e) { toast(e.message || "Couldn't upload the picture."); }
      finally { setBusy((b) => b - 1); }
    }
  };
  const save = (e) => {
    e && e.preventDefault();
    if (!f.title.trim() && !f.body.trim() && !f.images.length) return onDone(null);
    const key = id || nid();
    const gone = original.current.filter((p) => !f.images.includes(p));
    const goneMarks = gone.map((p) => f.marks && f.marks[p] && f.marks[p].path).filter(Boolean);
    const marks = Object.fromEntries(Object.entries(f.marks || {}).filter(([p]) => f.images.includes(p)));
    update("notes", key, (n) => Object.assign(n, { ...f, marks, title: f.title.trim(), created: n.created || todayK(), edited: todayK() }));
    images.remove([...gone, ...goneMarks]);
    toast("Note saved"); onDone(key);
  };
  return (
    <form className="card noteedit" onSubmit={save} onPaste={(e) => { const fs = [...(e.clipboardData && e.clipboardData.files || [])]; if (fs.length) { e.preventDefault(); add(fs); } }}>
      <input className="ntitle" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Title" aria-label="Title" />
      <div className="row" style={{ marginTop: 8, gap: 8 }}><span className="mute" style={{ fontSize: 13, fontWeight: 700 }}>Section</span>
        <select className="sel-sm" value={secOf(f.cat)} onChange={(e) => setF({ ...f, cat: e.target.value })} aria-label="Section">{CATS.map(([cid, l]) => <option key={cid} value={cid}>{l}</option>)}</select></div>
      <input value={f.tags} onChange={(e) => setF({ ...f, tags: e.target.value })} placeholder="Tags, separated by commas (FVG, liquidity, NY session)" aria-label="Tags" style={{ marginTop: 10 }} />
      <textarea className="nbody" value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} aria-label="Note"
        placeholder={"Write it however it comes. Each line becomes a bullet.\n\n# Heading\nTerm: what it means\n  an indented line becomes a sub-point\n> a key point to remember"} />
      <div className="row" style={{ marginTop: 10 }}>
        <button type="button" onClick={() => fileRef.current.click()}><Icon name="plus" size={18} /> Add pictures</button>
        <span className="mute" style={{ fontSize: 13 }}>{busy ? `Uploading ${busy}…` : "You can also paste a screenshot."}</span>
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
      </div>
      {f.images.length > 0 && <div className="thumbs">{f.images.map((p) => <div key={p} className="thumb"><Img path={shown(f, p)} /><button type="button" aria-label="Remove picture" onClick={() => setF({ ...f, images: f.images.filter((x) => x !== p) })}>✕</button></div>)}</div>}
      {f.body.trim() && <div className="preview"><div className="mute" style={{ fontSize: 13, fontWeight: 700, marginBottom: 6 }}>How it will look</div><Bullets body={f.body} /></div>}
      <div className="row sp" style={{ marginTop: 14 }}>
        <button type="button" className="ghost" onClick={() => onDone(id || null)}>Cancel</button>
        <button className="btn" disabled={busy > 0}>{busy ? "Uploading…" : "Save note"}</button>
      </div>
    </form>
  );
}

/* ---------- one note, full view ---------- */
function NoteView({ id, n, onBack, onEdit }) {
  const [lb, setLb] = useState(""); const [mk, setMk] = useState(null); const [c, l] = [catOf(n.cat)[2], catOf(n.cat)[1]];
  const openMarkup = async (p) => { const u = await images.url(p); if (u) setMk({ path: p, url: u }); else toast("Couldn't load the picture."); };
  const saveMarkup = async (blob, shapes) => {
    const old = n.marks && n.marks[mk.path] && n.marks[mk.path].path;
    if (!shapes.length) { update("notes", id, (x) => { const m = { ...(x.marks || {}) }; delete m[mk.path]; x.marks = m; }); if (old) images.remove([old]); setMk(null); toast("Back to the original"); return; }
    const path = await images.uploadFile(blob, "marks", "jpg", "image/jpeg");
    update("notes", id, (x) => { x.marks = { ...(x.marks || {}), [mk.path]: { path, shapes } }; });
    if (old) images.remove([old]);
    setMk(null); setLb(""); toast("Marked up. The original is kept.");
  };
  const copy = async () => {
    const text = `${n.title ? n.title + "\n" : ""}[${l}${tagsOf(n).length ? " · " + tagsOf(n).join(", ") : ""}]\n\n${n.body || ""}`;
    try { await navigator.clipboard.writeText(text); toast("Copied. Paste it to Claude for more explanation."); } catch (e) { toast("Couldn't copy. Select the text instead."); }
  };
  return (
    <>
      <div className="row sp" style={{ marginBottom: 12 }}><button className="ghost" onClick={onBack}>‹ {catOf(n.cat)[1]}</button>
        <div className="row" style={{ gap: 6 }}>
          <button onClick={() => update("notes", id, (x) => { x.pinned = !x.pinned; })}>{n.pinned ? "Unpin" : "Pin"}</button>
          <button onClick={copy}>Copy for Claude</button>
          <button className="btn" onClick={onEdit}>Edit</button>
        </div></div>
      <article className="card noteview" style={{ "--c": c }}>
        <div className="row" style={{ gap: 8 }}><span className="catdot" />{l}{tagsOf(n).map((t) => <span key={t} className="tag">{t}</span>)}</div>
        <h1 style={{ fontSize: "clamp(28px,4vw,38px)", margin: "10px 0 4px" }}>{n.title || "Untitled"}</h1>
        <div className="mute" style={{ fontSize: 13, marginBottom: 16 }}>{n.created && `Written ${nice(n.created)}`}{n.edited && n.edited !== n.created && ` · edited ${nice(n.edited)}`}</div>
        <Bullets body={n.body} />
        {(n.images || []).length > 0 && <div className="gallery">{n.images.map((p) => (
          <div key={p} className="gitemwrap">
            <Img path={shown(n, p)} className="gimg" onOpen={() => setLb(p)} />
            <div className="gbtns">{n.marks && n.marks[p] && <span className="pill">Marked up</span>}<button onClick={() => openMarkup(p)}>✎ Mark up</button></div>
          </div>
        ))}</div>}
        <div className="row" style={{ marginTop: 18 }}><span style={{ marginLeft: "auto" }}><DeleteButton onDelete={() => { images.remove([...(n.images || []), ...markPaths(n)]); remove("notes", id); onBack(); }} /></span></div>
      </article>
      {lb && !mk && <Lightbox n={n} path={lb} onClose={() => setLb("")} onMark={() => openMarkup(lb)} />}
      {mk && <MarkupEditor src={mk.url} shapes={(n.marks && n.marks[mk.path] && n.marks[mk.path].shapes) || []} onSave={saveMarkup} onClose={() => setMk(null)} />}
    </>
  );
}

/* ---------- the page ---------- */
function Card1({ id, n, onOpen }) {
  const c = catOf(n.cat)[2];
  return (
    <button className="notecard" style={{ "--c": c }} onClick={() => onOpen(id)}>
      {n.pinned && <div className="pin">Pinned</div>}
      <h3>{n.title || "Untitled"}</h3>
      <Bullets body={n.body} limit={4} />
      {(n.images || []).length > 0 && <div className="nthumbs">{n.images.slice(0, 3).map((p) => <Img key={p} path={shown(n, p)} />)}{n.images.length > 3 && <span>+{n.images.length - 3}</span>}</div>}
      <div className="row sp" style={{ marginTop: 8 }}><span className="row" style={{ gap: 4 }}>{tagsOf(n).slice(0, 3).map((t) => <span key={t} className="tag">{t}</span>)}</span><span className="mute" style={{ fontSize: 12 }}>{n.edited ? nice(n.edited) : ""}</span></div>
    </button>
  );
}
const sortNotes = (a, b) => (b[1].pinned ? 1 : 0) - (a[1].pinned ? 1 : 0) || (b[1].upd || 0) - (a[1].upd || 0);

export default function Notes() {
  const { S } = useStore();
  const [mode, setMode] = useState({ v: "home" }); // home | section | view | edit
  const [q, setQ] = useState(""); const [tag, setTag] = useState("");
  const all = live(S, "notes");
  const ql = q.trim().toLowerCase();
  const match = (n) => !ql || `${n.title} ${n.body} ${n.tags}`.toLowerCase().includes(ql);
  const goSection = (cat) => { setQ(""); setTag(""); setMode({ v: "section", cat }); window.scrollTo(0, 0); };
  const open = (id) => { setMode({ v: "view", id }); window.scrollTo(0, 0); };

  if (mode.v === "edit") {
    const sec = mode.id ? secOf(S.notes[mode.id].cat) : mode.cat;
    return (<><PageHead hand={catOf(sec)[1]} title={mode.id ? "Edit note" : "New note"} />
      <Editor id={mode.id} note={mode.id ? S.notes[mode.id] : { cat: sec }} onDone={(k) => (k ? open(k) : goSection(sec))} /></>);
  }
  if (mode.v === "view" && S.notes[mode.id] && !S.notes[mode.id].del) {
    const sec = secOf(S.notes[mode.id].cat);
    return <NoteView id={mode.id} n={S.notes[mode.id]} onBack={() => goSection(sec)} onEdit={() => setMode({ v: "edit", id: mode.id })} />;
  }

  /* one section */
  if (mode.v === "section") {
    const [cid, label, col, line] = catOf(mode.cat);
    const inSec = all.filter(([, n]) => secOf(n.cat) === cid);
    const tags = [...new Set(inSec.flatMap(([, n]) => tagsOf(n)))].sort();
    const list = inSec.filter(([, n]) => match(n) && (!tag || tagsOf(n).includes(tag))).sort(sortNotes);
    return (
      <>
        <button className="ghost" onClick={() => { setQ(""); setMode({ v: "home" }); }}>‹ Notes</button>
        <PageHead hand={line} title={label}><button className="btn" onClick={() => setMode({ v: "edit", cat: cid })}><Icon name="plus" size={18} /> New note</button></PageHead>
        {inSec.length > 0 && (
          <div className="card notebar" style={{ "--c": col }}>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${label.toLowerCase()} notes`} aria-label="Search" type="search" />
            {tags.length > 0 && <div className="tagfilter">{tags.map((t) => <button key={t} className={`tag ${tag === t ? "on" : ""}`} onClick={() => setTag(tag === t ? "" : t)}>{t}</button>)}</div>}
          </div>
        )}
        {list.length ? <div className="notegrid">{list.map(([id, n]) => <Card1 key={id} id={id} n={n} onOpen={open} />)}</div>
          : <div className="card"><Empty>{inSec.length ? "Nothing matches. Try another search or tag." : `No ${label.toLowerCase()} notes yet. Tap New note and write it however it comes.`}</Empty></div>}
      </>
    );
  }

  /* home: the three sections */
  const results = ql ? all.filter(([, n]) => match(n)).sort(sortNotes) : [];
  return (
    <>
      <PageHead hand="Messy in, tidy out" title="Notes" />
      <input className="nsearch" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search all notes" aria-label="Search all notes" type="search" />
      {ql ? (
        results.length ? <div className="notegrid">{results.map(([id, n]) => <Card1 key={id} id={id} n={n} onOpen={open} />)}</div> : <div className="card"><Empty>Nothing matches.</Empty></div>
      ) : (
        <div className="sections">
          {CATS.map(([cid, label, col, line]) => {
            const inSec = all.filter(([, n]) => secOf(n.cat) === cid).sort((a, b) => (b[1].upd || 0) - (a[1].upd || 0));
            return (
              <button key={cid} className="section" style={{ "--c": col }} onClick={() => goSection(cid)}>
                <div className="row sp"><h2>{label}</h2><span className="scount">{inSec.length}</span></div>
                <p className="mute">{line}</p>
                <ul>{inSec.slice(0, 3).map(([id, n]) => <li key={id}>{n.title || "Untitled"}</li>)}{!inSec.length && <li className="mute">Empty. Tap to add the first note.</li>}</ul>
                <span className="sopen">Open ›</span>
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}

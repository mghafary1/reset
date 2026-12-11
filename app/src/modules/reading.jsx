import { useEffect, useState } from "react";
import { useStore, live, update, remove, images } from "../lib/store.js";
import ePub from "epubjs";
import { nid, nice } from "../lib/dates.js";
import { bookFile, bookCover } from "../lib/content.js";
import { Card, PageHead, Stats, DeleteButton, toast } from "../ui/ui.jsx";
import Reader from "./reader.jsx";

const COVERS = ["#1f5c45", "#7b3f6f", "#2c5a88", "#23797a", "#b8461f", "#8f6511", "#a8324d", "#3d4a3f"];
export const coverOf = (t) => COVERS[[...String(t)].reduce((a, c) => (a * 131 + c.charCodeAt(0)) >>> 0, 3) % COVERS.length];
const STATUS = ["Reading", "Up next", "Finished"];

/** True if the book can open in the reader (free library or your own upload). */
export const hasFile = (id, b) => !!(bookFile(id) || (b && b.file));

// Lets other pages (Home) open a book: set it, then go to #read.
let pendingOpen = null;
export const openBook = (id) => { pendingOpen = id; };

/** The most recently opened book that has a file. */
export function lastBook(S) {
  return live(S, "books").filter(([id, b]) => hasFile(id, b) && b.last).sort((a, b) => (b[1].last || "").localeCompare(a[1].last || "") || (b[1].upd || 0) - (a[1].upd || 0))[0] || null;
}

function OwnCover({ path, b, small }) {
  const [u, setU] = useState("");
  useEffect(() => { let off = false; images.url(path).then((x) => !off && setU(x)); return () => { off = true; }; }, [path]);
  return u ? <img className={`cover img ${small ? "sm" : ""}`} src={u} alt={`Cover of ${b.title}`} /> : <div className={`cover ${small ? "sm" : ""}`} style={{ "--bc": coverOf(b.title) }}><h3>{b.title}</h3><span>{b.author}</span></div>;
}
export function Cover({ id, b, small }) {
  if (!bookCover(id) && b.cover) return <OwnCover path={b.cover} b={b} small={small} />;
  const src = bookCover(id);
  return src
    ? <img className={`cover img ${small ? "sm" : ""}`} src={src} alt={`Cover of ${b.title}`} loading="lazy" />
    : <div className={`cover ${small ? "sm" : ""}`} style={{ "--bc": coverOf(b.title) }}><h3>{b.title}</h3><span>{b.author}</span></div>;
}
const Progress = ({ pct }) => <div className="bprog" aria-label={`${Math.round(pct * 100)}% read`}><i style={{ width: (pct * 100).toFixed(1) + "%" }} /></div>;
const q = (t) => encodeURIComponent(t);

function Book({ id, b, onOpen }) {
  const file = hasFile(id, b);
  return (
    <div className="book">
      <button className="coverbtn" onClick={() => file && onOpen(id)} disabled={!file} aria-label={file ? `Read ${b.title}` : b.title}><Cover id={id} b={b} />{file && <span className="free">{b.file ? "Yours · in app" : "Free · in app"}</span>}</button>
      {b.pct > 0 && <Progress pct={b.pct} />}
      <div className="btitle"><b>{b.title}</b><span className="mute">{b.author}</span></div>
      <input className="hand note-in" value={b.note || ""} placeholder="add a note" onChange={(e) => update("books", id, (x) => { x.note = e.target.value; })} aria-label={`Note for ${b.title}`} />
      {file
        ? <button className="btn" onClick={() => onOpen(id)}>{b.pct > 0 ? `Continue · ${Math.round(b.pct * 100)}%` : "Start reading"}</button>
        : <div className="row" style={{ gap: 6 }}><a className="chipbtn" href={`https://www.overdrive.com/search?q=${q(b.title)}`} target="_blank" rel="noopener noreferrer">Library</a><a className="chipbtn" href={`https://www.amazon.com/s?k=${q(b.title + " " + b.author + " kindle")}`} target="_blank" rel="noopener noreferrer">Kindle</a></div>}
      <div className="row sp" style={{ flexWrap: "nowrap" }}>
        <select value={b.status} onChange={(e) => update("books", id, (x) => { x.status = e.target.value; })} aria-label={`Status of ${b.title}`}>{STATUS.map((o) => <option key={o}>{o}</option>)}</select>
        <DeleteButton onDelete={() => { images.remove([b.file, b.cover].filter(Boolean)); remove("books", id); }} />
      </div>
    </div>
  );
}

export default function Reading() {
  const { S } = useStore();
  const [open, setOpen] = useState(null);
  useEffect(() => { if (pendingOpen) { setOpen(pendingOpen); pendingOpen = null; } }, []);
  const bs = live(S, "books"), grp = (s) => bs.filter(([, b]) => b.status === s);
  const pages = Object.values(S.days).reduce((a, d) => a + (Number(d.pages) || 0), 0);
  const [title, setTitle] = useState(""); const [author, setAuthor] = useState("");
  const addBook = (e) => { e.preventDefault(); if (!title.trim()) return; update("books", nid(), (b) => Object.assign(b, { title: title.trim(), author: author.trim(), status: "Up next", note: "" })); setTitle(""); setAuthor(""); toast("Added to the shelf"); };
  const last = lastBook(S);
  const free = bs.filter(([id]) => bookFile(id)).length;
  const [busy, setBusy] = useState("");
  const addOwn = async (file) => {
    if (!file) return;
    if (!/\.epub$/i.test(file.name)) return toast("Pick an EPUB file.");
    if (!images.ready) return toast("Sign in first.");
    try {
      setBusy("Reading the book…");
      const buf = await file.arrayBuffer(); const book = ePub(buf); const meta = await book.loaded.metadata;
      let cover = "";
      try { const cu = await book.coverUrl(); if (cu) { const blob = await (await fetch(cu)).blob(); setBusy("Uploading the cover…"); cover = await images.uploadFile(blob, "books", blob.type === "image/png" ? "png" : "jpg", blob.type || "image/jpeg"); } } catch (e) {}
      setBusy("Uploading the book…");
      const path = await images.uploadFile(new Blob([buf], { type: "application/epub+zip" }), "books", "epub", "application/epub+zip");
      try { book.destroy(); } catch (e) {}
      const title = (meta.title || file.name.replace(/\.epub$/i, "")).trim(), author = (meta.creator || "").trim();
      update("books", nid(), (x) => Object.assign(x, { title, author, status: "Up next", note: "", file: path, cover }));
      toast(`${title} is on your shelf`);
    } catch (e) { toast(e.message || "Couldn't add that book."); }
    finally { setBusy(""); }
  };

  if (open) return <Reader id={open} onClose={() => setOpen(null)} />;
  return (
    <>
      <PageHead hand="The book goes where the phone used to be" title="Reading" />
      <div className="grid">
        {last ? (
          <section className="card s8 contin">
            <Cover id={last[0]} b={last[1]} />
            <div className="cbody">
              <div className="hand" style={{ color: "var(--ember)", fontSize: 22 }}>Pick up where you left off</div>
              <h2 style={{ fontSize: 26, margin: "2px 0 4px" }}>{last[1].title}</h2>
              <div className="mute">{last[1].author}</div>
              <Progress pct={last[1].pct || 0} />
              <div className="mute" style={{ fontSize: 14 }}>{Math.round((last[1].pct || 0) * 100)}% · last read {nice(last[1].last)}</div>
              <button className="btn" style={{ marginTop: 12 }} onClick={() => setOpen(last[0])}>Continue reading</button>
            </div>
          </section>
        ) : (
          <section className="card s8 contin">
            <div className="cbody"><div className="hand" style={{ color: "var(--ember)", fontSize: 22 }}>{free} books are free to read right here</div><h2 style={{ fontSize: 24, margin: "4px 0 8px" }}>Tap a cover with a green tag to start.</h2><p className="mute" style={{ margin: 0 }}>Your place is saved and synced, and what you read counts toward today's pages.</p></div>
          </section>
        )}
        <Card span={4}><Stats items={[[grp("Reading").length, "Reading"], [grp("Finished").length, "Finished"], [pages, "Pages logged"]]} /></Card>
        {STATUS.map((s) => grp(s).length ? (
          <Card key={s} title={s} span={12}>
            <div className="shelf">{grp(s).map(([id, b]) => <Book key={id} id={id} b={b} onOpen={setOpen} />)}</div>
          </Card>
        ) : null)}
        <form className="card s6" onSubmit={addBook}>
          <h2>Add a book</h2>
          <div className="g2"><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" aria-label="Title" required /><input value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Author" aria-label="Author" /></div>
          <button className="btn wide" style={{ marginTop: 10 }}>Add to shelf</button>
        </form>
        <section className="card s6">
          <h2>Add your own book</h2>
          <p className="mute" style={{ marginTop: 0 }}>Choose an EPUB from your phone or computer. It goes into your private storage, which only your login can open, and syncs like the rest.</p>
          <label className="btn wide" style={{ cursor: busy ? "default" : "pointer", opacity: busy ? 0.7 : 1 }}>
            {busy || "Choose an EPUB file"}
            <input type="file" accept=".epub,application/epub+zip" hidden disabled={!!busy} onChange={(e) => { addOwn(e.target.files[0]); e.target.value = ""; }} />
          </label>
        </section>
        <Card span={12}><p className="mute" style={{ margin: 0 }}>Books with a green tag are free public-domain editions from Standard Ebooks, and they open right here. For the others, the Library button searches OverDrive, which works with the free Libby app and a library card.</p></Card>
      </div>
    </>
  );
}

import { useState } from "react";
import { useStore, live, update } from "../lib/store.js";
import { nid } from "../lib/dates.js";
import { Card, PageHead, Stats, DeleteButton, toast } from "../ui/ui.jsx";
import { remove } from "../lib/store.js";

const COVERS = ["#1f5c45", "#7b3f6f", "#2c5a88", "#23797a", "#b8461f", "#8f6511", "#a8324d", "#3d4a3f"];
export const coverOf = (t) => COVERS[[...String(t)].reduce((a, c) => (a * 131 + c.charCodeAt(0)) >>> 0, 3) % COVERS.length];
const STATUS = ["Reading", "Up next", "Finished"];

export default function Reading() {
  const { S } = useStore();
  const bs = live(S, "books"), grp = (s) => bs.filter(([, b]) => b.status === s);
  const pages = Object.values(S.days).reduce((a, d) => a + (Number(d.pages) || 0), 0);
  const [title, setTitle] = useState(""); const [author, setAuthor] = useState("");
  const addBook = (e) => { e.preventDefault(); if (!title.trim()) return; update("books", nid(), (b) => Object.assign(b, { title: title.trim(), author: author.trim(), status: "Up next", note: "" })); setTitle(""); setAuthor(""); toast("Added to the shelf"); };
  return (
    <>
      <PageHead hand="The book goes where the phone used to be" title="Reading" />
      <div className="grid">
        <Card span={8}><Stats items={[[grp("Reading").length, "Reading"], [grp("Finished").length, "Finished"], [pages, "Pages logged"]]} /></Card>
        <form className="card s4" onSubmit={addBook}>
          <h2>Add a book</h2>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" aria-label="Title" required />
          <input value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Author" aria-label="Author" style={{ marginTop: 8 }} />
          <button className="btn wide" style={{ marginTop: 10 }}>Add to shelf</button>
        </form>
        {STATUS.map((s) => grp(s).length ? (
          <Card key={s} title={s} span={12}>
            <div className="shelf">{grp(s).map(([id, b]) => (
              <div className="book" key={id}>
                <div className="cover" style={{ "--bc": coverOf(b.title) }}><h3>{b.title}</h3><span>{b.author}</span></div>
                <input className="hand note-in" value={b.note || ""} placeholder="add a note" onChange={(e) => update("books", id, (x) => { x.note = e.target.value; })} aria-label={`Note for ${b.title}`} />
                <select value={b.status} onChange={(e) => update("books", id, (x) => { x.status = e.target.value; })} aria-label={`Status of ${b.title}`}>{STATUS.map((o) => <option key={o}>{o}</option>)}</select>
                <DeleteButton onDelete={() => remove("books", id)} />
              </div>
            ))}</div>
          </Card>
        ) : null)}
      </div>
    </>
  );
}

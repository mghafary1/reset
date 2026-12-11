// Full-screen EPUB reader (epub.js). Remembers your place per book and syncs it,
// and counts what you read toward today's pages.
import { useEffect, useRef, useState } from "react";
import ePub from "epubjs";
import { useStore, update, updateDay, getS } from "../lib/store.js";
import { bookFile } from "../lib/content.js";
import { todayK } from "../lib/dates.js";

const PREFS = "reset-reader-prefs";
const THEMES = {
  paper: { bg: "#fbf7ee", ink: "#22261f", label: "Paper" },
  sepia: { bg: "#f1e4c8", ink: "#3b2f1e", label: "Sepia" },
  night: { bg: "#151916", ink: "#d9d3c4", label: "Night" }
};
const FONTS = { serif: ['Literata, Georgia, serif', "Serif"], sans: ['Figtree, system-ui, sans-serif', "Sans"] };
// About one printed page of text, used to turn progress into "pages read".
const CHARS_PER_LOC = 1600;

const loadPrefs = () => { try { return { size: 110, theme: "paper", font: "serif", ...JSON.parse(localStorage.getItem(PREFS) || "{}") }; } catch (e) { return { size: 110, theme: "paper", font: "serif" }; } };

export default function Reader({ id, onClose }) {
  const { S } = useStore(); const b = S.books[id] || {};
  const host = useRef(null), rend = useRef(null), bookRef = useRef(null), ready = useRef(false);
  const [prefs, setPrefs] = useState(loadPrefs);
  const [toc, setToc] = useState([]); const [chapter, setChapter] = useState("");
  const [pct, setPct] = useState(b.pct || 0); const [panel, setPanel] = useState(""); const [err, setErr] = useState("");
  const [locsReady, setLocsReady] = useState(false);

  // open the book
  useEffect(() => {
    const url = bookFile(id); if (!url) return;
    const book = ePub(url); bookRef.current = book;
    const r = book.renderTo(host.current, { width: "100%", height: "100%", flow: "paginated", spread: "none", allowScriptedContent: false });
    rend.current = r;
    Object.entries(THEMES).forEach(([k, t]) => r.themes.register(k, { body: { background: t.bg + " !important", color: t.ink + " !important" }, "a": { color: "inherit !important" }, "p": { "line-height": "1.65 !important" } }));
    // Standard Ebooks hide some headings at left:-999em, which breaks paging. Hide them in place instead.
    r.hooks.content.register((c) => c.addStylesheetRules({ "section.epub-type-contains-word-titlepage h1, section.epub-type-contains-word-titlepage p, section.epub-type-contains-word-colophon h2, section.epub-type-contains-word-imprint h2": { position: "absolute !important", left: "0 !important", top: "0 !important", width: "1px !important", height: "1px !important", overflow: "hidden !important", clip: "rect(0 0 0 0) !important" }, "img": { "max-width": "100% !important", "max-height": "92vh !important" } }));
    r.hooks.content.register((c) => c.addStylesheet("https://fonts.googleapis.com/css2?family=Literata:opsz,wght@7..72,400;7..72,600&family=Figtree:wght@400;600&display=swap"));
    applyPrefs(r, prefs);
    r.display(b.cfi || undefined).catch(() => setErr("Couldn't open this book."));

    book.loaded.navigation.then((nav) => setToc(flatten(nav.toc))).catch(() => {});
    // Locations (for % and pages). Cached in the browser because they take a few seconds to build.
    const lk = "reset-locs-" + id;
    book.ready.then(() => {
      let cached = null; try { cached = localStorage.getItem(lk); } catch (e) {}
      if (cached) { book.locations.load(cached); done(); }
      else book.locations.generate(CHARS_PER_LOC).then(() => { try { localStorage.setItem(lk, book.locations.save()); } catch (e) {} done(); });
      function done() { ready.current = true; setLocsReady(true); const loc = r.currentLocation(); if (loc && loc.start) onMove(loc); }
    });

    function onMove(loc) {
      const cfi = loc.start.cfi; const nav = book.navigation;
      const base = (h) => String(h || "").split("#")[0].split("/").pop();
      const item = nav && nav.toc ? flatten(nav.toc).filter((t) => base(t.href) === base(loc.start.href)).pop() : null;
      if (item) setChapter(item.label.trim());
      if (!ready.current) { update("books", id, (x) => { x.cfi = cfi; x.last = todayK(); }); return; }
      const p = book.locations.percentageFromCfi(cfi); const at = book.locations.locationFromCfi(cfi);
      setPct(p);
      const cur = getS().books[id] || {}; const gained = Math.max(0, at - (cur.maxLoc ?? at));
      update("books", id, (x) => { x.cfi = cfi; x.pct = p; x.last = todayK(); x.maxLoc = Math.max(x.maxLoc ?? at, at); if (x.status !== "Finished" && p > 0) x.status = "Reading"; });
      if (gained > 0 && gained < 40) updateDay(todayK(), (d) => { d.pages = String((Number(d.pages) || 0) + gained); d.checks = { ...(d.checks || {}), read: true }; });
    }
    r.on("relocated", onMove);

    // swipe and tap inside the page
    let sx = 0, sy = 0;
    r.on("touchstart", (e) => { sx = e.changedTouches[0].screenX; sy = e.changedTouches[0].screenY; });
    r.on("touchend", (e) => { const dx = e.changedTouches[0].screenX - sx, dy = e.changedTouches[0].screenY - sy; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) dx < 0 ? r.next() : r.prev(); });
    r.on("click", (e) => { const w = e.view ? e.view.innerWidth : 0; if (!w || (e.target && e.target.closest && e.target.closest("a"))) return; const x = e.clientX % w; if (x < w * 0.25) r.prev(); else if (x > w * 0.75) r.next(); else setPanel((p) => (p ? "" : "bar")); });
    r.on("keyup", key);
    window.addEventListener("keyup", key);
    function key(e) { if (e.key === "ArrowRight") r.next(); if (e.key === "ArrowLeft") r.prev(); if (e.key === "Escape") onClose(); }
    const ro = new ResizeObserver(() => { try { r.resize(); } catch (e) {} }); ro.observe(host.current);
    return () => { window.removeEventListener("keyup", key); ro.disconnect(); try { book.destroy(); } catch (e) {} };
  }, [id]);

  useEffect(() => { if (rend.current) applyPrefs(rend.current, prefs); try { localStorage.setItem(PREFS, JSON.stringify(prefs)); } catch (e) {} }, [prefs]);

  const t = THEMES[prefs.theme];
  return (
    <div className="reader" style={{ "--rbg": t.bg, "--rink": t.ink }}>
      <header className="rtop">
        <button className="rbtn" onClick={onClose} aria-label="Close book">‹ Shelf</button>
        <div className="rtitle"><b>{b.title}</b><span>{chapter}</span></div>
        <div className="row" style={{ gap: 4, flexWrap: "nowrap" }}>
          <button className="rbtn" onClick={() => setPanel(panel === "toc" ? "" : "toc")} aria-label="Chapters">☰</button>
          <button className="rbtn" onClick={() => setPanel(panel === "aa" ? "" : "aa")} aria-label="Text settings">Aa</button>
        </div>
      </header>
      {panel === "aa" && (
        <div className="rpanel">
          <div className="rrow"><span>Size</span><button className="rbtn" onClick={() => setPrefs({ ...prefs, size: Math.max(80, prefs.size - 10) })}>A−</button><b>{prefs.size}%</b><button className="rbtn" onClick={() => setPrefs({ ...prefs, size: Math.min(180, prefs.size + 10) })}>A+</button></div>
          <div className="rrow"><span>Page</span>{Object.entries(THEMES).map(([k, x]) => <button key={k} className={`swatch ${prefs.theme === k ? "on" : ""}`} style={{ background: x.bg, color: x.ink }} onClick={() => setPrefs({ ...prefs, theme: k })}>{x.label}</button>)}</div>
          <div className="rrow"><span>Font</span>{Object.entries(FONTS).map(([k, [, l]]) => <button key={k} className={`swatch ${prefs.font === k ? "on" : ""}`} onClick={() => setPrefs({ ...prefs, font: k })}>{l}</button>)}</div>
        </div>
      )}
      {panel === "toc" && (
        <div className="rpanel rtoc">
          {toc.length ? toc.map((c, i) => <button key={i} style={{ paddingLeft: 12 + c.depth * 14 }} onClick={() => { rend.current.display(c.href); setPanel(""); }}>{c.label}</button>) : <p className="mute">Loading chapters…</p>}
        </div>
      )}
      <div className="rpage">
        <button className="rnav prev" onClick={() => rend.current && rend.current.prev()} aria-label="Previous page">‹</button>
        <div className="rhost" ref={host} />
        <button className="rnav next" onClick={() => rend.current && rend.current.next()} aria-label="Next page">›</button>
        {err && <p className="rerr">{err}</p>}
      </div>
      <footer className="rfoot">
        <div className="rbar"><i style={{ width: (pct * 100).toFixed(1) + "%" }} /></div>
        <span>{locsReady ? `${Math.round(pct * 100)}%` : "Measuring the book…"}</span>
      </footer>
    </div>
  );
}

function applyPrefs(r, p) {
  r.themes.select(p.theme);
  r.themes.fontSize(p.size + "%");
  r.themes.override("font-family", FONTS[p.font][0], true);
}
function flatten(items, depth = 0, out = []) { for (const it of items || []) { out.push({ label: (it.label || "").trim(), href: it.href, depth }); if (it.subitems && it.subitems.length) flatten(it.subitems, depth + 1, out); } return out; }

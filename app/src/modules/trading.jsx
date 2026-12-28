// Trading journal: paper, funded and live accounts, every trade with its numbers, reasoning and chart screenshots.
// Screenshots go to the private picture storage (only the signed-in user can see them), never into the site.
import { useEffect, useMemo, useRef, useState } from "react";
import { useStore, live, update, remove, images } from "../lib/store.js";
import { nid, todayK, nice } from "../lib/dates.js";
import { Card, PageHead, Field, Empty, DeleteButton, toast } from "../ui/ui.jsx";
import { calc, stats, usd, rr, ptsTxt, price, pct, clock, acctOf, acctLabel, CONTRACTS, SESSIONS, ACCOUNT_TYPES } from "../lib/trades.js";

const NEW = (last = {}) => ({
  date: todayK(), tin: "", tout: "", session: last.session || "NY AM", acct: last.acct || "", contract: last.contract || "MNQ", size: last.size || "1",
  dir: "Long", entry: "", stop: "", target: "", exit: "", fees: "",
  bias: "", setup: "", entryWhy: "", targetWhy: "", exitWhy: "", lesson: "", followed: "Yes", feel: "", link: "", shots: []
});
const SECTIONS = [["bias", "Bias"], ["setup", "Setup"], ["entryWhy", "Entry"], ["targetWhy", "Target"], ["exitWhy", "Exit and management"], ["lesson", "What I learned"]];

/* ---------- pictures ---------- */
function Shot({ path, onOpen, className = "" }) {
  const [url, setUrl] = useState("");
  useEffect(() => { let off = false; images.url(path).then((u) => !off && setUrl(u)); return () => { off = true; }; }, [path]);
  return url ? <img className={className} src={url} alt="Trade chart" loading="lazy" onClick={onOpen ? (e) => { e.stopPropagation(); onOpen(url); } : undefined} /> : <div className={`${className} imgph`} />;
}
function Lightbox({ url, onClose }) {
  useEffect(() => { const k = (e) => e.key === "Escape" && onClose(); addEventListener("keyup", k); return () => removeEventListener("keyup", k); }, []);
  return <div className="lightbox" onClick={onClose} role="dialog" aria-label="Chart"><img src={url} alt="Trade chart" /><div className="lbbar"><button className="rbtn" onClick={onClose} aria-label="Close">✕</button></div></div>;
}

/* ---------- accounts ---------- */
function Accounts({ accts, all, onClose }) {
  const [f, setF] = useState({ name: "", type: "Funded", firm: "", start: "" });
  const add = (e) => { e.preventDefault(); if (!f.name.trim()) return toast("Give the account a name."); update("accounts", nid(), (a) => Object.assign(a, { ...f, name: f.name.trim(), created: Date.now() })); setF({ name: "", type: f.type, firm: "", start: "" }); toast("Account added"); };
  return (
    <Card title="Accounts" span={12} right={<button className="ghost" onClick={onClose}>Done</button>}>
      {accts.length ? <div className="tj-acl">{accts.map(([id, a]) => {
        const s = stats(all.filter(([, t]) => t.acct === id).map(([, t]) => t));
        return (
          <div className="tj-acrow" key={id}>
            <input value={a.name} aria-label="Account name" onChange={(e) => update("accounts", id, (x) => { x.name = e.target.value; })} />
            <select value={a.type} aria-label="Type" onChange={(e) => update("accounts", id, (x) => { x.type = e.target.value; })}>{ACCOUNT_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
            <input value={a.firm || ""} placeholder="Firm or broker" aria-label="Firm" onChange={(e) => update("accounts", id, (x) => { x.firm = e.target.value; })} />
            <input value={a.start || ""} placeholder="Starting balance" inputMode="decimal" aria-label="Starting balance" onChange={(e) => update("accounts", id, (x) => { x.start = e.target.value; })} />
            {s.count ? <span className="mute small">{s.count} trade{s.count === 1 ? "" : "s"}</span> : <DeleteButton onDelete={() => remove("accounts", id)} />}
          </div>);
      })}</div> : <Empty>No accounts yet.</Empty>}
      <form className="tj-acrow add" onSubmit={add}>
        <input value={f.name} placeholder="New account name, like Tradeify 50K #1" onChange={(e) => setF({ ...f, name: e.target.value })} />
        <select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>{ACCOUNT_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
        <input value={f.firm} placeholder="Firm or broker" onChange={(e) => setF({ ...f, firm: e.target.value })} />
        <input value={f.start} placeholder="Starting balance" inputMode="decimal" onChange={(e) => setF({ ...f, start: e.target.value })} />
        <button className="btn">Add</button>
      </form>
    </Card>
  );
}

/* ---------- the form ---------- */
// "Paste from Claude": a block of trade details (JSON) that fills the form, so a trade sent in chat is two taps to log.
function parseImport(txt, accts) {
  const m = txt.match(/\{[\s\S]*\}/); if (!m) throw new Error("Couldn't find the trade details in that text.");
  const j = JSON.parse(m[0]); const out = {};
  const keys = ["date", "tin", "tout", "session", "contract", "size", "dir", "entry", "stop", "target", "exit", "fees", "bias", "setup", "entryWhy", "targetWhy", "exitWhy", "lesson", "followed", "feel", "link"];
  keys.forEach((k) => { if (j[k] != null) out[k] = String(j[k]); });
  let newAcct = null;
  if (j.account) {
    const name = String(j.account).trim(); const hit = accts.find(([, a]) => a.name.toLowerCase() === name.toLowerCase());
    if (hit) out.acct = hit[0]; else newAcct = { name, type: ACCOUNT_TYPES.includes(j.accountType) ? j.accountType : "Funded" };
  }
  return { out, newAcct };
}

function TradeForm({ id, trade, accts, last, onDone }) {
  const [f, setF] = useState(() => ({ ...NEW(last), ...(trade || {}), shots: [...((trade && trade.shots) || [])] }));
  const [busy, setBusy] = useState(0); const [imp, setImp] = useState(false); const [impTxt, setImpTxt] = useState("");
  const fileRef = useRef(null); const original = useRef((trade && trade.shots) || []);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const c = calc(f);
  const addShots = async (files) => {
    const list = [...files].filter((x) => /^image\//.test(x.type)); if (!list.length) return;
    if (!images.ready) return toast("Sign in to add screenshots.");
    setBusy((b) => b + list.length);
    for (const file of list) {
      try { const p = await images.upload(file, "trades"); setF((x) => ({ ...x, shots: [...x.shots, p] })); }
      catch (e) { toast(e.message || "Couldn't upload the screenshot."); }
      finally { setBusy((b) => b - 1); }
    }
  };
  const doImport = () => {
    try {
      const { out, newAcct } = parseImport(impTxt, accts);
      if (newAcct) { const aid = nid(); update("accounts", aid, (a) => Object.assign(a, { ...newAcct, created: Date.now() })); out.acct = aid; toast(`Added the account ${newAcct.name}`); }
      setF((x) => ({ ...x, ...out })); setImp(false); setImpTxt(""); toast("Trade filled in. Add the screenshot and save.");
    } catch (e) { toast(e.message && /JSON|token/i.test(e.message) ? "That text isn't in the right shape." : e.message); }
  };
  const save = (e) => {
    e.preventDefault();
    if (!f.entry && !f.exit && !f.setup && !f.bias) return toast("Add at least the entry and exit.");
    const key = id || nid();
    const gone = original.current.filter((p) => !f.shots.includes(p));
    update("trades", key, (t) => Object.assign(t, f, { created: t.created || Date.now() }));
    images.remove(gone); toast(id ? "Trade updated" : "Trade saved"); onDone(key);
  };
  return (
    <form className="card s12 tj-form" onSubmit={save} onPaste={(e) => { if (/TEXTAREA|INPUT/.test(e.target.tagName) && !(e.clipboardData && e.clipboardData.files.length)) return; const fs = [...((e.clipboardData && e.clipboardData.files) || [])]; if (fs.length) { e.preventDefault(); addShots(fs); } }}>
      <div className="ch"><h2>{id ? "Edit trade" : "Log a trade"}</h2><div className="row">{!id && <button type="button" className="ghost" onClick={() => setImp(!imp)}>Paste from Claude</button>}<button type="button" className="ghost" onClick={() => onDone(id || null)}>Cancel</button></div></div>
      {imp && <div className="tj-imp"><textarea value={impTxt} onChange={(e) => setImpTxt(e.target.value)} placeholder="Paste the trade block Claude sent you" /><button type="button" className="btn" onClick={doImport}>Fill in the form</button></div>}

      <div className="tj-sec"><span className="tj-h">The trade</span>
        <div className="tj-g">
          <Field label="Date"><input type="date" value={f.date} onChange={set("date")} /></Field>
          <Field label="Time in (CT)"><input type="time" value={f.tin} onChange={set("tin")} /></Field>
          <Field label="Time out (CT)"><input type="time" value={f.tout} onChange={set("tout")} /></Field>
          <Field label="Session"><select value={f.session} onChange={set("session")}>{SESSIONS.map((s) => <option key={s}>{s}</option>)}{f.session && !SESSIONS.includes(f.session) && <option>{f.session}</option>}</select></Field>
          <Field label="Account"><select value={f.acct} onChange={set("acct")}><option value="">Pick an account</option>{accts.map(([aid, a]) => <option key={aid} value={aid}>{a.name} · {a.type}</option>)}</select></Field>
          <Field label="Contract"><select value={f.contract} onChange={set("contract")}>{CONTRACTS.map((x) => <option key={x}>{x}</option>)}</select></Field>
          <Field label="Size"><input inputMode="numeric" value={f.size} onChange={set("size")} /></Field>
          <Field label="Direction"><div className="tj-seg">{["Long", "Short"].map((d) => <button type="button" key={d} className={f.dir === d ? `on ${d.toLowerCase()}` : ""} onClick={() => setF({ ...f, dir: d })}>{d}</button>)}</div></Field>
        </div>
      </div>
      <div className="tj-sec"><span className="tj-h">Prices</span>
        <div className="tj-g">
          <Field label="Entry"><input inputMode="decimal" value={f.entry} onChange={set("entry")} /></Field>
          <Field label="Stop"><input inputMode="decimal" value={f.stop} onChange={set("stop")} /></Field>
          <Field label="Target"><input inputMode="decimal" value={f.target} onChange={set("target")} /></Field>
          <Field label="Exit"><input inputMode="decimal" value={f.exit} onChange={set("exit")} /></Field>
          <Field label="Fees $ (optional)"><input inputMode="decimal" value={f.fees} onChange={set("fees")} /></Field>
        </div>
        <div className="tj-live">
          <div><b className={c.pts > 0 ? "up" : c.pts < 0 ? "dn" : ""}>{ptsTxt(c.pts)}</b><span>points</span></div>
          <div><b className={c.net > 0 ? "up" : c.net < 0 ? "dn" : ""}>{usd(c.net)}</b><span>{c.fees ? "after fees" : "result"}</span></div>
          <div><b>{rr(c.r)}</b><span>R multiple</span></div>
          <div><b>{c.risk == null ? "–" : `${Math.round(c.risk * 100) / 100} pts`}</b><span>risk {c.riskUsd == null ? "" : usd(c.riskUsd, false)}</span></div>
          <div><b>{c.minutes == null ? "–" : c.minutes + " min"}</b><span>in the trade</span></div>
        </div>
      </div>
      <div className="tj-sec"><span className="tj-h">Why I took it</span>
        <div className="tj-g2">
          <Field label="Bias: what the higher timeframes said"><textarea value={f.bias} onChange={set("bias")} /></Field>
          <Field label="Setup: what I saw"><textarea value={f.setup} onChange={set("setup")} /></Field>
          <Field label="Entry: why here, and the stop"><textarea value={f.entryWhy} onChange={set("entryWhy")} /></Field>
          <Field label="Target: why there"><textarea value={f.targetWhy} onChange={set("targetWhy")} /></Field>
          <Field label="Exit and management"><textarea value={f.exitWhy} onChange={set("exitWhy")} /></Field>
          <Field label="What I learned"><textarea value={f.lesson} onChange={set("lesson")} /></Field>
        </div>
        <div className="tj-g">
          <Field label="Followed the plan?"><div className="tj-seg">{["Yes", "No"].map((d) => <button type="button" key={d} className={f.followed === d ? `on ${d === "No" ? "short" : "long"}` : ""} onClick={() => setF({ ...f, followed: d })}>{d}</button>)}</div></Field>
          <Field label="How I felt before entering"><input value={f.feel} onChange={set("feel")} /></Field>
          <Field label="Chart link (optional)"><input type="url" placeholder="https://" value={f.link} onChange={set("link")} /></Field>
        </div>
      </div>
      <div className="tj-sec"><span className="tj-h">Screenshots</span>
        <div className="row">
          <button type="button" onClick={() => fileRef.current.click()}>+ Add screenshots</button>
          <span className="mute small">{busy ? `Uploading ${busy}…` : "Or paste one here. Only you can see them."}</span>
          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { addShots(e.target.files); e.target.value = ""; }} />
        </div>
        {f.shots.length > 0 && <div className="thumbs">{f.shots.map((p) => <div key={p} className="thumb"><Shot path={p} /><button type="button" aria-label="Remove screenshot" onClick={() => setF({ ...f, shots: f.shots.filter((x) => x !== p) })}>✕</button></div>)}</div>}
      </div>
      <div className="row sp tj-foot"><button type="button" className="ghost" onClick={() => onDone(id || null)}>Cancel</button><button className="btn" disabled={busy > 0}>{busy ? "Uploading…" : id ? "Save changes" : "Save trade"}</button></div>
    </form>
  );
}

/* ---------- one trade ---------- */
function TradeView({ id, t, accounts, onEdit, onClose, onZoom }) {
  const c = calc(t); const a = acctOf(accounts, t);
  const secs = SECTIONS.filter(([k]) => t[k] && t[k].trim());
  if (t.notes && t.notes.trim()) secs.push(["notes", "Notes"]);
  return (
    <article className="card s12 tj-view">
      <div className="ch"><div><div className="hand">{nice(t.date, true)}{t.tin ? ` · ${clock(t.tin)}${t.tout ? " to " + clock(t.tout) : ""} CT` : ""}</div><h2 className="tj-title"><span className={`tj-dir ${(t.dir || "").toLowerCase()}`}>{t.dir}</span>{t.contract || "MNQ"} {t.size && t.size !== "1" ? `×${t.size} ` : ""}· {t.session}<span className="tj-acc">{a ? (a.name.toLowerCase() === (a.type || "").toLowerCase() ? a.name : `${a.name} · ${a.type}`) : acctLabel(accounts, t)}</span></h2></div>
        <div className="row"><button className="ghost" onClick={onEdit}>Edit</button><button className="ghost" onClick={onClose}>Close</button></div></div>
      <div className="tj-big">
        <div><b className={c.net > 0 ? "up" : c.net < 0 ? "dn" : ""}>{usd(c.net)}</b><span>{c.fees ? "after fees" : "before fees"}</span></div>
        <div><b>{rr(c.r)}</b><span>R multiple</span></div>
        <div><b>{ptsTxt(c.pts)}</b><span>points</span></div>
        <div><b>{c.minutes == null ? "–" : c.minutes + " min"}</b><span>in the trade</span></div>
      </div>
      <div className="tj-prices">
        <div><span>Entry</span><b>{price(t.entry)}</b></div><div><span>Stop</span><b>{price(t.stop)}</b>{c.risk != null && <em>{Math.round(c.risk * 100) / 100} pts risk · {usd(c.riskUsd, false)}</em>}</div>
        <div><span>Target</span><b>{price(t.target)}</b>{c.plannedR != null && <em>{c.plannedR.toFixed(1)}R planned</em>}</div><div><span>Exit</span><b>{price(t.exit)}</b></div>
        <div><span>Plan</span><b className={t.followed === "No" ? "dn" : "up"}>{t.followed === "No" ? "Broken" : "Followed"}</b>{t.feel && <em>Felt: {t.feel}</em>}</div>
      </div>
      {(t.shots || []).length > 0 && <div className={`tj-shots n${Math.min(t.shots.length, 2)}`}>{t.shots.map((p) => <Shot key={p} path={p} className="tj-shot" onOpen={onZoom} />)}</div>}
      {secs.length > 0 && <div className="tj-story">{secs.map(([k, l]) => <section key={k}><h3>{l}</h3>{t[k].split(/\n+/).map((p, i) => <p key={i}>{p}</p>)}</section>)}</div>}
      {!secs.length && t.setup && <p className="mute">{t.setup}</p>}
      <div className="row sp tj-foot">{/^https:\/\//.test(t.link || "") ? <a href={t.link} target="_blank" rel="noopener noreferrer">Open the chart</a> : <span />}<DeleteButton onDelete={() => { images.remove(t.shots || []); remove("trades", id); onClose(); }} /></div>
    </article>
  );
}

function TradeRow({ t, accounts, onOpen }) {
  const c = calc(t); const shot = (t.shots || [])[0];
  return (
    <button className="tj-row" onClick={onOpen}>
      {shot ? <Shot path={shot} className="tj-th" /> : <span className="tj-th none" />}
      <span className="tj-rm">
        <span className="tj-rt"><span className={`tj-dir ${(t.dir || "").toLowerCase()}`}>{t.dir}</span><b>{nice(t.date)}</b><span className="mute">{t.session}{t.tin ? " · " + clock(t.tin) : ""}</span></span>
        <span className="tj-rs">{acctLabel(accounts, t)}{t.setup ? " · " + t.setup.split(/[.\n]/)[0] : ""}</span>
      </span>
      <span className="tj-rn"><b className={c.net > 0 ? "up" : c.net < 0 ? "dn" : ""}>{c.net == null ? ptsTxt(c.pts) : usd(c.net)}</b><span>{rr(c.r)}{t.followed === "No" ? " · plan broken" : ""}</span></span>
    </button>
  );
}

/* ---------- page ---------- */
export default function Trading() {
  const { S } = useStore();
  const [mode, setMode] = useState(null); // null | "new" | "accounts" | { edit: id }
  const [open, setOpen] = useState(null); const [filt, setFilt] = useState("all"); const [zoom, setZoom] = useState("");
  const accounts = S.accounts || {};
  const accts = live(S, "accounts").sort((a, b) => (a[1].created || 0) - (b[1].created || 0));
  const all = live(S, "trades").sort((a, b) => ((b[1].date || "") + (b[1].tin || "")).localeCompare((a[1].date || "") + (a[1].tin || "")));
  const shown = filt === "all" ? all : filt === "none" ? all.filter(([, t]) => !acctOf(accounts, t)) : all.filter(([, t]) => t.acct === filt);
  const st = useMemo(() => stats(shown.map(([, t]) => t)), [S.trades, filt]);
  const loose = all.some(([, t]) => !acctOf(accounts, t));
  const last = all[0] ? all[0][1] : {};
  const openT = open && S.trades[open] && !S.trades[open].del ? S.trades[open] : null;
  const done = (key) => { setMode(null); if (key) setOpen(key); window.scrollTo({ top: 0, behavior: "smooth" }); };

  return (
    <>
      <PageHead hand="Paper · funded · live" title="Trading journal">
        <div className="row"><button className="ghost" onClick={() => setMode(mode === "accounts" ? null : "accounts")}>Accounts</button><button className="btn" onClick={() => { setOpen(null); setMode("new"); }}>+ Log a trade</button></div>
      </PageHead>
      <div className="grid">
        {mode === "accounts" && <Accounts accts={accts} all={all} onClose={() => setMode(null)} />}
        {mode === "new" && <TradeForm accts={accts} last={last} onDone={done} />}
        {mode && mode.edit && <TradeForm key={mode.edit} id={mode.edit} trade={S.trades[mode.edit]} accts={accts} last={last} onDone={done} />}
        {!mode && openT && <TradeView id={open} t={openT} accounts={accounts} onEdit={() => setMode({ edit: open })} onClose={() => setOpen(null)} onZoom={setZoom} />}

        <Card span={12} className="tj-statcard">
          {(accts.length > 0 || loose) && <div className="tj-filt">
            <button className={filt === "all" ? "on" : ""} onClick={() => setFilt("all")}>All accounts</button>
            {accts.map(([aid, a]) => <button key={aid} className={filt === aid ? "on" : ""} onClick={() => setFilt(aid)}>{a.name}<small>{a.type}</small></button>)}
            {loose && <button className={filt === "none" ? "on" : ""} onClick={() => setFilt("none")}>Backtests and older</button>}
          </div>}
          <div className="tj-stats">
            <div><b>{st.count}</b><span>trades</span></div>
            <div><b>{pct(st.winRate)}</b><span>win rate{st.wins + st.losses ? ` · ${st.wins}W ${st.losses}L` : ""}</span></div>
            <div><b className={st.net > 0 ? "up" : st.net < 0 ? "dn" : ""}>{st.count ? usd(st.net) : "–"}</b><span>net</span></div>
            <div><b>{rr(st.avgR)}</b><span>average R</span></div>
            <div><b>{st.pf == null ? "–" : st.pf === Infinity ? "No losses" : st.pf.toFixed(2)}</b><span>profit factor</span></div>
            <div><b>{pct(st.followed)}</b><span>followed plan</span></div>
          </div>
        </Card>

        {accts.length > 1 && filt === "all" && accts.map(([aid, a]) => {
          const s = stats(all.filter(([, t]) => t.acct === aid).map(([, t]) => t)); const bal = Number(a.start) ? Number(a.start) + s.net : null;
          return (
            <button key={aid} className="card s4 tj-acard" onClick={() => setFilt(aid)}>
              <span className="hand">{a.type}{a.firm ? " · " + a.firm : ""}</span><b className="tj-an">{a.name}</b>
              <span className="tj-am"><b className={s.net > 0 ? "up" : s.net < 0 ? "dn" : ""}>{s.count ? usd(s.net) : "–"}</b><span>{s.count} trades · {pct(s.winRate)} wins · {rr(s.avgR)} avg{bal != null ? ` · balance ${usd(bal, false)}` : ""}</span></span>
            </button>);
        })}

        <Card title="Trades" span={12}>
          {shown.length ? <div className="tj-list">{shown.map(([tid, t]) => <TradeRow key={tid} t={t} accounts={accounts} onOpen={() => { setMode(null); setOpen(tid); window.scrollTo({ top: 0, behavior: "smooth" }); }} />)}</div>
            : <Empty>{all.length ? "No trades in this account yet." : "No trades yet. Tap Log a trade, or send Claude your screenshot and details."}</Empty>}
        </Card>
      </div>
      {zoom && <Lightbox url={zoom} onClose={() => setZoom("")} />}
    </>
  );
}

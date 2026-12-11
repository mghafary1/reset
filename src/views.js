/* ---------- icons ---------- */
const IC = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3.5 11 12 4l8.5 7"/><path d="M6 9.5V20h4.5v-5.5h3V20H18V9.5"/></svg>',
  today: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.6 2.5L16 9.5"/></svg>',
  tonight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>',
  read: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 5.5C5.5 4.5 8.5 4.5 12 6.5v13c-3.5-2-6.5-2-9-1zM21 5.5c-2.5-1-5.5-1-9 1v13c3.5-2 6.5-2 9-1z"/></svg>',
  more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  journal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 3h11a2 2 0 0 1 2 2v16H7a2 2 0 0 1-2-2V4a1 1 0 0 1 1-1z"/><path d="M9 8h6M9 12h6"/></svg>',
  trades: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19V5M4 19h16"/><path d="m7 15 4-4 3 3 5-6"/></svg>',
  jobs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>',
  plan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h10M4 18h13"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>'
};
const NAV = [["home", "Home"], ["today", "Today"], ["tonight", "Tonight"], ["journal", "Journal"], ["read", "Reading"], ["trades", "Trading"], ["jobs", "Jobs"], ["plan", "The plan"]];
const COVERS = ["#1f5c45", "#7b3f6f", "#2c5a88", "#23797a", "#b8461f", "#8f6511", "#a8324d", "#3d4a3f"];
const coverOf = (t) => COVERS[[...String(t)].reduce((a, c) => (a * 131 + c.charCodeAt(0)) >>> 0, 3) % COVERS.length];

/* ---------- components ---------- */
function cMonth() {
  let h = ""; const t = todayK();
  for (let i = 0; i < DAYS; i++) {
    const k = add(key(START), i), g = done(k), fut = k > t;
    const cls = fut ? "fut" : g >= TOTAL ? "kept" : g > 0 ? "part" : "";
    h += `<button class="md ${cls} ${k === t ? "today" : ""} ${view !== "home" && k === sel ? "sel" : ""}" style="--p:${Math.round((g / TOTAL) * 100)}%" data-go="${k}" aria-label="${esc(nice(k))}, ${g} of ${TOTAL}">${i + 1}</button>`;
  }
  return `<div class="month">${h}</div>`;
}
function cTop3(k, editable) {
  const d = day(k);
  return `<ol class="lined">${[0, 1, 2].map((i) => `<li><input data-day="${k}" data-f="top3.${i}" value="${esc(d.top3[i])}" placeholder="${["The most important thing", "Second", "Third"][i]}" aria-label="Top ${i + 1}"></li>`).join("")}</ol>`;
}
function cMins(k) {
  const d = day(k);
  return MINS.map(([m, l, c, sub]) => `<button class="habit" data-day="${k}" data-chk="${m}"><span class="ink" style="background:${c}"></span><span class="lab">${l}${sub ? `<small>${sub}</small>` : ""}</span><span class="stamp ${d.checks[m] ? "on" : ""}" style="--c:${c}">${IC.check}</span></button>`).join("") +
    `<div class="habit"><span class="ink" style="background:var(--teal)"></span><span class="lab">All five prayers<small>Tap them below</small></span><span class="stamp ${(d.prayers || []).every(Boolean) ? "on" : ""}" style="--c:var(--teal)">${IC.check}</span></div>
     <a class="habit" href="#tonight"><span class="ink" style="background:var(--plum)"></span><span class="lab">Planned tomorrow<small>On the Tonight page</small></span><span class="stamp ${planned(k) ? "on" : ""}" style="--c:var(--plum)">${IC.check}</span></a>`;
}
function cPray(k) {
  const d = day(k);
  return `<div class="pray">${PRAYERS.map((p, i) => `<button data-day="${k}" data-pr="${i}" class="${d.prayers[i] ? "on" : ""}" aria-pressed="${!!d.prayers[i]}"><span class="moon"></span>${p}</button>`).join("")}</div>`;
}
function tallySvg(n, c) {
  const g = Math.max(1, Math.ceil(n / 5)), w = g * 30; let p = "";
  for (let i = 0; i < n; i++) { const grp = Math.floor(i / 5), j = i % 5, x = grp * 30 + 4 + j * 5; p += j < 4 ? `<path d="M${x} 4 L${x + 0.6} 22"/>` : `<path d="M${grp * 30 + 1} 18 L${grp * 30 + 24} 7"/>`; }
  return `<svg viewBox="0 0 ${Math.max(w, 150)} 26" preserveAspectRatio="xMinYMid meet" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round">${p || `<path d="M4 13h18" stroke="var(--line)" stroke-dasharray="3 4"/>`}</svg>`;
}
function cTallies() {
  const has = (m) => (k) => !!(S.days[k] && S.days[k].checks && S.days[k].checks[m]);
  const rows = [["Clean", streak(has("clean")), "var(--rose)"], ["Prayers", streak((k) => !!(S.days[k] && (S.days[k].prayers || []).every(Boolean))), "var(--teal)"], ["Gym", streak(has("gym")), "var(--ember)"], ["Cooked", streak(has("cooked")), "var(--ochre)"], ["Read", streak(has("read")), "var(--blue)"]];
  return `<div class="tally">${rows.map(([l, n, c]) => `<div class="tl"><span>${l}</span>${tallySvg(n, c)}<b>${n}</b></div>`).join("")}</div>`;
}
function cCrave(k) {
  const d = day(k);
  return `<div class="crave"><select id="cs" aria-label="Strength 1 to 10">${Array.from({ length: 10 }, (_, i) => `<option value="${i + 1}">${i + 1}/10</option>`).join("")}</select><input id="ct" placeholder="What set it off?"><button id="cadd" data-day="${k}" style="background:var(--ember);border-color:var(--ember);color:#fff">Log</button></div>
  <div>${(d.cravings || []).map((c, i) => `<span class="chip">${esc(c.t)} · ${esc(c.s)}/10${c.trig ? " · " + esc(c.trig) : ""}<button data-day="${k}" data-dc="${i}" aria-label="Remove">×</button></span>`).join("") || `<p class="mute" style="margin:12px 0 0">None logged. Each one passes.</p>`}</div>`;
}
function cLog(k) {
  const d = day(k);
  return `<div class="g2"><div><label class="f">Bed time</label><input type="time" data-day="${k}" data-f="bed" value="${esc(d.bed)}"></div><div><label class="f">Wake time</label><input type="time" data-day="${k}" data-f="wake" value="${esc(d.wake)}"></div>
  <div><label class="f">Pages read</label><input type="number" inputmode="numeric" min="0" data-day="${k}" data-f="pages" value="${esc(d.pages)}"></div><div><label class="f">Saved, no delivery ($)</label><input type="number" inputmode="decimal" min="0" data-day="${k}" data-f="money" value="${esc(d.money)}"></div></div>`;
}
const card = (cls, title, body) => `<section class="card ${cls}">${title ? `<h2>${title}</h2>` : ""}${body}</section>`;
function dnav() {
  const n = dayNum(sel);
  return `<div class="card" style="margin-bottom:16px"><div class="dnav"><button data-shift="-1" aria-label="Previous day">‹</button><div style="text-align:center"><div class="mute">${n >= 1 && n <= DAYS ? "Day " + n + " of 30" : "Before the 30 days"}</div><b class="serif" style="font-size:20px">${esc(nice(sel))}${sel === todayK() ? " · today" : ""}</b></div><button data-shift="1" aria-label="Next day">›</button></div><div style="margin:16px auto 0;max-width:560px">${cMonth()}</div></div>`;
}

/* ---------- pages ---------- */
function vHome() {
  const t = todayK(), n = dayNum(t), h = new Date().getHours(), got = done(t);
  const hi = h < 5 ? "Up before the sun" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  const q = QUOTES[((n % QUOTES.length) + QUOTES.length) % QUOTES.length];
  const reading = live("books").filter(([, b]) => b.status === "Reading");
  const big = n < 1 ? `Day 1<small>starts tomorrow, ${esc(nice(key(START)))}</small>` : n > DAYS ? `Done<small>30 days complete</small>` : `Day ${n}<small>of 30 · Dec 12 to Jan 10</small>`;
  return `<div class="pagehead"><div class="hand">${hi}</div><h1>${esc(nice(t, true))}</h1></div>
  <div class="grid">
    <section class="card hero s8">${got >= TOTAL ? `<div class="kept-stamp">KEPT</div>` : ""}
      <div><div class="daybig">${big}</div><div class="score"><b>${got}/${TOTAL}</b><span class="mute">minimums today</span></div></div>
      <div>${cMonth()}<div class="mute" style="margin-top:10px">Filled dots are kept days. Tap a day to open it.</div></div></section>
    <section class="card note s4"><div class="mute">Today's line</div><q>${esc(q[0])}</q><div class="who">${esc(q[1])}</div></section>
    ${card("s5", "Top 3 today", cTop3(t))}
    ${card("s7", "Minimums", cMins(t) + `<div style="margin-top:14px">${cPray(t)}</div>`)}
    ${card("s6", "Streaks", cTallies())}
    <section class="card s6"><h2>${h >= 17 ? "Close the day" : "Reading now"}</h2>
      ${h >= 17 ? `<p class="mute" style="margin-top:0">Three questions and tomorrow's top 3. Five minutes.</p><a class="btn" href="#tonight" style="display:inline-flex;align-items:center;min-height:44px;padding:0 18px;border-radius:12px;text-decoration:none;color:var(--card)">Open tonight's page</a>` : ""}
      ${h < 17 || reading.length ? `<div class="row" style="margin-top:${h >= 17 ? 16 : 0}px;align-items:stretch">${reading.slice(0, 2).map(([, b]) => `<div class="cover" style="--bc:${coverOf(b.title)};width:96px;padding:10px 8px 8px 14px"><h3 style="font-size:13px;margin-top:8px">${esc(b.title)}</h3></div>`).join("")}
        <div style="flex:1;min-width:150px"><p style="margin:0 0 8px">${reading.length ? reading.map(([, b]) => `<b>${esc(b.title)}</b>`).join(" and ") : "No book open yet."}</p><a class="ghost" href="#read">Go to the shelf ›</a></div></div>` : ""}
    </section>
  </div>`;
}
function vToday() {
  return `<div class="pagehead"><div class="hand">One day at a time</div><h1>Today</h1></div>${dnav()}
  <div class="grid"><div class="s7" style="display:grid;gap:16px">${card("", "Top 3", cTop3(sel))}${card("", "Minimums", cMins(sel))}${card("", "Prayers", cPray(sel))}</div>
  <div class="s5" style="display:grid;gap:16px;align-content:start">${card("", "Cravings", cCrave(sel))}${card("", "Log", cLog(sel))}</div></div>`;
}
function vTonight() {
  const d = day(sel), t = add(sel, 1), n = day(t);
  return `<div class="pagehead"><div class="hand">Close the book on today</div><h1>Tonight</h1></div>${dnav()}
  <div class="grid">
    ${card("s6 page", "Close out " + esc(nice(sel)), `<label class="f">How did today go?</label><textarea data-day="${sel}" data-f="journal.good">${esc(d.journal.good)}</textarea>
      <label class="f">What was hard?</label><textarea data-day="${sel}" data-f="journal.hard">${esc(d.journal.hard)}</textarea>
      <label class="f">One win</label><input data-day="${sel}" data-f="journal.win" value="${esc(d.journal.win)}">`)}
    ${card("s6", "Plan " + esc(nice(t)), `<p class="mute" style="margin-top:0">Gym at 6:00. What three things make tomorrow a good day?</p>${cTop3(t)}
      <label class="f">Evening plan, for the craving window</label><input data-day="${t}" data-f="evening" value="${esc(n.evening)}">`)}
  </div>`;
}
function vJournal() {
  const ks = Object.keys(S.days).filter((k) => { const j = S.days[k].journal || {}; return j.good || j.hard || j.win; }).sort().reverse();
  return `<div class="pagehead"><div class="hand">Every night, a page</div><h1>Journal</h1></div>
  <div class="grid">${ks.map((k) => { const j = S.days[k].journal, n = dayNum(k); return card("page s6", esc(nice(k)) + (n >= 1 && n <= DAYS ? ` <span class="hand" style="color:var(--ember);font-size:22px">day ${n}</span>` : ""), `${j.good ? `<p>${esc(j.good)}</p>` : ""}${j.hard ? `<p class="mute"><b>Hard:</b> ${esc(j.hard)}</p>` : ""}${j.win ? `<p><b>Win:</b> ${esc(j.win)}</p>` : ""}`); }).join("") || card("s12", "", `<p class="mute" style="margin:0">Your entries from the Tonight page land here.</p>`)}</div>`;
}
function vRead() {
  const bs = live("books"), grp = (s) => bs.filter(([, b]) => b.status === s);
  const pages = Object.values(S.days).reduce((a, d) => a + (Number(d.pages) || 0), 0);
  const shelf = (list) => `<div class="shelf">${list.map(([id, b]) => `<div class="book"><div class="cover" style="--bc:${coverOf(b.title)}"><h3>${esc(b.title)}</h3><span>${esc(b.author)}</span></div>${b.note ? `<div class="hand" style="font-size:19px;color:var(--ember);line-height:1.1">${esc(b.note)}</div>` : ""}<select data-bs="${id}" aria-label="Status of ${esc(b.title)}">${BST.map((s) => `<option ${b.status === s ? "selected" : ""}>${s}</option>`).join("")}</select></div>`).join("")}</div>`;
  return `<div class="pagehead"><div class="hand">The book goes where the phone used to be</div><h1>Reading</h1></div>
  <div class="grid">${card("s8", "", `<div class="stats"><div class="stat"><b>${grp("Reading").length}</b><span>Reading</span></div><div class="stat"><b>${grp("Finished").length}</b><span>Finished</span></div><div class="stat"><b>${pages}</b><span>Pages logged</span></div></div>`)}
  <form class="card s4" id="bf"><h2>Add a book</h2><input name="title" required placeholder="Title" aria-label="Title"><input name="author" placeholder="Author" aria-label="Author" style="margin-top:8px"><button class="btn" style="margin-top:10px;width:100%">Add to shelf</button></form>
  ${BST.map((s) => grp(s).length ? card("s12", s, shelf(grp(s))) : "").join("")}</div>`;
}
function vTrades() {
  const ts = live("trades").sort((a, b) => (b[1].date || "").localeCompare(a[1].date || ""));
  const fol = ts.filter(([, t]) => t.followed === "Yes").length, pts = ts.reduce((a, [, t]) => a + (Number(t.result) || 0), 0), bt = ts.filter(([, t]) => t.kind === "Backtest").length;
  return `<div class="pagehead"><div class="hand">One model · sim and backtest only</div><h1>Trading journal</h1></div>
  <div class="grid">${card("s12", "", `<div class="stats"><div class="stat"><b>${ts.length}</b><span>Logged · ${bt} backtests</span></div><div class="stat"><b>${ts.length ? Math.round((fol / ts.length) * 100) + "%" : "–"}</b><span>Followed the plan</span></div><div class="stat"><b>${pts > 0 ? "+" : ""}${Math.round(pts * 100) / 100}</b><span>Net points</span></div></div>`)}
  <form class="card g2 s5" id="tf" style="align-content:start"><h2 class="full" style="margin:0">Log a trade</h2>
    <div><label class="f">Date</label><input type="date" name="date" value="${todayK()}"></div><div><label class="f">Type</label><select name="kind"><option>Backtest</option><option>Sim</option></select></div>
    <div><label class="f">Session</label><select name="session"><option>Asia</option><option>London</option><option selected>NY</option></select></div><div><label class="f">Direction</label><select name="dir"><option>Long</option><option>Short</option></select></div>
    <div class="full"><label class="f">Setup and entry reason</label><input name="setup"></div>
    <div><label class="f">Result (pts)</label><input name="result" type="number" step="any" inputmode="decimal"></div><div><label class="f">Followed the plan?</label><select name="followed"><option>Yes</option><option>No</option></select></div>
    <div class="full"><label class="f">How I felt before entering</label><input name="feel"></div>
    <div class="full"><label class="f">Chart link</label><input name="link" type="url" placeholder="https://"></div>
    <div class="full"><label class="f">Notes</label><textarea name="notes"></textarea></div>
    <button class="btn full">Save trade</button></form>
  ${card("s7", "History", ts.map(([id, t]) => `<div class="ent"><div class="row sp"><h3>${esc(t.date)} · ${esc(t.kind)} · ${esc(t.session)} ${esc(t.dir)}</h3><b class="serif">${t.result !== "" && t.result != null ? esc(t.result) + " pts" : ""}</b></div>
    ${t.setup ? `<p class="mute">${esc(t.setup)}</p>` : ""}${t.feel ? `<p class="mute">Felt: ${esc(t.feel)}</p>` : ""}${t.notes ? `<p>${esc(t.notes)}</p>` : ""}
    <div class="row"><span class="pill ${t.followed === "No" ? "bad" : ""}">Plan ${t.followed === "Yes" ? "followed" : "broken"}</span>${/^https:\/\//.test(t.link || "") ? `<a href="${esc(t.link)}" target="_blank" rel="noopener">Chart</a>` : ""}<button class="ghost" style="margin-left:auto;color:var(--rose)" data-del="trades:${id}">Delete</button></div></div>`).join("") || `<p class="mute" style="margin:0">No trades logged yet. The first backtest goes here.</p>`)}</div>`;
}
function vJobs() {
  const js = live("jobs").sort((a, b) => (b[1].date || "").localeCompare(a[1].date || "")), t = todayK();
  const c = (s) => js.filter(([, j]) => j.status === s).length, isDue = (j) => j.follow && j.follow <= t && ["Applied", "Interview"].includes(j.status);
  return `<div class="pagehead"><div class="hand">Keep Walmart until an offer is signed</div><h1>Job tracker</h1></div>
  <div class="grid">${card("s12", "", `<div class="stats"><div class="stat"><b>${js.length - c("Saved")}</b><span>Applied</span></div><div class="stat"><b>${c("Interview")}</b><span>Interviews</span></div><div class="stat"><b>${js.filter(([, j]) => isDue(j)).length}</b><span>Follow-ups due</span></div></div>`)}
  <form class="card g2 s5" id="jf" style="align-content:start"><h2 class="full" style="margin:0">Add an application</h2>
    <div><label class="f">Company</label><input name="company" required></div><div><label class="f">Role</label><input name="role" required></div>
    <div><label class="f">Date applied</label><input type="date" name="date" value="${t}"></div><div><label class="f">Status</label><select name="status">${JST.map((s) => `<option ${s === "Applied" ? "selected" : ""}>${s}</option>`).join("")}</select></div>
    <div><label class="f">Follow up on</label><input type="date" name="follow"></div><div><label class="f">Link</label><input type="url" name="link" placeholder="https://"></div>
    <div class="full"><label class="f">Notes</label><input name="notes"></div><button class="btn full">Save</button></form>
  ${card("s7", "Applications", js.map(([id, j]) => `<div class="ent"><div class="row sp"><div><h3>${esc(j.role)}</h3><div class="mute">${esc(j.company)} · ${esc(j.date)}</div></div><select class="sel-sm" data-js="${id}" aria-label="Status">${JST.map((s) => `<option ${j.status === s ? "selected" : ""}>${s}</option>`).join("")}</select></div>
    ${j.follow ? `<div class="${isDue(j) ? "due" : "mute"}">Follow up ${esc(nice(j.follow))}</div>` : ""}${j.notes ? `<p>${esc(j.notes)}</p>` : ""}
    <div class="row">${/^https:\/\//.test(j.link || "") ? `<a href="${esc(j.link)}" target="_blank" rel="noopener">Posting</a>` : ""}<button class="ghost" style="margin-left:auto;color:var(--rose)" data-del="jobs:${id}">Delete</button></div></div>`).join("") || `<p class="mute" style="margin:0">No applications yet.</p>`)}</div>`;
}
function vPlan() {
  const saved = Object.values(S.days).reduce((a, d) => a + (Number(d.money) || 0), 0);
  const kept = Object.keys(S.days).filter((k) => dayNum(k) >= 1 && dayNum(k) <= DAYS && done(k) >= TOTAL).length;
  return `<div class="pagehead"><div class="hand">A direction, not a schedule</div><h1>The plan</h1></div>
  <div class="grid">${card("s12", "", `<div class="stats"><div class="stat"><b>${kept}</b><span>Days kept</span></div><div class="stat"><b>${streak((k) => !!(S.days[k] && S.days[k].checks && S.days[k].checks.clean))}</b><span>Clean streak</span></div><div class="stat"><b>$${Math.round(saved)}</b><span>Saved on delivery</span></div></div>`)}
  ${card("s7 plan", "Dec 12 to Jan 10", `<ul><li><b>Base first.</b> Sleep is protected, prayers on time, stay clean, cook.</li>
    <li><b>Trading.</b> One model and a one-page written plan in week 1. Sim and backtest only, and journal everything. At the end, decide in writing what has to be true to go live.</li>
    <li><b>Jobs.</b> Resume numbers first, then steady applications and follow-ups.</li><li><b>Reading.</b> A book replaces the phone at night.</li></ul>`)}
  <section class="card note s5"><div class="mute">On a bad day</div><q style="font-size:19px">Do only the floor: prayers, stay clean, gym, one cooked meal, a few pages, plan tomorrow.</q><div class="who">Never miss two in a row.</div></section>
  ${card("s12 plan", "", `<details><summary>Weekly review questions</summary><ul style="margin-top:10px"><li>Days clean, and what triggered the hardest moment?</li><li>Average bed and wake time?</li><li>Which prayers slipped?</li><li>Gym days, and meals cooked vs ordered?</li><li>Applications sent, and replies back?</li><li>Backtests logged, and sim trades that followed the plan?</li><li>One thing to change next week.</li></ul></details>`)}</div>`;
}
function vMore() {
  return `<div class="pagehead"><div class="hand">Everything else</div><h1>More</h1></div>
  <div class="grid">${card("s6 morelist", "", ["journal", "trades", "jobs", "plan"].map((h) => `<a href="#${h}">${IC[h]}${NAV.find((x) => x[0] === h)[1]}</a>`).join(""))}
  ${card("s6", "Account", `<p style="margin:0 0 4px">${Sync.user ? esc(Sync.user.email) : "This device only"}</p><p class="mute sync" style="margin:0 0 12px">${esc(Sync.status)}</p>${Sync.user ? `<button id="out" style="color:var(--rose)">Sign out</button>` : ""}`)}</div>`;
}
const V = { home: vHome, today: vToday, tonight: vTonight, read: vRead, more: vMore, journal: vJournal, trades: vTrades, jobs: vJobs, plan: vPlan };
const TAB = { journal: "more", trades: "more", jobs: "more", plan: "more" };

function shell(inner) {
  const t = todayK(), n = dayNum(t);
  return `<div class="shell"><aside class="side"><a class="brand" href="#home"><span class="mark">R</span>Reset</a>
    ${NAV.slice(0, 5).map(([h, l]) => `<a class="nav ${view === h ? "on" : ""}" href="#${h}">${IC[h]}${l}</a>`).join("")}
    <div class="grp">Work</div>${NAV.slice(5).map(([h, l]) => `<a class="nav ${view === h ? "on" : ""}" href="#${h}">${IC[h]}${l}</a>`).join("")}
    <div class="foot"><div class="serif" style="font-size:16px;color:var(--ink);font-weight:700">${n < 1 ? "Starts tomorrow" : n > DAYS ? "30 days done" : "Day " + n + " of 30"}</div>${Sync.user ? esc(Sync.user.email) + "<br>" : ""}<span class="sync">${esc(Sync.status)}</span>${Sync.user ? `<br><button class="ghost" id="out" style="color:var(--rose);padding:0;min-height:32px">Sign out</button>` : ""}</div></aside>
    <main class="main"><div class="mtop"><a class="brand" href="#home"><span class="mark">R</span>Reset</a><span class="sync">${esc(Sync.status)}</span></div>${inner}</main></div>
    <div class="bar"><nav>${[["home", "Home"], ["today", "Today"], ["tonight", "Tonight"], ["read", "Read"], ["more", "More"]].map(([h, l]) => `<a href="#${h}" class="${(TAB[view] || view) === h ? "on" : ""}">${IC[h]}${l}</a>`).join("")}</nav></div>`;
}

/* ---------- sign in ---------- */
let gateMode = "in";
function vGate() {
  const m = gateMode;
  return `<div class="gate"><div class="card"><div class="brand" style="margin-bottom:18px"><span class="mark">R</span>Reset</div>
  <div class="hand" style="font-size:24px;color:var(--ember)">Thirty days, one page at a time</div><h1 style="font-size:32px">${m === "up" ? "Create account" : m === "reset" ? "Reset password" : "Sign in"}</h1>
  <form id="gf" style="margin-top:8px"><label class="f">Email</label><input name="e" type="email" autocomplete="email" required>
  ${m !== "reset" ? `<label class="f">Password</label><input name="p" type="password" autocomplete="${m === "up" ? "new-password" : "current-password"}" minlength="6" required>` : ""}
  <button class="btn" style="margin-top:16px;width:100%">${m === "up" ? "Create account" : m === "reset" ? "Send reset link" : "Sign in"}</button><div class="err" id="gerr"></div></form>
  <div class="row sp"><button class="ghost" data-gm="${m === "in" ? "up" : "in"}">${m === "in" ? "Create an account" : "I have an account"}</button>${m === "in" ? `<button class="ghost" data-gm="reset">Forgot password?</button>` : ""}</div></div></div>`;
}

/* ---------- render ---------- */
function render(force) {
  const app = $("#app"), a = document.activeElement;
  if (!force && app.contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) return;
  if (Sync.on && !Sync.user) { app.innerHTML = vGate(); return; }
  app.innerHTML = shell(V[view]());
}
function route() { const h = location.hash.slice(1); view = V[h] ? h : "home"; sel = todayK(); render(true); window.scrollTo(0, 0); }
addEventListener("hashchange", route);

/* ---------- events ---------- */
const timers = {};
document.addEventListener("input", (e) => {
  const f = e.target.dataset.f; if (!f) return;
  const k = e.target.dataset.day || sel; setPath(day(k), f, e.target.value);
  clearTimeout(timers[k]); timers[k] = setTimeout(() => touch("days", k), 500);
});
document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.dataset.bs) { S.books[t.dataset.bs].status = t.value; touch("books", t.dataset.bs); t.blur(); render(true); }
  if (t.dataset.js) { S.jobs[t.dataset.js].status = t.value; touch("jobs", t.dataset.js); t.blur(); render(true); }
});
function celebrate(k, before) { if (before < TOTAL && done(k) >= TOTAL) toast(k === todayK() ? "Day kept. Stamped." : "That day is kept."); }
document.addEventListener("click", async (e) => {
  const b = e.target.closest("button"); if (!b) return; const ds = b.dataset, k = ds.day || sel;
  if (ds.chk) { const d = day(k), was = done(k); d.checks[ds.chk] = !d.checks[ds.chk]; touch("days", k); render(true); celebrate(k, was); }
  else if (ds.go) { sel = ds.go; if (view === "home") { location.hash = "today"; setTimeout(() => { sel = ds.go; render(true); }, 0); } else render(true); }
  else if (ds.shift) { sel = add(sel, +ds.shift); render(true); }
  else if (ds.pr) { const d = day(k), was = done(k); d.prayers[+ds.pr] = d.prayers[+ds.pr] ? 0 : 1; touch("days", k); render(true); celebrate(k, was); }
  else if (ds.dc) { const d = day(k); d.cravings.splice(+ds.dc, 1); touch("days", k); render(true); }
  else if (ds.del) { const [c, id] = ds.del.split(":"); if (ds.sure) { S[c][id] = { del: true }; touch(c, id); render(true); } else { ds.sure = 1; b.textContent = "Tap to confirm"; } }
  else if (ds.gm) { gateMode = ds.gm; render(true); }
  else if (b.id === "cadd") { const d = day(k), n = new Date(); d.cravings.push({ t: pad(n.getHours()) + ":" + pad(n.getMinutes()), s: $("#cs").value, trig: $("#ct").value.trim() }); touch("days", k); render(true); toast("Logged. Ride it out."); }
  else if (b.id === "out") { await Sync.signOut(); render(true); }
});
document.addEventListener("submit", async (e) => {
  e.preventDefault(); const f = e.target, o = Object.fromEntries(new FormData(f)), id = nid();
  if (f.id === "gf") {
    const err = $("#gerr"); err.textContent = "Working…"; let r;
    try { r = gateMode === "up" ? await Sync.signUp(o.e, o.p) : gateMode === "reset" ? await Sync.reset(o.e) : await Sync.signIn(o.e, o.p); } catch (x) { r = { error: { message: "No connection. Try again." } }; }
    if (r.error) { err.textContent = r.error.message; return; }
    if (gateMode === "reset") { err.textContent = "Check your email for the reset link."; return; }
    if (gateMode === "up" && !(r.data && r.data.session)) { err.textContent = "Check your email to confirm, then sign in."; gateMode = "in"; return; }
    render(true); return;
  }
  if (f.id === "tf") { S.trades[id] = o; touch("trades", id); toast("Trade saved"); }
  if (f.id === "bf") { S.books[id] = { title: o.title, author: o.author, status: "Up next", note: "" }; touch("books", id); toast("Added to the shelf"); }
  if (f.id === "jf") { S.jobs[id] = o; touch("jobs", id); toast("Application saved"); }
  render(true);
});

/* ---------- boot ---------- */
Sync.init(route);

// Trade math for the journal. Every number on a trade is worked out here from what was typed in,
// so the journal, the stats and the Trading overview always agree.

// Dollars per point, per contract.
export const POINT_VALUE = { MNQ: 2, NQ: 20, MES: 5, ES: 50, MYM: 0.5, YM: 5, M2K: 5, RTY: 50, MGC: 10, GC: 100 };
export const CONTRACTS = Object.keys(POINT_VALUE);
export const SESSIONS = ["Asia", "London", "NY AM", "NY PM"];
export const ACCOUNT_TYPES = ["Paper", "Funded", "Live", "Backtest"];

const n = (v) => (v === "" || v == null || isNaN(Number(v)) ? null : Number(v));
const mins = (a, b) => {
  if (!a || !b) return null;
  const [h1, m1] = a.split(":").map(Number), [h2, m2] = b.split(":").map(Number);
  let d = h2 * 60 + m2 - (h1 * 60 + m1); if (d < 0) d += 24 * 60; return d;
};

/** All the worked-out numbers for one trade. */
export function calc(t) {
  const pv = POINT_VALUE[t.contract] || POINT_VALUE.MNQ;
  const size = n(t.size) || 1;
  const sign = t.dir === "Short" ? -1 : 1;
  const entry = n(t.entry), exit = n(t.exit), stop = n(t.stop), target = n(t.target), fees = n(t.fees) || 0;
  // Older journal entries only have a points result.
  const pts = entry != null && exit != null ? (exit - entry) * sign : n(t.result);
  const risk = entry != null && stop != null ? Math.abs(entry - stop) : null;
  const reward = entry != null && target != null ? Math.abs(target - entry) : null;
  const gross = pts == null ? null : pts * pv * size;
  const net = gross == null ? null : gross - fees;
  const r = pts != null && risk ? pts / risk : null;
  const outcome = net == null ? "" : net > 0 ? "Win" : net < 0 ? "Loss" : "Breakeven";
  return { pv, size, pts, risk, riskUsd: risk == null ? null : risk * pv * size, reward, plannedR: risk && reward ? reward / risk : null, gross, net, fees, r, outcome, minutes: mins(t.tin, t.tout) };
}

/** Summary numbers for a list of trades. */
export function stats(list) {
  const cs = list.map(calc);
  const done = cs.filter((c) => c.net != null);
  const wins = done.filter((c) => c.net > 0).length, losses = done.filter((c) => c.net < 0).length;
  const rs = cs.filter((c) => c.r != null);
  const winsUsd = done.filter((c) => c.net > 0).reduce((a, c) => a + c.net, 0), lossUsd = -done.filter((c) => c.net < 0).reduce((a, c) => a + c.net, 0);
  const fol = list.filter((t) => t.followed === "Yes").length;
  return {
    count: list.length,
    wins, losses,
    winRate: wins + losses ? wins / (wins + losses) : null,
    net: done.reduce((a, c) => a + c.net, 0),
    pts: cs.reduce((a, c) => a + (c.pts || 0), 0),
    avgR: rs.length ? rs.reduce((a, c) => a + c.r, 0) / rs.length : null,
    pf: lossUsd ? winsUsd / lossUsd : winsUsd ? Infinity : null,
    followed: list.length ? fol / list.length : null
  };
}

export const usd = (v, sign = true) => v == null ? "–" : (sign && v > 0 ? "+" : v < 0 ? "−" : "") + "$" + Math.abs(v).toLocaleString(undefined, { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });
export const rr = (v) => v == null ? "–" : (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(2) + "R";
export const ptsTxt = (v) => v == null ? "–" : (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(Math.round(v * 100) / 100).toLocaleString() + " pts";
export const price = (v) => v === "" || v == null ? "–" : Number(v).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const pct = (v) => v == null ? "–" : Math.round(v * 100) + "%";
export const clock = (hm) => { if (!hm) return ""; const [h, m] = hm.split(":").map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };

/** The account a trade belongs to, by id; older trades fall back to their type. */
export const acctOf = (accounts, t) => (t.acct && accounts[t.acct] && !accounts[t.acct].del ? accounts[t.acct] : null);
export const acctLabel = (accounts, t) => { const a = acctOf(accounts, t); return a ? a.name : t.kind || "No account"; };

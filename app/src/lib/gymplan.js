// Gym plan: the order of days you set yourself, like Chest, Back, Shoulders, Legs, Rest, then repeat.
// Stored as settings/main.gymPlan: a list of muscle ids from lib/exercises.js, or "rest".
// Where you are in it comes from what you logged: the last gym or rest day decides what's next.
// Days with nothing logged are skipped, so missing a day doesn't move the plan on.

export const planOf = (S) => ((S.settings && S.settings.main) || {}).gymPlan || [];

/** What a day was: "rest", a list of muscle ids, or null if nothing usable was logged. */
function dayWas(S, k) {
  const d = (S.days || {})[k];
  if (d && d.checks && d.checks.rest) return "rest";
  const g = (S.gym || {})[k] && !(S.gym || {})[k].del ? S.gym[k] : Object.values(S.gym || {}).find((x) => x && !x.del && x.date === k);
  if (g && (g.groups || []).length) return g.groups;
  return null;
}
const fits = (step, was) => (step === "rest" ? was === "rest" : Array.isArray(was) && was.includes(step));

/**
 * Where the plan stands for day k.
 * today: what day k was logged as (or null). next: the plan index for day k if nothing is logged yet,
 * otherwise the index for the day after. matched: whether past logs placed you in the plan.
 */
export function planState(S, k) {
  const plan = planOf(S); if (!plan.length) return null;
  const dates = new Set([...Object.keys(S.days || {}), ...Object.entries(S.gym || {}).filter(([, g]) => g && !g.del).map(([id, g]) => g.date || id)]);
  const today = dayWas(S, k);
  // Newest first, up to and including k when k is logged.
  const hist = [...dates].filter((x) => x < k || (x === k && today)).sort().reverse().map((x) => dayWas(S, x)).filter(Boolean).slice(0, 12);
  let at = -1;
  for (let j = 0; j < hist.length && at < 0; j++) {
    const cands = plan.map((s, i) => i).filter((i) => fits(plan[i], hist[j]));
    if (!cands.length) continue;
    // Several places fit (two rest days, say): use the day before to pick the right one.
    const prev = hist[j + 1];
    at = (prev && cands.find((i) => fits(plan[(i - 1 + plan.length) % plan.length], prev))) ?? cands[cands.length - 1];
  }
  const next = at < 0 ? 0 : (at + 1) % plan.length;
  return { plan, today, next, matched: at >= 0 };
}

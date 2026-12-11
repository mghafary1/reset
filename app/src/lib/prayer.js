// Prayer times from aladhan.com for the saved location. Cached per day in the browser.
import { useEffect, useState } from "react";
import { PRAYERS } from "./config.js";
import { pad } from "./dates.js";

const cacheKey = (d, s) => `reset-pt-${d}-${s.lat}-${s.lng}-${s.method}`;

export function usePrayerTimes(s, dateKey) {
  const [times, setTimes] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    if (!s || s.lat == null) { setTimes(null); return; }
    const ck = cacheKey(dateKey, s);
    try { const c = JSON.parse(localStorage.getItem(ck) || "null"); if (c) { setTimes(c); return; } } catch (e) {}
    const [y, m, d] = dateKey.split("-");
    let off = false;
    fetch(`https://api.aladhan.com/v1/timings/${d}-${m}-${y}?latitude=${s.lat}&longitude=${s.lng}&method=${s.method || 2}`)
      .then((r) => r.json())
      .then((j) => {
        if (off) return;
        const t = j && j.data && j.data.timings; if (!t) throw new Error();
        const out = {}; PRAYERS.forEach((p) => (out[p] = String(t[p]).slice(0, 5))); out.Sunrise = String(t.Sunrise).slice(0, 5);
        setTimes(out); setErr(""); try { localStorage.setItem(ck, JSON.stringify(out)); } catch (e) {}
      })
      .catch(() => !off && setErr("Couldn't load prayer times."));
    return () => { off = true; };
  }, [s && s.lat, s && s.lng, s && s.method, dateKey]);
  return { times, err };
}

/** "5:42 AM" from "05:42". */
export const ampm = (t) => { if (!t) return ""; let [h, m] = t.split(":").map(Number); const a = h >= 12 ? "PM" : "AM"; h = h % 12 || 12; return `${h}:${pad(m)} ${a}`; };

/** The next prayer from now, with minutes left. */
export function nextPrayer(times, now = new Date()) {
  if (!times) return null;
  const mins = now.getHours() * 60 + now.getMinutes();
  for (const p of PRAYERS) { const [h, m] = times[p].split(":").map(Number); const at = h * 60 + m; if (at > mins) return { name: p, at: times[p], left: at - mins }; }
  const [h, m] = times.Fajr.split(":").map(Number);
  return { name: "Fajr", at: times.Fajr, left: 24 * 60 - mins + h * 60 + m, tomorrow: true };
}
export const leftText = (n) => (n >= 60 ? `${Math.floor(n / 60)}h ${n % 60}m` : `${n}m`);

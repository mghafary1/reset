import { useState } from "react";
import { useStore, settings, update, auth } from "../lib/store.js";
import { METHODS, VERSION, GYM_TARGET, MAX_REST } from "../lib/config.js";
import { todayK } from "../lib/dates.js";
import { usePrayerTimes, ampm } from "../lib/prayer.js";
import { Card, PageHead, Field, toast } from "../ui/ui.jsx";

export default function Settings() {
  const { S, meta } = useStore(); const s = settings(S).prayer || {};
  const [busy, setBusy] = useState(""); const [lat, setLat] = useState(s.lat ?? ""); const [lng, setLng] = useState(s.lng ?? ""); const [city, setCity] = useState(s.city || "");
  const save = (p) => update("settings", "main", (x) => { x.prayer = { ...(x.prayer || {}), ...p }; });
  const locate = () => {
    if (!navigator.geolocation) return setBusy("Location isn't available in this browser. Enter it below.");
    setBusy("Finding you…");
    navigator.geolocation.getCurrentPosition(
      (pos) => { const la = +pos.coords.latitude.toFixed(4), lo = +pos.coords.longitude.toFixed(4); setLat(la); setLng(lo); save({ lat: la, lng: lo, city: city || "Current location", method: s.method || 2 }); setBusy(""); toast("Location saved"); },
      () => setBusy("Couldn't get your location. Allow it in the browser, or enter it below."),
      { timeout: 10000 }
    );
  };
  const manual = (e) => { e.preventDefault(); const la = parseFloat(lat), lo = parseFloat(lng); if (isNaN(la) || isNaN(lo)) return setBusy("Enter numbers for latitude and longitude."); save({ lat: la, lng: lo, city: city.trim(), method: s.method || 2 }); setBusy(""); toast("Location saved"); };
  const { times } = usePrayerTimes(s, todayK());
  return (
    <>
      <PageHead hand="Make it yours" title="Settings" />
      <div className="grid">
        <Card title="Prayer times" span={7}>
          <p className="mute" style={{ marginTop: 0 }}>Times come from aladhan.com for your location and update every day.</p>
          <button className="btn" onClick={locate}>Use my location</button>
          {busy && <p className="mute">{busy}</p>}
          <form className="g2" onSubmit={manual} style={{ marginTop: 14 }}>
            <Field label="City name (just a label)" full><input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Your city" /></Field>
            <Field label="Latitude"><input value={lat} inputMode="decimal" onChange={(e) => setLat(e.target.value)} /></Field>
            <Field label="Longitude"><input value={lng} inputMode="decimal" onChange={(e) => setLng(e.target.value)} /></Field>
            <Field label="Calculation method" full><select value={s.method || 2} onChange={(e) => save({ method: +e.target.value })}>{METHODS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
            <button className="full">Save location</button>
          </form>
          {times && <p className="mute" style={{ marginBottom: 0 }}>Today: {["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"].map((p) => `${p} ${ampm(times[p])}`).join(" · ")}</p>}
        </Card>
        <Card title="Gym" span={5}>
          <label className="fld"><span>Gym days per week</span>
            <select value={settings(S).gymTarget || GYM_TARGET} onChange={(e) => update("settings", "main", (x) => { x.gymTarget = +e.target.value; })}>{[3, 4, 5, 6].map((n) => <option key={n} value={n}>{n} days</option>)}</select>
          </label>
          <p className="mute" style={{ marginBottom: 0 }}>On other days, tap Rest on the Gym row. Up to {MAX_REST} rest days a week still count as kept.</p>
        </Card>
        <Card title="Account" span={5}>
          <p style={{ margin: "0 0 4px" }}>{meta.user ? meta.user.email : "This device only"}</p>
          <p className="mute" style={{ margin: "0 0 14px" }}>{meta.status || "Saved on this device"}</p>
          {meta.user && <button className="danger" onClick={() => auth.signOut()}>Sign out</button>}
          <div className="ver">Version {VERSION}</div>
        </Card>
      </div>
    </>
  );
}

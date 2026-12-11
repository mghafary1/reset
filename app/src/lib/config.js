// Shown in Settings so you can tell which version your device is running.
export const VERSION = "1.8 · Dec 11";

// App-wide settings you might want to change.

// The 30 days: Dec 12, 2026 to Jan 10, 2027.
export const START = new Date(2026, 11, 12);
export const DAYS = 30;

// Supabase (same project as English with Ebru, so the same login works).
// The publishable key is safe to share: data is protected by row-level security.
export const SUPABASE_URL = "https://mrysnanvyghmjlfbyhpr.supabase.co";
export const SUPABASE_KEY = "sb_publishable_HyqSwykjYOG536qen6KasA_JogsR9T5";

// Browser storage key. Keep it the same so saved data keeps loading.
export const STORAGE_KEY = "reset30-v2";

export const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];

// The daily minimums. [id, label, colour, small note]
export const MINS = [
  ["clean", "Stayed clean", "var(--rose)", "Every craving ridden out"],
  ["gym", "Gym", "var(--ember)", "6:00 AM"],
  ["cooked", "Cooked, no delivery", "var(--ochre)", ""],
  ["read", "Read", "var(--blue)", "A book, not the phone"],
  ["talk", "Talked to someone", "var(--plum)", ""]
];
// Minimums plus "all prayers" and "planned tomorrow".
export const TOTAL = MINS.length + 2;

// Prayer time calculation methods (aladhan.com ids).
export const METHODS = [
  [2, "ISNA (North America)"],
  [13, "Diyanet (Turkey)"],
  [3, "Muslim World League"],
  [4, "Umm al-Qura (Makkah)"],
  [5, "Egyptian Authority"]
];

// Shown in Settings so you can tell which version your device is running.
export const VERSION = "2.6 · Dec 18";

// App-wide settings you might want to change.

// The reset: Dec 12, 2026. Planned for 30 days to Jan 10; he ended it on Jan 1, 2027 (21 days) when work started again.
export const START = new Date(2026, 11, 12);
export const DAYS = 21;
export const ENDED = true;
export const SPAN = "Dec 12 to Jan 1";

// Supabase (same project as English with Ebru, so the same login works).
// The publishable key is safe to share: data is protected by row-level security.
export const SUPABASE_URL = "https://mrysnanvyghmjlfbyhpr.supabase.co";
export const SUPABASE_KEY = "sb_publishable_HyqSwykjYOG536qen6KasA_JogsR9T5";

// Browser storage key. Keep it the same so saved data keeps loading.
export const STORAGE_KEY = "reset30-v2";

// Gym: a rest day also keeps the Gym minimum, up to this many per week (Mon to Sun).
export const MAX_REST = 3;
// Default weekly gym target; change it in Settings.
export const GYM_TARGET = 5;

export const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];

// The daily minimums. [id, label, colour, small note]
export const MINS = [
  ["clean", "Stayed clean", "var(--rose)", "Every craving ridden out"],
  ["gym", "Gym", "var(--ember)", "6:00 AM"],
  ["read", "Read", "var(--blue)", "A book, not the phone"]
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

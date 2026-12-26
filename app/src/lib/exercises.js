// Gym: muscle groups and the exercise library for the gym log's tap-to-pick list.
// Groups: [id, label, colour]. The first six ids are the original ones; keep them so old logs still read.
// To add an exercise, add its name to the group's list below.
export const GROUPS = [
  ["chest", "Chest", "var(--ember)"],
  ["shoulders", "Shoulders", "var(--plum)"],
  ["triceps", "Triceps", "var(--blue)"],
  ["biceps", "Biceps", "var(--teal)"],
  ["back", "Back", "var(--forest)"],
  ["legs", "Legs", "var(--ochre)"],
  ["glutes", "Glutes", "var(--rose)"],
  ["calves", "Calves", "var(--ochre)"],
  ["forearms", "Forearms", "var(--teal)"],
  ["core", "Core / abs", "var(--blue)"],
  ["cardio", "Cardio", "var(--rose)"],
  ["full", "Full body", "var(--plum)"]
];
export const GROUP_LABEL = Object.fromEntries(GROUPS.map(([g, l]) => [g, l]));
export const gOf = (id) => GROUPS.find((g) => g[0] === id) || [id, id, "var(--mute)"];

// A few common ones per muscle. Anything else: tap "+ Add" in the gym log, and it's kept for next time.
export const EXERCISES = {
  chest: ["Bench press", "Incline dumbbell press", "Dumbbell bench press", "Machine chest press", "Cable fly", "Pec deck", "Push-ups", "Chest dips"],
  back: ["Pull-ups", "Lat pulldown", "Seated cable row", "Barbell row", "Dumbbell row", "T-bar row", "Deadlift"],
  shoulders: ["Overhead press", "Dumbbell shoulder press", "Lateral raises", "Rear delt fly", "Face pulls", "Front raises", "Shrugs"],
  biceps: ["Barbell curl", "Dumbbell curl", "Hammer curls", "Preacher curl", "Cable curl", "Incline dumbbell curl"],
  triceps: ["Rope pushdown", "Overhead cable extension", "Skull crushers", "Tricep dips", "Close-grip bench press", "Kickbacks"],
  legs: ["Squat", "Leg press", "Romanian deadlift", "Leg extension", "Leg curl", "Lunges", "Bulgarian split squat", "Hack squat"],
  glutes: ["Hip thrust", "Glute bridge", "Cable kickback", "Abductor machine"],
  calves: ["Standing calf raise", "Seated calf raise"],
  forearms: ["Wrist curl", "Reverse curl", "Farmer's carry"],
  core: ["Plank", "Crunches", "Cable crunch", "Hanging leg raises", "Ab wheel", "Russian twists"],
  cardio: ["Treadmill", "Incline walk", "Stair climber", "Bike", "Rowing machine", "Elliptical", "Jump rope"],
  full: ["Clean and press", "Kettlebell swing", "Burpees", "Thrusters"]
};

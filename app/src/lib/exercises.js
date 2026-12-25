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

export const EXERCISES = {
  chest: [
    "Barbell bench press", "Incline barbell bench press", "Decline barbell bench press", "Close-grip bench press",
    "Dumbbell bench press", "Incline dumbbell press", "Decline dumbbell press", "Dumbbell fly", "Incline dumbbell fly",
    "Smith machine bench press", "Smith machine incline press", "Machine chest press", "Incline machine press",
    "Hammer Strength chest press", "Pec deck (machine fly)", "Cable crossover (high to low)", "Cable crossover (low to high)",
    "Cable fly (mid)", "Single-arm cable press", "Push-ups", "Incline push-ups", "Decline push-ups", "Diamond push-ups",
    "Weighted push-ups", "Chest dips", "Dumbbell pullover", "Svend press", "Floor press", "Landmine press"
  ],
  back: [
    "Deadlift", "Pull-ups", "Chin-ups", "Weighted pull-ups", "Assisted pull-up machine", "Lat pulldown (wide)",
    "Lat pulldown (close grip)", "Lat pulldown (underhand)", "Single-arm lat pulldown", "Straight-arm pulldown",
    "Barbell row", "Pendlay row", "Dumbbell row (single arm)", "Chest-supported dumbbell row", "T-bar row",
    "Seated cable row", "Wide-grip cable row", "Machine row", "Hammer Strength row", "Meadows row", "Inverted row",
    "Seal row", "Rack pull", "Back extension (hyperextension)", "Good morning", "Barbell shrug", "Dumbbell shrug",
    "Machine shrug", "Superman hold"
  ],
  shoulders: [
    "Overhead press (barbell)", "Seated dumbbell shoulder press", "Standing dumbbell press", "Arnold press",
    "Machine shoulder press", "Smith machine shoulder press", "Push press", "Lateral raises (dumbbell)",
    "Cable lateral raise", "Machine lateral raise", "Front raises (dumbbell)", "Plate front raise", "Cable front raise",
    "Rear delt fly (dumbbell)", "Reverse pec deck", "Cable rear delt fly", "Face pulls", "Upright row",
    "Landmine shoulder press", "Behind-the-neck press", "Y-raises", "Band pull-aparts", "Pike push-ups",
    "Handstand push-ups"
  ],
  biceps: [
    "Barbell curl", "EZ-bar curl", "Dumbbell curl", "Alternating dumbbell curl", "Hammer curls", "Incline dumbbell curl",
    "Preacher curl (EZ bar)", "Preacher curl (machine)", "Dumbbell preacher curl", "Concentration curl", "Cable curl",
    "Rope hammer curl", "Bayesian cable curl", "Spider curl", "Drag curl", "Cross-body hammer curl", "Zottman curl",
    "21s"
  ],
  triceps: [
    "Tricep pushdown (bar)", "Tricep pushdown (rope)", "Single-arm cable pushdown", "Overhead cable extension",
    "Overhead dumbbell extension", "Skull crushers (EZ bar)", "Dumbbell skull crushers", "Close-grip bench press",
    "Tricep dips", "Bench dips", "Assisted dip machine", "Tricep kickbacks", "Cable kickbacks",
    "Machine tricep extension", "JM press", "Close-grip push-ups"
  ],
  legs: [
    "Back squat", "Front squat", "Goblet squat", "Smith machine squat", "Hack squat", "Leg press", "Single-leg press",
    "Bulgarian split squat", "Walking lunges", "Reverse lunges", "Forward lunges", "Step-ups", "Leg extension",
    "Lying leg curl", "Seated leg curl", "Standing leg curl", "Romanian deadlift", "Dumbbell Romanian deadlift",
    "Stiff-leg deadlift", "Sumo deadlift", "Trap bar deadlift", "Nordic hamstring curl", "Pendulum squat",
    "Belt squat", "Box squat", "Sissy squat", "Wall sit", "Bodyweight squats", "Jump squats", "Adductor machine",
    "Abductor machine", "Box jumps"
  ],
  glutes: [
    "Hip thrust (barbell)", "Hip thrust machine", "Glute bridge", "Single-leg glute bridge", "Cable kickback",
    "Glute kickback machine", "Cable pull-through", "Sumo squat", "Frog pumps", "Curtsy lunge", "Kettlebell swing",
    "Banded lateral walk", "Fire hydrants"
  ],
  calves: [
    "Standing calf raise (machine)", "Seated calf raise", "Calf raise on leg press", "Smith machine calf raise",
    "Single-leg calf raise", "Donkey calf raise", "Tibialis raise"
  ],
  forearms: [
    "Wrist curl", "Reverse wrist curl", "Reverse curl", "Farmer's carry", "Dead hang", "Plate pinch", "Wrist roller",
    "Grip trainer"
  ],
  core: [
    "Plank", "Side plank", "Crunches", "Cable crunch", "Machine crunch", "Decline sit-ups", "Sit-ups",
    "Hanging leg raises", "Hanging knee raises", "Captain's chair leg raise", "Lying leg raises", "Ab wheel rollout",
    "Russian twists", "Bicycle crunches", "Mountain climbers", "Dead bug", "Bird dog", "Pallof press", "Woodchoppers",
    "V-ups", "Flutter kicks", "Hollow hold", "Toes to bar", "Dragon flag", "Oblique crunches", "Suitcase carry"
  ],
  cardio: [
    "Treadmill walk", "Incline treadmill walk", "Treadmill run", "Outdoor run", "Stair climber", "Elliptical",
    "Stationary bike", "Spin bike", "Assault / air bike", "Rowing machine", "Jump rope", "Swimming", "HIIT intervals",
    "Sprints", "Battle ropes", "Burpees", "Jumping jacks", "Sled push", "Sled pull", "Boxing / bag work", "Basketball",
    "Soccer", "Hiking", "Walk"
  ],
  full: [
    "Clean and press", "Power clean", "Hang clean", "Snatch", "Thrusters", "Kettlebell clean", "Turkish get-up",
    "Man makers", "Bear crawl", "Circuit training", "CrossFit WOD", "Stretching", "Mobility work", "Foam rolling",
    "Yoga"
  ]
};

# Reset

A personal home base: daily tracker, nightly journal, reading shelf, gym log, meals and grocery list, trading journal and job tracker. Built for both phone and desktop.

- Live site: https://mghafary1.github.io/reset/
- Sign in to sync between devices (Supabase). Data lives in the `reset_state` table; `setup.sql` creates it (run once in the Supabase SQL editor).
- Data is also kept in the browser, so it works offline.

## How it's built

React + Vite. The source is in `app/`; `npm run build` writes the finished site into the repo root (`index.html` and `assets/`), which GitHub Pages serves.

```
app/src/
  App.jsx            layout: sidebar (desktop), bottom bar (phone), sign-in
  modules/index.js   the list of modules: add one line here to add a page
  modules/*.jsx      one file per page (home, today, tonight, journal, reading, gym, meals, trading, jobs, plan, settings)
  ui/ui.jsx          shared pieces: Card, Stamp, MonthDots, Top3, Minimums, Prayers, Tally, toast
  ui/icons.jsx       icons
  lib/config.js      dates, habits, prayer names, Supabase keys
  lib/store.js       all data, saving and syncing (add a collection name for a new module's data)
  lib/prayer.js      prayer times from aladhan.com
  lib/content.js     quotes and the starting bookshelf
  styles.css         the look
```

## Working on it

```
cd app
npm install
npm run dev      # local preview
npm run build    # rebuild the site in the repo root, then commit and push
```

## Adding a module

1. Make `app/src/modules/thing.jsx` that exports a page component.
2. Add one line to `app/src/modules/index.js`.
3. If it stores data, add its collection name to `COLLECTIONS` in `app/src/lib/store.js`.

## Dec 25, 2026: one app
Reset now holds the life sections (Today, 2027, Money, Career, Trading, Body, Mind, People) in app/src/compass, with the 30-day reset as one section, all in the Midnight Glass look.
- Styles: app/src/shell.css (shell), app/src/reset.css (Reset pages, scoped to .rx), app/src/compass/compass.css (life sections, scoped to .cx).
- Life-section data: Supabase table life_state (see compass/setup.sql). Reset's data: reset_state as before.
- The old version is served at /classic/, and the branch classic-backup holds the code from before the merge.

# Reset

A 30-day reset tracker, built for a phone: daily minimums, prayers, a cravings log, sleep, a nightly journal with tomorrow's plan, a reading list, a trading journal and a job tracker.

- Live site: https://mghafary1.github.io/reset/
- Sign in to sync between devices (Supabase, set in `config.js`). Data lives in the `reset_state` table; run `setup.sql` once in the Supabase SQL editor to create it.
- Data is also kept in the browser, so it still works offline.
- `vendor/supabase.js` is the Supabase JS client (MIT license), version 2.117.2.

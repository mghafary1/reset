# Compass

A 2027 life dashboard, served at `/reset/life/` next to Reset.

- Source here (`compass/`), built into `../life` with `npm run build`.
- Sign-in: the same Supabase login as Reset.
- Reset's data (`reset_state`) is read, and Compass changes single records only (a day's top 3 and minimums, jobs, trades), merging newest-wins the same way Reset does. It never adds or removes Reset collections.
- Compass's own data lives in its own table, `life_state` (see `setup.sql`). Until that table exists, Compass saves on the device.

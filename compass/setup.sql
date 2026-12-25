-- Compass's own data. Run once in Supabase: SQL Editor > New query > paste > Run.
-- A new table, separate from Reset's reset_state. Only the signed-in user can read or write their row.
create table if not exists public.life_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.life_state enable row level security;
drop policy if exists "life own read" on public.life_state;
drop policy if exists "life own insert" on public.life_state;
drop policy if exists "life own update" on public.life_state;
create policy "life own read" on public.life_state for select using (auth.uid() = user_id);
create policy "life own insert" on public.life_state for insert with check (auth.uid() = user_id);
create policy "life own update" on public.life_state for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

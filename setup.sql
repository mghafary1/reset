-- Run once in Supabase: SQL Editor > New query > paste > Run.
-- One row per user holds that user's whole reset data. Only the signed-in user can read or write their row.
create table if not exists public.reset_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.reset_state enable row level security;

drop policy if exists "own row read" on public.reset_state;
drop policy if exists "own row insert" on public.reset_state;
drop policy if exists "own row update" on public.reset_state;

create policy "own row read" on public.reset_state for select using (auth.uid() = user_id);
create policy "own row insert" on public.reset_state for insert with check (auth.uid() = user_id);
create policy "own row update" on public.reset_state for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

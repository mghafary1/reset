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

-- Pictures for notes. Run once in Supabase: SQL Editor > New query > paste > Run.
-- A private bucket; each person can only see and change files in their own folder.
insert into storage.buckets (id, name, public) values ('notes', 'notes', false) on conflict (id) do nothing;

drop policy if exists "notes own read" on storage.objects;
drop policy if exists "notes own insert" on storage.objects;
drop policy if exists "notes own delete" on storage.objects;

create policy "notes own read" on storage.objects for select to authenticated using (bucket_id = 'notes' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "notes own insert" on storage.objects for insert to authenticated with check (bucket_id = 'notes' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "notes own delete" on storage.objects for delete to authenticated using (bucket_id = 'notes' and (storage.foldername(name))[1] = auth.uid()::text);

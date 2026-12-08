begin;

create table if not exists public.skyshree_records (
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('leads', 'templates')),
  id text not null check (char_length(id) between 1 and 200),
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  revision uuid not null default gen_random_uuid(),
  updated_at timestamptz not null default now(),
  primary key (owner_id, kind, id)
);
alter table public.skyshree_records enable row level security;
revoke all on public.skyshree_records from public, anon, authenticated;
grant select, insert, update on public.skyshree_records to authenticated;
drop policy if exists skyshree_own_records on public.skyshree_records;
create policy skyshree_own_records on public.skyshree_records
  for all to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

commit;

-- Add explicit, database-backed application administrators.

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

drop policy if exists "admin_users_select_self" on public.admin_users;
create policy "admin_users_select_self" on public.admin_users
  for select to authenticated
  using (user_id = (select auth.uid()));

grant select on public.admin_users to authenticated;

insert into public.admin_users (user_id, email)
select id, lower(email)
from auth.users
where lower(email) = 'tyronecrasto7@gmail.com'
on conflict (user_id) do update set email = excluded.email;

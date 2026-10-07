-- Scope every FableChat record to its authenticated author.
-- Existing characters remain read-only starter templates (user_id is null).

alter table public.roles
  add column if not exists user_id uuid references auth.users(id) on delete cascade default auth.uid();

alter table public.sessions
  add column if not exists user_id uuid references auth.users(id) on delete cascade default auth.uid();
alter table public.messages
  add column if not exists user_id uuid references auth.users(id) on delete cascade default auth.uid();
alter table public.group_chats
  add column if not exists user_id uuid references auth.users(id) on delete cascade default auth.uid();
alter table public.group_chat_sessions
  add column if not exists user_id uuid references auth.users(id) on delete cascade default auth.uid();
alter table public.group_chat_messages
  add column if not exists user_id uuid references auth.users(id) on delete cascade default auth.uid();

alter table public.sessions alter column user_id set not null;
alter table public.messages alter column user_id set not null;
alter table public.group_chats alter column user_id set not null;
alter table public.group_chat_sessions alter column user_id set not null;
alter table public.group_chat_messages alter column user_id set not null;

alter table public.roles drop constraint if exists roles_name_key;
create unique index if not exists roles_owner_name_key
  on public.roles (user_id, lower(name)) where user_id is not null;
create unique index if not exists roles_template_name_key
  on public.roles (lower(name)) where user_id is null;

create index if not exists roles_user_id_idx on public.roles(user_id);
create index if not exists sessions_user_id_idx on public.sessions(user_id);
create index if not exists messages_user_id_idx on public.messages(user_id);
create index if not exists group_chats_user_id_idx on public.group_chats(user_id);
create index if not exists group_chat_sessions_user_id_idx on public.group_chat_sessions(user_id);
create index if not exists group_chat_messages_user_id_idx on public.group_chat_messages(user_id);

drop policy if exists "roles_select_templates_or_own" on public.roles;
drop policy if exists "roles_insert_own" on public.roles;
drop policy if exists "roles_update_own" on public.roles;
drop policy if exists "roles_delete_own" on public.roles;
create policy "roles_select_templates_or_own" on public.roles
  for select to authenticated using (user_id is null or user_id = auth.uid());
create policy "roles_insert_own" on public.roles
  for insert to authenticated with check (user_id = auth.uid());
create policy "roles_update_own" on public.roles
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "roles_delete_own" on public.roles
  for delete to authenticated using (user_id = auth.uid());

drop policy if exists "sessions_own" on public.sessions;
create policy "sessions_own" on public.sessions
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "messages_own" on public.messages;
create policy "messages_own" on public.messages
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "group_chats_own" on public.group_chats;
create policy "group_chats_own" on public.group_chats
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "group_chat_sessions_own" on public.group_chat_sessions;
create policy "group_chat_sessions_own" on public.group_chat_sessions
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "group_chat_messages_own" on public.group_chat_messages;
create policy "group_chat_messages_own" on public.group_chat_messages
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, insert, update, delete on public.roles to authenticated;
grant select, insert, update, delete on public.sessions to authenticated;
grant select, insert, update, delete on public.messages to authenticated;
grant select, insert, update, delete on public.group_chats to authenticated;
grant select, insert, update, delete on public.group_chat_sessions to authenticated;
grant select, insert, update, delete on public.group_chat_messages to authenticated;
grant usage, select on all sequences in schema public to authenticated;

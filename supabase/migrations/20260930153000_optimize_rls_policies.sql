-- Evaluate auth.uid() once per statement instead of once per row.

drop policy if exists "roles_select_templates_or_own" on public.roles;
drop policy if exists "roles_insert_own" on public.roles;
drop policy if exists "roles_update_own" on public.roles;
drop policy if exists "roles_delete_own" on public.roles;

create policy "roles_select_templates_or_own" on public.roles
  for select to authenticated
  using (user_id is null or user_id = (select auth.uid()));

create policy "roles_insert_own" on public.roles
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "roles_update_own" on public.roles
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "roles_delete_own" on public.roles
  for delete to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "sessions_own" on public.sessions;
create policy "sessions_own" on public.sessions
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "messages_own" on public.messages;
create policy "messages_own" on public.messages
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "group_chats_own" on public.group_chats;
create policy "group_chats_own" on public.group_chats
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "group_chat_sessions_own" on public.group_chat_sessions;
create policy "group_chat_sessions_own" on public.group_chat_sessions
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "group_chat_messages_own" on public.group_chat_messages;
create policy "group_chat_messages_own" on public.group_chat_messages
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

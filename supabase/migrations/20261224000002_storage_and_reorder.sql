-- Visitors get nothing at all on private tables, whatever the platform defaults are.
revoke all on public.admin_users, public.rate_limits, public.contact_messages from anon;
revoke all on public.admin_users, public.rate_limits from authenticated;
revoke insert, update, delete, truncate on public.site_settings, public.ventures,
  public.project_categories, public.projects, public.project_media, public.games,
  public.tracks, public.room_frames from anon;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('images', 'images', true, 10485760, array['image/webp','image/avif','image/png','image/jpeg']),
  ('audio', 'audio', true, 20971520, array['audio/mpeg','audio/mp4','audio/x-m4a']);

create policy room_admin_read on storage.objects for select to authenticated
  using (bucket_id in ('images','audio') and (select public.is_admin()));
create policy room_admin_insert on storage.objects for insert to authenticated
  with check (bucket_id in ('images','audio') and (select public.is_admin()));
create policy room_admin_update on storage.objects for update to authenticated
  using (bucket_id in ('images','audio') and (select public.is_admin()))
  with check (bucket_id in ('images','audio') and (select public.is_admin()));
create policy room_admin_delete on storage.objects for delete to authenticated
  using (bucket_id in ('images','audio') and (select public.is_admin()));

-- Saves a whole order in one transaction. Runs as the caller, so access rules still apply.
create function public.reorder(p_table text, p_ids text[]) returns void
language plpgsql security invoker set search_path = ''
as $$
declare key_col text;
begin
  if p_table not in ('ventures','projects','project_media','games','tracks') then
    raise exception 'unknown table';
  end if;
  key_col := case when p_table = 'games' then 'slug' else 'id' end;
  execute format(
    'update public.%I t set sort_order = o.n from unnest($1) with ordinality as o(id, n) where t.%I::text = o.id',
    p_table, key_col) using p_ids;
end $$;
revoke execute on function public.reorder(text, text[]) from public, anon;
grant execute on function public.reorder(text, text[]) to authenticated;

create index on public.projects (status);

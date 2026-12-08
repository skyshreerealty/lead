begin;

alter table public.skyshree_records
  drop constraint if exists skyshree_records_kind_check;
alter table public.skyshree_records
  add constraint skyshree_records_kind_check
  check (kind in ('leads', 'templates', 'builders'));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('skyshree-project-files', 'skyshree-project-files', false, 20971520,
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists skyshree_project_file_read on storage.objects;
create policy skyshree_project_file_read on storage.objects
  for select to authenticated
  using (bucket_id = 'skyshree-project-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists skyshree_project_file_upload on storage.objects;
create policy skyshree_project_file_upload on storage.objects
  for insert to authenticated
  with check (bucket_id = 'skyshree-project-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists skyshree_project_file_cleanup on storage.objects;
create policy skyshree_project_file_cleanup on storage.objects
  for delete to authenticated
  using (bucket_id = 'skyshree-project-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text);

commit;

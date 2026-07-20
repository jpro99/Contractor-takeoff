-- Private bucket for uploaded plan PDFs (per-page sheets reference the same file key on plan_sets).
-- Keys look like: {organizationId}/{projectId}/{timestamp}-{filename}.pdf

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'plan-pdfs',
  'plan-pdfs',
  false,
  104857600,
  array['application/pdf']::text[]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Authenticated users (Supabase Auth JWT) can read/write/delete in this bucket.
-- Tighten to org-scoped path checks in a later migration when org is in JWT claims or a profile table.

drop policy if exists "plan_pdfs_select_authenticated" on storage.objects;
drop policy if exists "plan_pdfs_insert_authenticated" on storage.objects;
drop policy if exists "plan_pdfs_update_authenticated" on storage.objects;
drop policy if exists "plan_pdfs_delete_authenticated" on storage.objects;

create policy "plan_pdfs_select_authenticated"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'plan-pdfs');

create policy "plan_pdfs_insert_authenticated"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'plan-pdfs');

create policy "plan_pdfs_update_authenticated"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'plan-pdfs')
  with check (bucket_id = 'plan-pdfs');

create policy "plan_pdfs_delete_authenticated"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'plan-pdfs');

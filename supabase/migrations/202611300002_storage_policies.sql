drop policy if exists "Campaign assets: public read" on storage.objects;
create policy "Campaign assets: public read"
on storage.objects for select
to anon, authenticated
using (bucket_id = 'campaign-assets');

drop policy if exists "Campaign assets: admins upload" on storage.objects;
create policy "Campaign assets: admins upload"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'campaign-assets'
  and public.is_admin()
);

drop policy if exists "Campaign assets: admins update" on storage.objects;
create policy "Campaign assets: admins update"
on storage.objects for update
to authenticated
using (
  bucket_id = 'campaign-assets'
  and public.is_admin()
)
with check (
  bucket_id = 'campaign-assets'
  and public.is_admin()
);

drop policy if exists "Campaign assets: admins delete" on storage.objects;
create policy "Campaign assets: admins delete"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'campaign-assets'
  and public.is_admin()
);

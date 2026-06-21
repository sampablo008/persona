-- Phase 7: Supabase Storage bucket for WhatsApp media

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'wa-media',
  'wa-media',
  true,
  52428800,
  array[
    'image/jpeg', 'image/png', 'image/webp', 'image/gif',
    'audio/ogg', 'audio/mpeg', 'audio/mp4', 'audio/webm',
    'video/mp4', 'application/pdf'
  ]
)
on conflict (id) do nothing;

-- Service role uploads from worker; authenticated users read via public bucket URLs.
create policy "Authenticated users can read wa-media"
  on storage.objects
  for select
  to authenticated
  using (bucket_id = 'wa-media');

create policy "Service role can manage wa-media"
  on storage.objects
  for all
  to service_role
  using (bucket_id = 'wa-media')
  with check (bucket_id = 'wa-media');

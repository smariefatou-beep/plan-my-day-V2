-- Dressing (onglet Tenues) — espace privé pour les photos de vêtements
-- À coller dans Supabase : Project > SQL Editor > New query > Run (une seule fois).
-- Ne touche pas à kv_store ni aux tables rev_*. Peut être relancé sans risque.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('dressing', 'dressing', false, 2097152, array['image/jpeg'])
on conflict (id) do nothing;

-- Chaque photo est rangée dans un dossier au nom de sa propriétaire : elle seule y a accès.
drop policy if exists "dressing: own photos" on storage.objects;
create policy "dressing: own photos" on storage.objects
  for all to authenticated
  using (bucket_id = 'dressing' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'dressing' and (storage.foldername(name))[1] = auth.uid()::text);

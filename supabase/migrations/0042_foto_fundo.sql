-- Foto de fundo do aluno (Minha área). Arquivo privado: só o próprio aluno (e o treinador) veem.
alter table public.perfis add column if not exists foto_fundo text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 8388608, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "fotos: aluno envia a própria" on storage.objects;
create policy "fotos: aluno envia a própria" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "fotos: ver a própria ou treinador" on storage.objects;
create policy "fotos: ver a própria ou treinador" on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and ((storage.foldername(name))[1] = auth.uid()::text or public.eh_treinador()));
drop policy if exists "fotos: apagar a própria" on storage.objects;
create policy "fotos: apagar a própria" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);

-- Anexos (PDF, foto ou arquivo) nos comentários dos vídeos do fórum. Só o treinador anexa; alunos ativos baixam.
alter table public.comentarios add column if not exists anexo text;
alter table public.comentarios add column if not exists anexo_nome text;
alter table public.comentarios add column if not exists anexo_tipo text;

drop function if exists public.comentarios_do_conteudo(uuid);
create function public.comentarios_do_conteudo(p_conteudo uuid)
returns table (id uuid, pai_id uuid, texto text, criado_em timestamptz, autor_nome text, autor_treinador boolean, meu boolean,
               anexo text, anexo_nome text, anexo_tipo text)
language sql stable security definer set search_path = '' as $$
  select c.id, c.pai_id, c.texto, c.criado_em,
         coalesce(p.nome, 'Aluno'), p.papel = 'treinador', c.autor_id = auth.uid(),
         c.anexo, c.anexo_nome, c.anexo_tipo
  from public.comentarios c join public.perfis p on p.id = c.autor_id
  where c.conteudo_id = p_conteudo and public.ativo_ou_treinador()
  order by c.criado_em;
$$;
grant execute on function public.comentarios_do_conteudo(uuid) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit)
values ('anexos-forum', 'anexos-forum', false, 26214400)
on conflict (id) do update set file_size_limit = excluded.file_size_limit;

drop policy if exists "anexos forum: treinador envia" on storage.objects;
create policy "anexos forum: treinador envia" on storage.objects for insert to authenticated
  with check (bucket_id = 'anexos-forum' and public.eh_treinador());
drop policy if exists "anexos forum: ativos baixam" on storage.objects;
create policy "anexos forum: ativos baixam" on storage.objects for select to authenticated
  using (bucket_id = 'anexos-forum' and public.ativo_ou_treinador());
drop policy if exists "anexos forum: treinador apaga" on storage.objects;
create policy "anexos forum: treinador apaga" on storage.objects for delete to authenticated
  using (bucket_id = 'anexos-forum' and public.eh_treinador());

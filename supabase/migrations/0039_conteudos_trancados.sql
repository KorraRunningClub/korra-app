-- Conteúdos do fórum podem ser publicados "trancados": o aluno vê o card com cadeado, mas não o vídeo.
alter table public.conteudos add column if not exists liberado boolean not null default true;

drop policy if exists "conteudos: ativos leem" on public.conteudos;
create policy "conteudos: ativos leem" on public.conteudos for select
  using (public.ativo_ou_treinador() and (liberado or public.eh_treinador()));

-- Lista dos trancados para o aluno, sem o link do vídeo
create or replace function public.conteudos_trancados(p_aba text)
returns table (id uuid, aba text, categoria text, titulo text, parceiro_nome text, criado_em timestamptz)
language sql stable security definer set search_path = '' as $$
  select c.id, c.aba, c.categoria, c.titulo, c.parceiro_nome, c.criado_em
  from public.conteudos c
  where not c.liberado and c.aba = p_aba and public.ativo_ou_treinador();
$$;
revoke all on function public.conteudos_trancados(text) from public;
grant execute on function public.conteudos_trancados(text) to authenticated;

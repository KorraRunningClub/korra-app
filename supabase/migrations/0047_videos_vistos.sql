-- Controle de quem assistiu cada vídeo do fórum (blocos de 10 s realmente tocados) + conquistas de vídeos.
create table if not exists public.videos_vistos (
  user_id uuid not null references public.perfis(id) on delete cascade,
  conteudo_id uuid not null references public.conteudos(id) on delete cascade,
  blocos integer[] not null default '{}',   -- pedaços de 10 s que já tocaram
  duracao_s integer not null default 0,
  concluido boolean not null default false,
  concluido_em timestamptz,
  atualizado_em timestamptz not null default now(),
  primary key (user_id, conteudo_id)
);
alter table public.videos_vistos enable row level security;
drop policy if exists "videos vistos: ver os próprios ou treinador" on public.videos_vistos;
create policy "videos vistos: ver os próprios ou treinador" on public.videos_vistos for select using (user_id = auth.uid() or public.eh_treinador());
grant select on public.videos_vistos to authenticated;
-- gravação só pelo servidor (rota /aluno/forum/visto)

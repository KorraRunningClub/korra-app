-- Treino marcado como "Intervalado" entra nos rankings mesmo com pausas (as pausas fazem parte do treino).
create or replace function public.ranking(p_tipo text, p_inicio timestamp, p_fim timestamp)
returns table (user_id uuid, nome text, valor numeric, distancia_m numeric, tempo_mov_s integer)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from public.perfis
    where id = auth.uid() and (status = 'ativo' or papel = 'treinador')
  ) then
    return;
  end if;

  if p_tipo = 'km' then
    return query
      select a.user_id, p.nome, round(sum(a.distancia_m) / 1000, 2), sum(a.distancia_m), sum(a.tempo_mov_s)::integer
      from public.atividades a join public.perfis p on p.id = a.user_id
      where p.status = 'ativo' and p.aparecer_ranking
        and a.inicio_local >= p_inicio and a.inicio_local < p_fim
      group by a.user_id, p.nome
      order by 3 desc limit 50;
  elsif p_tipo = 'longa' then
    return query
      select distinct on (a.user_id) a.user_id, p.nome, round(a.distancia_m / 1000, 2), a.distancia_m, a.tempo_mov_s
      from public.atividades a join public.perfis p on p.id = a.user_id
      where p.status = 'ativo' and p.aparecer_ranking
        and a.inicio_local >= p_inicio and a.inicio_local < p_fim
        and (a.tempo_total_s - a.tempo_mov_s <= 120
             or exists (select 1 from public.treino_marcacoes m where m.atividade_id = a.id and m.tipo = 'intervalado'))
      order by a.user_id, a.distancia_m desc;
  elsif p_tipo = 'rapida' then
    return query
      select distinct on (a.user_id) a.user_id, p.nome, round(a.tempo_mov_s / (a.distancia_m / 1000), 1), a.distancia_m, a.tempo_mov_s
      from public.atividades a join public.perfis p on p.id = a.user_id
      where p.status = 'ativo' and p.aparecer_ranking
        and a.inicio_local >= p_inicio and a.inicio_local < p_fim
        and a.distancia_m >= 5000
        and (a.tempo_total_s - a.tempo_mov_s <= 120
             or exists (select 1 from public.treino_marcacoes m where m.atividade_id = a.id and m.tipo = 'intervalado'))
      order by a.user_id, a.tempo_mov_s / a.distancia_m asc;
  end if;
end;
$$;
grant execute on function public.ranking(text, timestamp, timestamp) to authenticated;

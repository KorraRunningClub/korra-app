-- Biblioteca de treinos separada por distância de prova (3000 m, 5000 m, 10000 m, 21 km, 42 km).
-- Os treinos que já existiam ficam no 10000 m e ganham uma cópia em cada uma das outras distâncias.
alter table public.treinos_modelo add column if not exists apagado_em timestamptz;
alter table public.treinos_modelo add column if not exists distancia text;

insert into public.treinos_modelo (fase, nivel, nome, tipo, subtipo, estrutura, obs, ordem, apagado_em,
  zona, reps_min, reps_max, duracao, unidade, recuperacao, aquecimento, desaquecimento, distancia)
select t.fase, t.nivel, t.nome, t.tipo, t.subtipo, t.estrutura, t.obs, t.ordem, t.apagado_em,
  t.zona, t.reps_min, t.reps_max, t.duracao, t.unidade, t.recuperacao, t.aquecimento, t.desaquecimento, d.dist
from public.treinos_modelo t
cross join (values ('3k'), ('5k'), ('21k'), ('42k')) as d(dist)
where t.distancia is null;

update public.treinos_modelo set distancia = '10k' where distancia is null;
alter table public.treinos_modelo alter column distancia set default '10k';
alter table public.treinos_modelo alter column distancia set not null;
alter table public.treinos_modelo drop constraint if exists treinos_modelo_distancia_check;
alter table public.treinos_modelo add constraint treinos_modelo_distancia_check check (distancia in ('3k', '5k', '10k', '21k', '42k'));

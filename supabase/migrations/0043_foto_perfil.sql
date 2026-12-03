-- Foto de perfil do aluno (aparece no topo do site, ao lado do nome). Usa o mesmo bucket privado "fotos".
alter table public.perfis add column if not exists foto_perfil text;

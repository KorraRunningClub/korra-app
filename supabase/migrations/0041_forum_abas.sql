-- Fórum: abas Principal (comece, técnica) e Complementares (fisioterapia, nutrição, força).
-- Força passa para Complementares.
alter table public.conteudos drop constraint if exists conteudos_categoria_check;
alter table public.conteudos add constraint conteudos_categoria_check
  check (categoria in ('comece', 'tecnica', 'forca', 'fisioterapia', 'nutricao', 'massoterapia', 'provas'));
update public.conteudos set aba = 'dicas' where categoria = 'forca';

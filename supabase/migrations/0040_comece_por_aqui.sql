-- Nova categoria do fórum (aba Conteúdos): "Comece por aqui"
alter table public.conteudos drop constraint if exists conteudos_categoria_check;
alter table public.conteudos add constraint conteudos_categoria_check
  check (categoria in ('comece', 'tecnica', 'forca', 'fisioterapia', 'nutricao', 'massoterapia', 'provas'));

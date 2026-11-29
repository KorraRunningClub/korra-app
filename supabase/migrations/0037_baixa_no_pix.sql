-- Estoque sai quando o Pix é confirmado (não mais na entrega).
alter table public.pedidos add column if not exists estoque_baixado boolean not null default false;

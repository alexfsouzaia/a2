-- v3: aplicações com vencimento e % do CDI próprios dentro da caixinha
alter table public.a2_inv_mov
  add column titulo text,
  add column taxa numeric check (taxa is null or taxa > 0),
  add column vencimento date,
  add column lote_id uuid references public.a2_inv_mov(id) on delete cascade;
create index a2_invmov_lote on public.a2_inv_mov (lote_id) where lote_id is not null;

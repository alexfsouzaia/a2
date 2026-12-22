-- v3.4: receita que, ao ser recebida, vai direto para uma caixinha
alter table public.a2_lancamentos
  add column investimento_id uuid references public.a2_investimentos(id) on delete set null;
create index a2_lanc_invest on public.a2_lancamentos (investimento_id) where investimento_id is not null;

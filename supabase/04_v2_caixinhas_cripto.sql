-- v2: contas fixas com repetição e previsão, caixinhas, criptomoedas
alter table public.a2_recorrentes
  add column estimar boolean not null default false,
  add column cada_meses int not null default 1 check (cada_meses in (1,2,3,4,6,12));
alter table public.a2_investimentos
  add column limite numeric check (limite is null or limite > 0),
  add column taxa_base numeric not null default 100 check (taxa_base >= 0),
  add column turbo_ate date,
  add column meta numeric check (meta is null or meta > 0),
  add column cor text check (cor is null or cor ~ '^#[0-9a-fA-F]{6}$'),
  add column moeda text;
alter table public.a2_investimentos drop constraint a2_investimentos_calculo_check;
alter table public.a2_investimentos add constraint a2_investimentos_calculo_check
  check (calculo in ('manual','pre','cdi','cdi_mais','selic','ipca','poupanca','caixinha','cripto'));
alter table public.a2_inv_mov add column qtd numeric check (qtd is null or qtd >= 0);
create table public.a2_cotacoes (
  moeda text primary key, brl numeric not null check (brl > 0), var24 numeric, fonte text, em timestamptz not null default now()
);
alter table public.a2_cotacoes enable row level security;
revoke all on public.a2_cotacoes from anon, authenticated;
grant select on public.a2_cotacoes to authenticated;
grant select, insert, update on public.a2_cotacoes to service_role;
create policy ver on public.a2_cotacoes for select to authenticated using ((select public.a2_ok()));
-- a função a2-cotacoes (Edge Function) grava aqui o preço público das criptomoedas (CoinGecko; reserva: Mercado Bitcoin)

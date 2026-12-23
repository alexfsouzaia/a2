-- v3.7: projetos com subcategorias (casamento, apartamento, viagem...) e cores de cada cartão e conta
-- Só acrescenta: a versão que está na Produção continua funcionando sem mudança.
create table public.a2_projetos (
  id uuid primary key default gen_random_uuid(),
  nome text not null, data date, orcamento numeric check (orcamento is null or orcamento > 0),
  categoria_id uuid references public.a2_categorias(id) on delete set null, -- gastos dessa categoria entram no projeto mesmo sem subcategoria
  cor text not null default '#2f7bff' check (cor ~ '^#[0-9a-fA-F]{6}$'), obs text, ativo boolean not null default true
);
create table public.a2_proj_itens (
  id uuid primary key default gen_random_uuid(),
  projeto_id uuid not null references public.a2_projetos(id) on delete cascade,
  nome text not null, grupo text, orcamento numeric check (orcamento is null or orcamento > 0), ordem int not null default 0,
  pago_antes numeric check (pago_antes is null or pago_antes >= 0), pago_antes_em date, -- pago antes de o app existir: conta no projeto, não mexe no saldo
  obs text
);
create index a2_projitens_proj on public.a2_proj_itens (projeto_id);
create index a2_projetos_cat on public.a2_projetos (categoria_id) where categoria_id is not null;
alter table public.a2_lancamentos add column proj_item_id uuid references public.a2_proj_itens(id) on delete set null;
create index a2_lanc_projitem on public.a2_lancamentos (proj_item_id) where proj_item_id is not null;

alter table public.a2_cartoes add column visual text;
alter table public.a2_contas add column visual text;

do $$ declare t text; begin
  foreach t in array array['projetos','proj_itens'] loop
    execute format('alter table public.a2_%s enable row level security', t);
    execute format('create policy casal on public.a2_%s for all to authenticated using ((select public.a2_ok())) with check ((select public.a2_ok()))', t);
    execute format('create trigger hist after insert or update or delete on public.a2_%s for each row execute function public.a2_registra()', t);
    execute format('revoke all on public.a2_%s from anon', t);
    execute format('grant select, insert, update, delete on public.a2_%s to authenticated', t);
    execute format('alter publication supabase_realtime add table public.a2_%s', t);
  end loop;
end $$;

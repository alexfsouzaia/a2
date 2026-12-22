-- A² — finanças do casal. Created by A.F. de Souza.
-- Fica no mesmo projeto Supabase do Oralis, com tabelas próprias (prefixo a2_) e acesso próprio.

create table public.a2_membros (
  id uuid primary key references auth.users(id) on delete cascade,
  email text, nome text not null,
  dono boolean not null default false,
  liberado boolean not null default false,
  cor text not null default '#17c8ff',
  criado_em timestamptz not null default now()
);
create table public.a2_config (chave text primary key, valor jsonb not null);
insert into public.a2_config values ('max_pessoas','2');

create table public.a2_contas (
  id uuid primary key default gen_random_uuid(),
  nome text not null, banco text,
  tipo text not null default 'corrente' check (tipo in ('corrente','poupanca','pagamento','salario','dinheiro','outra')),
  quem uuid, saldo_inicial numeric not null default 0, saldo_data date not null default current_date,
  obs text, ativo boolean not null default true
);
create table public.a2_cartoes (
  id uuid primary key default gen_random_uuid(),
  nome text not null, banco text, bandeira text, final text check (final is null or final ~ '^[0-9]{4}$'),
  limite numeric check (limite is null or limite >= 0),
  fecha int not null check (fecha between 1 and 31), vence int not null check (vence between 1 and 31),
  conta_id uuid references public.a2_contas(id), quem uuid, ativo boolean not null default true
);
create table public.a2_categorias (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('receita','despesa')), nome text not null,
  cor text not null default '#2f7bff', meta numeric check (meta is null or meta > 0),
  ativo boolean not null default true
);
create table public.a2_recorrentes (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('receita','despesa')), descricao text not null,
  valor numeric not null check (valor > 0), dia int not null check (dia between 1 and 31),
  categoria_id uuid references public.a2_categorias(id), conta_id uuid references public.a2_contas(id),
  cartao_id uuid references public.a2_cartoes(id), quem uuid, forma text, obs text,
  inicio text not null check (inicio ~ '^\d{4}-\d{2}$'), fim text check (fim is null or fim ~ '^\d{4}-\d{2}$'),
  pulados text[] not null default '{}'
);
create table public.a2_objetivos (
  id uuid primary key default gen_random_uuid(),
  nome text not null, alvo numeric not null check (alvo > 0), prazo date,
  inicial numeric not null default 0 check (inicial >= 0), quem uuid, obs text, ativo boolean not null default true
);
create table public.a2_obj_mov (
  id uuid primary key default gen_random_uuid(),
  objetivo_id uuid not null references public.a2_objetivos(id) on delete cascade,
  data date not null, valor numeric not null check (valor <> 0), quem uuid, obs text
);
create table public.a2_financiamentos (
  id uuid primary key default gen_random_uuid(),
  nome text not null, credor text, sistema text not null check (sistema in ('sac','price','fixa')),
  valor numeric not null check (valor > 0), taxa numeric not null default 0 check (taxa >= 0),
  taxa_tipo text not null default 'ano_efetiva' check (taxa_tipo in ('mes','ano_efetiva','ano_nominal')),
  parcelas int not null check (parcelas between 1 and 600), numero_inicial int not null default 1 check (numero_inicial >= 1),
  primeira date not null, parcela_valor numeric check (parcela_valor is null or parcela_valor > 0),
  extras numeric not null default 0 check (extras >= 0), correcoes jsonb not null default '[]',
  conta_id uuid references public.a2_contas(id), categoria_id uuid references public.a2_categorias(id),
  quem uuid, obs text, ativo boolean not null default true
);
create table public.a2_lancamentos (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('receita','despesa','transferencia','ajuste')),
  descricao text not null, valor numeric not null, data date not null,
  pago boolean not null default false, pago_em date,
  conta_id uuid references public.a2_contas(id), conta_destino uuid references public.a2_contas(id),
  cartao_id uuid references public.a2_cartoes(id), fatura text check (fatura is null or fatura ~ '^\d{4}-\d{2}$'),
  categoria_id uuid references public.a2_categorias(id), quem uuid, forma text,
  grupo uuid, parcela int, parcelas int,
  recorrente_id uuid references public.a2_recorrentes(id) on delete set null, mes_ref text,
  financiamento_id uuid references public.a2_financiamentos(id) on delete set null,
  amort text check (amort is null or amort in ('prazo','parcela')),
  obs text,
  check (valor > 0 or tipo = 'ajuste'),
  check (not pago or pago_em is not null),
  check (cartao_id is null or fatura is not null),
  check (tipo <> 'transferencia' or (conta_id is not null and conta_destino is not null and conta_id <> conta_destino))
);
create table public.a2_faturas_pag (
  id uuid primary key default gen_random_uuid(),
  cartao_id uuid not null references public.a2_cartoes(id), fatura text not null check (fatura ~ '^\d{4}-\d{2}$'),
  data date not null, valor numeric not null check (valor > 0),
  conta_id uuid references public.a2_contas(id), quem uuid, obs text
);
create table public.a2_investimentos (
  id uuid primary key default gen_random_uuid(),
  nome text not null, tipo text not null, instituicao text, quem uuid,
  calculo text not null default 'manual' check (calculo in ('manual','pre','cdi','cdi_mais','selic','ipca','poupanca')),
  taxa numeric not null default 0, ir text not null default 'regressiva' check (ir in ('isento','cinco','quinze','vinte','regressiva')),
  vencimento date, liquidez text, objetivo_id uuid references public.a2_objetivos(id) on delete set null,
  obs text, ativo boolean not null default true
);
create table public.a2_inv_mov (
  id uuid primary key default gen_random_uuid(),
  investimento_id uuid not null references public.a2_investimentos(id) on delete cascade,
  tipo text not null check (tipo in ('aporte','resgate','saldo','rendimento')),
  data date not null, valor numeric not null check (valor >= 0), liquido numeric check (liquido is null or liquido >= 0),
  conta_id uuid references public.a2_contas(id), obs text
);
create table public.a2_indices (
  serie int not null, data date not null, valor numeric not null, primary key (serie, data)
);
create table public.a2_historico (
  id bigint generated always as identity primary key,
  tabela text not null, registro uuid, acao text not null, antes jsonb, depois jsonb,
  usuario uuid default auth.uid(), usuario_nome text, em timestamptz not null default now()
);
create index a2_hist_em on public.a2_historico (em desc);
create index a2_lanc_data on public.a2_lancamentos (data);
create index a2_lanc_cartao on public.a2_lancamentos (cartao_id, fatura);
create index a2_invmov_inv on public.a2_inv_mov (investimento_id);
create index a2_objmov_obj on public.a2_obj_mov (objetivo_id);

-- ---------- acesso ----------
create function public.a2_ok() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.a2_membros where id = auth.uid() and (dono or liberado)) $$;
create function public.a2_dono() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.a2_membros where id = auth.uid() and dono) $$;

-- pedido de acesso: cria o cadastro da pessoa no A², aguardando liberação do dono
create function public.a2_entrar() returns public.a2_membros language plpgsql security definer set search_path = public, auth as $$
declare m public.a2_membros;
begin
  if auth.uid() is null then raise exception 'Entre com o seu login'; end if;
  insert into public.a2_membros (id, email, nome)
    select u.id, u.email, coalesce(nullif(trim(u.raw_user_meta_data->>'nome'),''), split_part(u.email,'@',1))
    from auth.users u where u.id = auth.uid()
  on conflict (id) do nothing;
  select * into m from public.a2_membros where id = auth.uid();
  return m;
end $$;
create function public.a2_liberar(p_id uuid, p_ok boolean) returns void language plpgsql security definer set search_path = public as $$
declare maximo int; total int;
begin
  if not public.a2_dono() then raise exception 'Só o dono do A² pode liberar pessoas'; end if;
  if exists (select 1 from public.a2_membros where id = p_id and dono) then raise exception 'O acesso do dono não pode ser alterado'; end if;
  perform pg_advisory_xact_lock(hashtext('a2_liberar'));
  if p_ok then
    select (valor)::text::int into maximo from public.a2_config where chave = 'max_pessoas';
    select count(*) into total from public.a2_membros where (dono or liberado) and id <> p_id;
    if total + 1 > coalesce(maximo,2) then raise exception 'O A² é só para vocês dois: já há % pessoas com acesso', total; end if;
  end if;
  update public.a2_membros set liberado = p_ok where id = p_id;
end $$;
-- recusa um pedido (não apaga o login, que pode ser usado no Oralis)
create function public.a2_recusar(p_id uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.a2_dono() then raise exception 'Só o dono do A² pode recusar pedidos'; end if;
  delete from public.a2_membros where id = p_id and not dono and not liberado;
end $$;
create function public.a2_meu_perfil(p_nome text, p_cor text) returns void language plpgsql security definer set search_path = public as $$
begin
  if coalesce(trim(p_nome),'') = '' then raise exception 'Informe o nome'; end if;
  if p_cor !~ '^#[0-9a-fA-F]{6}$' then raise exception 'Cor inválida'; end if;
  update public.a2_membros set nome = trim(p_nome), cor = p_cor where id = auth.uid();
end $$;
create function public.a2_indices_desde(p_de date) returns json language sql stable set search_path = public as $$
  select coalesce(json_object_agg(serie, itens), '{}'::json) from (
    select serie, json_agg(json_build_array(data, valor) order by data) itens
    from public.a2_indices where data >= p_de group by serie) x
$$;

create function public.a2_registra() returns trigger language plpgsql security definer set search_path = public as $$
declare nm text;
begin
  select nome into nm from public.a2_membros where id = auth.uid();
  if tg_op = 'UPDATE' and to_jsonb(new) = to_jsonb(old) then return new; end if;
  insert into public.a2_historico (tabela, registro, acao, antes, depois, usuario_nome) values (
    substr(tg_table_name, 4), case when tg_op = 'DELETE' then old.id else new.id end,
    case tg_op when 'INSERT' then 'inclusão' when 'UPDATE' then 'alteração' else 'exclusão' end,
    case when tg_op <> 'INSERT' then to_jsonb(old) end, case when tg_op <> 'DELETE' then to_jsonb(new) end, nm);
  return null;
end $$;

do $$ declare t text; begin
  foreach t in array array['contas','cartoes','categorias','recorrentes','objetivos','obj_mov','financiamentos','lancamentos','faturas_pag','investimentos','inv_mov'] loop
    execute format('alter table public.a2_%s enable row level security', t);
    execute format('create policy casal on public.a2_%s for all to authenticated using ((select public.a2_ok())) with check ((select public.a2_ok()))', t);
    execute format('create trigger hist after insert or update or delete on public.a2_%s for each row execute function public.a2_registra()', t);
    execute format('revoke all on public.a2_%s from anon', t);
    execute format('grant select, insert, update, delete on public.a2_%s to authenticated', t);
    execute format('alter publication supabase_realtime add table public.a2_%s', t);
  end loop;
  foreach t in array array['membros','config','indices','historico'] loop
    execute format('alter table public.a2_%s enable row level security', t);
    execute format('revoke all on public.a2_%s from anon, authenticated', t);
    execute format('grant select on public.a2_%s to authenticated', t);
  end loop;
end $$;
create trigger hist after insert or update or delete on public.a2_membros for each row execute function public.a2_registra();
alter publication supabase_realtime add table public.a2_membros;
create policy ver on public.a2_membros for select to authenticated using (id = (select auth.uid()) or (select public.a2_ok()));
create policy ver on public.a2_config for select to authenticated using ((select public.a2_ok()));
create policy ver on public.a2_indices for select to authenticated using ((select public.a2_ok()));
create policy ver on public.a2_historico for select to authenticated using ((select public.a2_ok()));

revoke execute on function public.a2_registra() from public, anon, authenticated;
revoke execute on function public.a2_ok(), public.a2_dono(), public.a2_entrar(), public.a2_liberar(uuid,boolean), public.a2_recusar(uuid), public.a2_meu_perfil(text,text), public.a2_indices_desde(date) from public, anon;
grant execute on function public.a2_ok(), public.a2_dono(), public.a2_entrar(), public.a2_liberar(uuid,boolean), public.a2_recusar(uuid), public.a2_meu_perfil(text,text), public.a2_indices_desde(date) to authenticated;
grant select, insert, update on public.a2_indices to service_role;

-- o dono do Oralis é o dono do A²
insert into public.a2_membros (id, email, nome, dono, liberado, cor)
  select id, email, nome, true, true, '#2f7bff' from public.perfis where dono;

insert into public.a2_categorias (tipo, nome, cor) values
 ('despesa','Moradia','#2f7bff'),('despesa','Mercado','#17c8ff'),('despesa','Contas da casa','#7d6bff'),
 ('despesa','Alimentação fora','#ff9f43'),('despesa','Transporte','#22b8a0'),('despesa','Saúde','#ff6b81'),
 ('despesa','Educação','#a3cf3b'),('despesa','Lazer','#f15bb5'),('despesa','Vestuário','#c58bff'),
 ('despesa','Assinaturas','#5ad1b3'),('despesa','Pets','#d6a04a'),('despesa','Presentes','#ff8a5c'),
 ('despesa','Casamento','#ff7ac6'),('despesa','Impostos e taxas','#8fa3c7'),('despesa','Financiamentos','#4059d8'),('despesa','Outros','#6b7da3'),
 ('receita','Salário','#1fbf8f'),('receita','Trabalho autônomo','#3fd0a8'),('receita','Rendimentos','#17c8ff'),
 ('receita','Reembolso','#8fa3c7'),('receita','Outros','#6b7da3');

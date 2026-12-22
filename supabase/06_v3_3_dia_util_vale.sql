-- v3.3: conta fixa no enésimo dia útil e conta do tipo cartão alimentação (fora das somas da casa)
alter table public.a2_recorrentes
  add column dia_util int check (dia_util is null or dia_util between 1 and 10);
alter table public.a2_contas drop constraint a2_contas_tipo_check;
alter table public.a2_contas add constraint a2_contas_tipo_check
  check (tipo in ('corrente','poupanca','pagamento','salario','dinheiro','alimentacao','outra'));

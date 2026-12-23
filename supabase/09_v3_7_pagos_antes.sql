-- v3.7: pagamentos feitos antes de o app existir, cada um com a sua data: [{"data":"2026-11-23","valor":545}]
-- pago_antes e pago_antes_em continuam com a soma e a última data
alter table public.a2_proj_itens
  add column pagos_antes jsonb check (pagos_antes is null or jsonb_typeof(pagos_antes) = 'array');

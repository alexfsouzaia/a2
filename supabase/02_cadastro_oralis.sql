-- Quem se cadastra pela tela do A² não entra na lista de pessoas do Oralis.
create or replace function public.novo_perfil() returns trigger
language plpgsql security definer set search_path to 'public' as $function$
declare primeiro boolean;
begin
  if new.raw_user_meta_data->>'app' = 'a2' then return new; end if;
  select not exists (select 1 from public.perfis) into primeiro;
  insert into public.perfis (id, email, nome, dono, nivel)
  values (new.id, new.email,
          coalesce(nullif(new.raw_user_meta_data->>'nome',''), split_part(new.email,'@',1)),
          primeiro, case when primeiro then 'admin' end)
  on conflict (id) do nothing;
  return new;
end $function$;

-- Revoke execution on obsolete request RPC overloads that reference removed columns.
do $$
begin
  if to_regprocedure('public.submit_repair_request(text,text,text,text,text,text,text,text[])') is not null then
    execute 'revoke all on function public.submit_repair_request(text,text,text,text,text,text,text,text[]) from public, anon, authenticated, service_role';
  else
    raise notice 'Optional legacy overload public.submit_repair_request(text,text,text,text,text,text,text,text[]) does not exist; skipping revoke';
  end if;

  if to_regprocedure('public.submit_sell_request(text,text,text,numeric,text,text,text,text,text[])') is not null then
    execute 'revoke all on function public.submit_sell_request(text,text,text,numeric,text,text,text,text,text[]) from public, anon, authenticated, service_role';
  else
    raise notice 'Optional legacy overload public.submit_sell_request(text,text,text,numeric,text,text,text,text,text[]) does not exist; skipping revoke';
  end if;

  if to_regprocedure('public.submit_trade_in_request(text,text,text,text,text,text,text,text,text[])') is not null then
    execute 'revoke all on function public.submit_trade_in_request(text,text,text,text,text,text,text,text,text[]) from public, anon, authenticated, service_role';
  else
    raise notice 'Optional legacy overload public.submit_trade_in_request(text,text,text,text,text,text,text,text,text[]) does not exist; skipping revoke';
  end if;
end $$;

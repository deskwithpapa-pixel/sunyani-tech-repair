-- Revoke execution on obsolete request RPC overloads that reference removed columns.
revoke all on function public.submit_repair_request(text,text,text,text,text,text,text,text[])
  from public, anon, authenticated, service_role;

revoke all on function public.submit_sell_request(text,text,text,numeric,text,text,text,text,text[])
  from public, anon, authenticated, service_role;

revoke all on function public.submit_trade_in_request(text,text,text,text,text,text,text,text,text[])
  from public, anon, authenticated, service_role;

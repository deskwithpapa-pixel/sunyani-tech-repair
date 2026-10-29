-- Create RPCs for service requests
create or replace function public.submit_repair_request(
  _customer_name text, _phone text, _email text default null,
  _device_brand text default null, _device_model text default null,
  _issue text default null, _description text default null,
  _preferred_date date default null, _image_urls text[] default null
) returns table(tracking_code text) language plpgsql security definer set search_path = public as \$\$
declare _uid uuid := auth.uid(); _code text;
begin
  if coalesce(length(trim(_customer_name)),0)=0 or coalesce(length(trim(_phone)),0)=0 then raise exception 'Name and phone are required'; end if;
  _code := 'RP-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8));
  insert into public.repair_requests(user_id, tracking_code, customer_name, phone, email, device_brand, device_model, issue, description, preferred_date, image_urls)
  values (_uid, _code, left(trim(_customer_name),100), left(trim(_phone),20), nullif(trim(_email),''), nullif(trim(_device_brand),''), nullif(trim(_device_model),''), nullif(trim(_issue),''), nullif(trim(_description),''), _preferred_date, _image_urls);
  return query select _code;
end; \$\$;

create or replace function public.submit_trade_in_request(
  _customer_name text, _phone text, _email text default null,
  _device_brand text default null, _device_model text default null,
  _storage text default null, _condition text default null,
  _accessories text default null, _faults text default null,
  _image_urls text[] default null
) returns table(tracking_code text) language plpgsql security definer set search_path = public as \$\$
declare _uid uuid := auth.uid(); _code text;
begin
  if coalesce(length(trim(_customer_name)),0)=0 or coalesce(length(trim(_phone)),0)=0 then raise exception 'Name and phone are required'; end if;
  _code := 'TI-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8));
  insert into public.trade_in_requests(user_id, tracking_code, customer_name, phone, email, device_brand, device_model, storage, condition, accessories, faults, image_urls)
  values (_uid, _code, left(trim(_customer_name),100), left(trim(_phone),20), nullif(trim(_email),''), nullif(trim(_device_brand),''), nullif(trim(_device_model),''), nullif(trim(_storage),''), nullif(trim(_condition),''), nullif(trim(_accessories),''), nullif(trim(_faults),''), _image_urls);
  return query select _code;
end; \$\$;

create or replace function public.submit_sell_request(
  _customer_name text, _phone text, _email text default null,
  _device_brand text default null, _device_model text default null,
  _storage text default null, _condition text default null,
  _asking_price numeric default null, _faults text default null,
  _image_urls text[] default null
) returns table(tracking_code text) language plpgsql security definer set search_path = public as \$\$
declare _uid uuid := auth.uid(); _code text;
begin
  if coalesce(length(trim(_customer_name)),0)=0 or coalesce(length(trim(_phone)),0)=0 then raise exception 'Name and phone are required'; end if;
  _code := 'SL-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8));
  insert into public.sell_requests(user_id, tracking_code, customer_name, phone, email, device_brand, device_model, storage, condition, asking_price, faults, image_urls)
  values (_uid, _code, left(trim(_customer_name),100), left(trim(_phone),20), nullif(trim(_email),''), nullif(trim(_device_brand),''), nullif(trim(_device_model),''), nullif(trim(_storage),''), nullif(trim(_condition),''), _asking_price, nullif(trim(_faults),''), _image_urls);
  return query select _code;
end; \$\$;

revoke all on function public.submit_repair_request(text,text,text,text,text,text,text,date,text[]) from public, anon;
revoke all on function public.submit_trade_in_request(text,text,text,text,text,text,text,text,text[]) from public, anon;
revoke all on function public.submit_sell_request(text,text,text,text,text,text,text,numeric,text,text[]) from public, anon;
grant execute on function public.submit_repair_request(text,text,text,text,text,text,text,date,text[]) to authenticated, anon;
grant execute on function public.submit_trade_in_request(text,text,text,text,text,text,text,text,text[]) to authenticated, anon;
grant execute on function public.submit_sell_request(text,text,text,text,text,text,text,numeric,text,text[]) to authenticated, anon;

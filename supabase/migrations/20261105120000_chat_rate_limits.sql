create schema if not exists private;

create table if not exists private.chat_rate_limits (
  scope text not null check (scope in ('ip', 'global')),
  key_hash text not null check (length(key_hash) between 1 and 128),
  window_seconds integer not null check (window_seconds > 0),
  window_start timestamptz not null,
  hit_count integer not null default 0 check (hit_count >= 0),
  primary key (scope, key_hash, window_seconds, window_start)
);

create index if not exists chat_rate_limits_window_start_idx
  on private.chat_rate_limits (window_start);

alter table private.chat_rate_limits enable row level security;

revoke all on table private.chat_rate_limits from public, anon, authenticated;
grant usage on schema private to service_role;
grant all on table private.chat_rate_limits to service_role;

create or replace function public.consume_chat_quota(_ip_hash text)
returns table (
  allowed boolean,
  reason text,
  retry_after_seconds integer
)
language plpgsql
security definer
set search_path = private, public, pg_temp
as $$
declare
  _ip_minute_limit constant integer := 6;
  _ip_ten_minute_limit constant integer := 30;
  _ip_daily_limit constant integer := 150;
  _global_daily_limit constant integer := 500;
  _global_key constant text := 'global';
  _now timestamptz;
  _minute_start timestamptz;
  _ten_minute_start timestamptz;
  _day_start timestamptz;
  _minute_count integer;
  _ten_minute_count integer;
  _daily_count integer;
  _global_count integer;
begin
  if _ip_hash is null or _ip_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid IP hash' using errcode = '22023';
  end if;

  _now := now();
  _minute_start := to_timestamp(floor(extract(epoch from _now) / 60) * 60);
  _ten_minute_start := to_timestamp(floor(extract(epoch from _now) / 600) * 600);
  _day_start := to_timestamp(floor(extract(epoch from _now) / 86400) * 86400);

  delete from private.chat_rate_limits
  where window_start < _now - interval '2 days';

  perform pg_advisory_xact_lock(hashtextextended('chat-rate-ip:' || _ip_hash, 0));

  select
    coalesce((
      select hit_count
      from private.chat_rate_limits
      where scope = 'ip'
        and key_hash = _ip_hash
        and window_seconds = 60
        and window_start = _minute_start
    ), 0),
    coalesce((
      select hit_count
      from private.chat_rate_limits
      where scope = 'ip'
        and key_hash = _ip_hash
        and window_seconds = 600
        and window_start = _ten_minute_start
    ), 0),
    coalesce((
      select hit_count
      from private.chat_rate_limits
      where scope = 'ip'
        and key_hash = _ip_hash
        and window_seconds = 86400
        and window_start = _day_start
    ), 0)
  into _minute_count, _ten_minute_count, _daily_count;

  if _minute_count >= _ip_minute_limit then
    return query
    select false, 'ip_minute'::text,
      greatest(1, ceil(extract(epoch from (_minute_start + interval '60 seconds' - _now))))::integer;
    return;
  end if;

  if _ten_minute_count >= _ip_ten_minute_limit then
    return query
    select false, 'ip_ten_minute'::text,
      greatest(1, ceil(extract(epoch from (_ten_minute_start + interval '600 seconds' - _now))))::integer;
    return;
  end if;

  if _daily_count >= _ip_daily_limit then
    return query
    select false, 'ip_daily'::text,
      greatest(1, ceil(extract(epoch from (_day_start + interval '1 day' - _now))))::integer;
    return;
  end if;

  perform pg_advisory_xact_lock(hashtextextended('chat-rate-global', 0));

  select coalesce((
    select hit_count
    from private.chat_rate_limits
    where scope = 'global'
      and key_hash = _global_key
      and window_seconds = 86400
      and window_start = _day_start
  ), 0)
  into _global_count;

  if _global_count >= _global_daily_limit then
    return query
    select false, 'global_daily'::text,
      greatest(1, ceil(extract(epoch from (_day_start + interval '1 day' - _now))))::integer;
    return;
  end if;

  insert into private.chat_rate_limits as counter (
    scope,
    key_hash,
    window_seconds,
    window_start,
    hit_count
  )
  values
    ('ip', _ip_hash, 60, _minute_start, 1),
    ('ip', _ip_hash, 600, _ten_minute_start, 1),
    ('ip', _ip_hash, 86400, _day_start, 1),
    ('global', _global_key, 86400, _day_start, 1)
  on conflict (scope, key_hash, window_seconds, window_start)
  do update set hit_count = counter.hit_count + 1;

  return query select true, null::text, 0;
end;
$$;

revoke all on function public.consume_chat_quota(text) from public, anon, authenticated;
grant execute on function public.consume_chat_quota(text) to service_role;

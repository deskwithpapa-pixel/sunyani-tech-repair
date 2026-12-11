-- Account Deletion Rebuild — Foreign Key Corrections
--
-- Changes ON DELETE CASCADE to ON DELETE SET NULL for relationships where the
-- business record must survive account deletion. This prevents Auth user
-- deletion from destroying orders, policy evidence, affiliate history and
-- referral records via cascade.
--
-- Source migration verification (all inline unnamed FKs to auth.users):
--   20260910091336_initial_schema.sql:
--     orders.user_id                    -> CASCADE (NOT NULL)
--     policy_acceptances.user_id        -> CASCADE (NULL allowed)
--     affiliates.user_id                -> CASCADE (NOT NULL + UNIQUE)
--     referrals.referrer_id             -> CASCADE (NOT NULL)
--     reviews.user_id                   -> CASCADE (NOT NULL)
--     user_roles.user_id                -> CASCADE (NOT NULL)  -- KEEP CASCADE
--     addresses.user_id                 -> CASCADE (NOT NULL)  -- KEEP CASCADE
--     wishlist_items.user_id            -> CASCADE (NOT NULL)  -- KEEP CASCADE
--   20261109120000_request_upload_sessions.sql:
--     private.request_upload_sessions.user_id -> CASCADE (NOT NULL)  -- KEEP CASCADE
--   20260910091336 (affiliate_commissions, affiliate_clicks):
--     affiliate_commissions.affiliate_id -> CASCADE (NOT NULL)  -- KEEP CASCADE
--     affiliate_clicks.affiliate_id     -> CASCADE (NOT NULL)  -- KEEP CASCADE
--   Already SET NULL (no change needed):
--     repair_requests.user_id           -> SET NULL (nullable)
--     trade_in_requests.user_id         -> SET NULL (nullable)
--     sell_requests.user_id             -> SET NULL (nullable)
--     referrals.referred_user_id        -> SET NULL (nullable)
--
-- Strategy: For each FK to change, find actual constraint name via pg_constraint,
-- drop it, ensure column is nullable, recreate with ON DELETE SET NULL.

-- ---------------------------------------------------------------------------
-- 1. orders.user_id: CASCADE -> SET NULL
-- ---------------------------------------------------------------------------
do $$
declare
  _real regclass := 'public.orders'::regclass;
  _existing text;
begin
  select c.conname into _existing
  from pg_constraint c
  where c.contype = 'f'
    and c.conrelid = _real
    and c.confrelid = 'auth.users'::regclass
    and array_length(c.conkey, 1) = 1
    and c.conkey[1] = (select a.attnum from pg_attribute a where a.attrelid = _real and a.attname = 'user_id');

  if _existing is null then
    raise exception 'orders.user_id FK to auth.users not found';
  end if;

  -- Drop existing FK
  execute format('alter table public.orders drop constraint %I', _existing);

  -- Make column nullable if it is not already
  execute format('alter table public.orders alter column user_id drop not null');

  -- Recreate FK with SET NULL
  execute format('alter table public.orders add constraint orders_user_id_fkey foreign key (user_id) references auth.users(id) on delete set null');
end;
$$;

-- ---------------------------------------------------------------------------
-- 2. policy_acceptances.user_id: CASCADE -> SET NULL
--    (column is already nullable per source migration)
-- ---------------------------------------------------------------------------
do $$
declare
  _real regclass := 'public.policy_acceptances'::regclass;
  _existing text;
begin
  select c.conname into _existing
  from pg_constraint c
  where c.contype = 'f'
    and c.conrelid = _real
    and c.confrelid = 'auth.users'::regclass
    and array_length(c.conkey, 1) = 1
    and c.conkey[1] = (select a.attnum from pg_attribute a where a.attrelid = _real and a.attname = 'user_id');

  if _existing is null then
    raise exception 'policy_acceptances.user_id FK to auth.users not found';
  end if;

  execute format('alter table public.policy_acceptances drop constraint %I', _existing);
  execute format('alter table public.policy_acceptances add constraint policy_acceptances_user_id_fkey foreign key (user_id) references auth.users(id) on delete set null');
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. affiliates.user_id: CASCADE -> SET NULL
-- ---------------------------------------------------------------------------
do $$
declare
  _real regclass := 'public.affiliates'::regclass;
  _existing text;
begin
  select c.conname into _existing
  from pg_constraint c
  where c.contype = 'f'
    and c.conrelid = _real
    and c.confrelid = 'auth.users'::regclass
    and array_length(c.conkey, 1) = 1
    and c.conkey[1] = (select a.attnum from pg_attribute a where a.attrelid = _real and a.attname = 'user_id');

  if _existing is null then
    raise exception 'affiliates.user_id FK to auth.users not found';
  end if;

  -- affiliates.user_id is NOT NULL + UNIQUE in source; make nullable
  execute format('alter table public.affiliates drop constraint %I', _existing);
  execute format('alter table public.affiliates alter column user_id drop not null');
  execute format('alter table public.affiliates add constraint affiliates_user_id_fkey foreign key (user_id) references auth.users(id) on delete set null');

  -- The unique constraint on user_id still works (unique ignores NULLs)
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. referrals.referrer_id: CASCADE -> SET NULL
-- ---------------------------------------------------------------------------
do $$
declare
  _real regclass := 'public.referrals'::regclass;
  _existing text;
begin
  select c.conname into _existing
  from pg_constraint c
  where c.contype = 'f'
    and c.conrelid = _real
    and c.confrelid = 'auth.users'::regclass
    and array_length(c.conkey, 1) = 1
    and c.conkey[1] = (select a.attnum from pg_attribute a where a.attrelid = _real and a.attname = 'referrer_id');

  if _existing is null then
    raise exception 'referrals.referrer_id FK to auth.users not found';
  end if;

  execute format('alter table public.referrals drop constraint %I', _existing);
  execute format('alter table public.referrals alter column referrer_id drop not null');
  execute format('alter table public.referrals add constraint referrals_referrer_id_fkey foreign key (referrer_id) references auth.users(id) on delete set null');
end;
$$;

-- ---------------------------------------------------------------------------
-- 5. reviews.user_id: CASCADE -> SET NULL
--    *** REQUIRES APPROVAL BEFORE APPLYING ***
--    Decision: review content is preserved with identity detached (SET NULL).
--    user_id is NOT NULL + unique (product_id, user_id) in source;
--    make nullable so rows survive. The unique index still dedupes
--    (NULLs are treated as distinct by unique indexes, which is safe here).
--    ALTERNATIVE: Keep CASCADE to delete reviews with account (GDPR-style).
--    This migration implements SET NULL. Comment out this block if CASCADE is preferred.
-- ---------------------------------------------------------------------------
do $$
declare
  _real regclass := 'public.reviews'::regclass;
  _existing text;
begin
  select c.conname into _existing
  from pg_constraint c
  where c.contype = 'f'
    and c.conrelid = _real
    and c.confrelid = 'auth.users'::regclass
    and array_length(c.conkey, 1) = 1
    and c.conkey[1] = (select a.attnum from pg_attribute a where a.attrelid = _real and a.attname = 'user_id');

  if _existing is null then
    raise exception 'reviews.user_id FK to auth.users not found';
  end if;

  execute format('alter table public.reviews drop constraint %I', _existing);
  execute format('alter table public.reviews alter column user_id drop not null');
  execute format('alter table public.reviews add constraint reviews_user_id_fkey foreign key (user_id) references auth.users(id) on delete set null');
end;
$$;

-- ---------------------------------------------------------------------------
-- 6. FKs that remain CASCADE (no change) — documented for verification
-- ---------------------------------------------------------------------------
-- user_roles.user_id: keep CASCADE (role assignments are personal account data)
-- addresses.user_id: keep CASCADE (disposable personal data)
-- wishlist_items.user_id: keep CASCADE (disposable personal data)
-- private.request_upload_sessions.user_id: keep CASCADE (ephemeral session data)
-- affiliate_commissions.affiliate_id: keep CASCADE (affiliate record retained)
-- affiliate_clicks.affiliate_id: keep CASCADE (affiliate record retained)
-- referrals.referred_user_id: keep existing SET NULL
-- repair/trade_in/sell_requests.user_id: keep existing SET NULL

-- Notify PostgREST to refresh schema cache (FK changes affect generated types)
NOTIFY pgrst, 'reload schema';
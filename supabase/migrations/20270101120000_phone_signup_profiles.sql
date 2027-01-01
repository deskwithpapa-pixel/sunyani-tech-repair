-- Customers can now sign up with a phone number and no email.
-- Keep the profile's phone filled in for them.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, phone, referral_code)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name',''),
    coalesce(nullif(new.raw_user_meta_data->>'phone',''), nullif(new.phone,''), ''),
    upper(substr(replace(new.id::text,'-',''),1,8))
  )
  on conflict (id) do nothing;
  return new;
end; $$;

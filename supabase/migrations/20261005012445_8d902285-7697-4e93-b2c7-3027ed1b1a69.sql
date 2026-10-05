revoke execute on function public.log_admin_activity() from public, anon, authenticated;
revoke execute on function public.guard_order_status() from public, anon, authenticated;
revoke execute on function public.has_permission(uuid, text) from public, anon;
revoke execute on function public.my_admin_role() from public, anon;
revoke execute on function public.has_role(uuid, app_role) from public, anon;
grant execute on function public.has_permission(uuid, text) to authenticated;
grant execute on function public.my_admin_role() to authenticated;
grant execute on function public.has_role(uuid, app_role) to authenticated;
-- Run once in Supabase Dashboard → SQL Editor.
-- Lets a signed-in user permanently delete their own account and data
-- (required by App Store Guideline 5.1.1(v) — apps with account creation
-- must offer in-app account deletion). Called from lib/supabase.js
-- via supabase.rpc('delete_own_account').

create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.saved_readings where user_id = auth.uid();
  delete from public.profiles where user_id = auth.uid();
  delete from auth.users where id = auth.uid();
end;
$$;

grant execute on function public.delete_own_account() to authenticated;

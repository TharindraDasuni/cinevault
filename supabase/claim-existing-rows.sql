update public.media_entries
set user_id = (
  select id from auth.users where email = 'you@example.com' limit 1
)
where user_id is null;

-- The site has one admin. A second row in admin_users is refused, whoever adds it.
-- To hand the site to another account, change user_id in the one row that is there.
create unique index if not exists admin_users_only_one on public.admin_users ((true));

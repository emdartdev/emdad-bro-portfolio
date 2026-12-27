create extension if not exists pgcrypto with schema extensions;

create type public.publish_status as enum ('draft', 'published');
create type public.message_status as enum ('new', 'handled', 'archived');

create table public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.site_settings (
  id boolean primary key default true check (id),
  owner_name text not null,
  owner_role text not null,
  bio text not null default '',
  place text not null default '',
  room_date text not null default '',
  portrait_path text,
  portrait_alt text not null default '',
  email text,
  whatsapp text,
  socials jsonb not null default '[]',
  seo_title text not null default '',
  seo_description text not null default '',
  share_image_path text,
  updated_at timestamptz not null default now()
);

create table public.ventures (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  role text not null,
  summary text not null default '',
  body text not null default '',
  services text[] not null default '{}',
  logo_path text,
  url text check (url is null or url ~ '^https://'),
  sort_order int not null default 0,
  status public.publish_status not null default 'draft',
  updated_at timestamptz not null default now()
);

create table public.project_categories (
  id smallint primary key,
  slug text not null unique,
  name text not null,
  accent text not null check (accent ~ '^#[0-9a-f]{6}$'),
  sort_order int not null
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  category_id smallint not null references public.project_categories (id),
  venture_id uuid references public.ventures (id) on delete set null,
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  year_label text not null default '',
  role text not null default '',
  body text not null default '',
  tools text[] not null default '{}',
  cover_path text,
  cover_alt text not null default '',
  video_url text check (video_url is null or video_url ~ '^https://'),
  links jsonb not null default '[]',
  permission_ok boolean not null default false,
  sort_order int not null default 0,
  status public.publish_status not null default 'draft',
  updated_at timestamptz not null default now(),
  unique (category_id, slug),
  check (status = 'draft' or permission_ok)
);

create table public.project_media (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  path text not null,
  alt text not null check (length(trim(alt)) > 0),
  width int not null check (width > 0),
  height int not null check (height > 0),
  sort_order int not null default 0
);

create table public.games (
  slug text primary key,
  title text not null,
  tagline text not null default '',
  how_to_play text not null default '',
  preview_path text,
  playable boolean not null default false,
  sort_order int not null default 0,
  status public.publish_status not null default 'draft',
  updated_at timestamptz not null default now()
);

create table public.tracks (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  artist text not null default 'Emdad Hossain',
  language text not null,
  audio_path text not null,
  cover_path text,
  duration_s int not null check (duration_s > 0),
  rights_ok boolean not null default false,
  sort_order int not null default 0,
  status public.publish_status not null default 'draft',
  updated_at timestamptz not null default now(),
  check (status = 'draft' or rights_ok)
);

create table public.room_frames (
  slot text primary key check (slot in
    ('polaroid', 'hanging', 'wall_1', 'wall_2', 'wall_3', 'wall_4')),
  image_path text,
  alt text not null default '',
  crop jsonb not null default '{"x":0,"y":0,"w":1,"h":1}',
  updated_at timestamptz not null default now()
);

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 100),
  reply_to text not null check (length(reply_to) between 3 and 200),
  topic text not null,
  message text not null check (length(message) between 10 and 4000),
  status public.message_status not null default 'new',
  created_at timestamptz not null default now()
);

create table public.rate_limits (
  key text primary key,
  hits int not null,
  resets_at timestamptz not null
);

create index on public.projects (category_id, sort_order);
create index on public.projects (venture_id);
create index on public.project_media (project_id, sort_order);
create index on public.tracks (sort_order);
create index on public.contact_messages (status, created_at desc);

-- Admin = listed in admin_users AND signed in with the authenticator code.
create function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2'
     and exists (
       select 1 from public.admin_users a
       where a.user_id = (select auth.uid())
     );
$$;

-- Returns true while the caller is within the limit.
create function public.take_rate_limit(p_key text, p_max int, p_seconds int)
returns boolean
language sql volatile security definer set search_path = ''
as $$
  insert into public.rate_limits as r (key, hits, resets_at)
  values (p_key, 1, now() + make_interval(secs => p_seconds))
  on conflict (key) do update set
    hits = case when r.resets_at <= now() then 1 else r.hits + 1 end,
    resets_at = case when r.resets_at <= now()
      then now() + make_interval(secs => p_seconds) else r.resets_at end
  returning hits <= p_max;
$$;
revoke execute on function public.take_rate_limit(text, int, int)
  from public, anon, authenticated;
grant execute on function public.take_rate_limit(text, int, int) to service_role;

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = ''
as $$ begin new.updated_at = now(); return new; end $$;

do $$
declare t text;
begin
  foreach t in array array['site_settings','ventures','projects','games','tracks','room_frames']
  loop
    execute format('create trigger touch before update on public.%I
      for each row execute function public.touch_updated_at()', t);
  end loop;

  foreach t in array array['admin_users','site_settings','ventures','project_categories',
    'projects','project_media','games','tracks','room_frames','contact_messages','rate_limits']
  loop
    execute format('alter table public.%I enable row level security', t);
  end loop;

  foreach t in array array['site_settings','ventures','project_categories',
    'projects','project_media','games','tracks','room_frames','contact_messages']
  loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy admin_all on public.%I for all to authenticated
      using ((select public.is_admin())) with check ((select public.is_admin()))', t);
  end loop;

  foreach t in array array['site_settings','ventures','project_categories',
    'projects','project_media','games','tracks','room_frames']
  loop
    execute format('grant select on public.%I to anon', t);
  end loop;
end $$;

grant select, insert on public.contact_messages to service_role;

create policy public_read on public.site_settings for select to anon using (true);
create policy public_read on public.project_categories for select to anon using (true);
create policy public_read on public.room_frames for select to anon using (true);
create policy public_read on public.ventures for select to anon using (status = 'published');
create policy public_read on public.projects for select to anon using (status = 'published');
create policy public_read on public.games for select to anon using (status = 'published');
create policy public_read on public.tracks for select to anon using (status = 'published');
create policy public_read on public.project_media for select to anon using (
  exists (select 1 from public.projects p
          where p.id = project_id and p.status = 'published')
);

insert into public.project_categories (id, slug, name, accent, sort_order) values
  (1, 'app-development',      'App Development',      '#5fe0d0', 1),
  (2, 'web-development',      'Web Development',      '#7fa8ff', 2),
  (3, 'software-development', 'Software Development', '#ffc94a', 3),
  (4, 'design-works',         'Design Works',         '#ff7fb0', 4),
  (5, 'video-editing',        'Video Editing',        '#ff9a6b', 5),
  (6, 'ai-automation',        'AI Automation',        '#9fe07a', 6);

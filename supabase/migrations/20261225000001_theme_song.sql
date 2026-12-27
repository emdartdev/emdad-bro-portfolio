-- The song that starts with a visitor's first click. Empty means the first published song.
alter table public.site_settings
  add column theme_track_id uuid references public.tracks (id) on delete set null;
create index on public.site_settings (theme_track_id);

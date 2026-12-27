# ARCHITECTURE: Emdad's Room

## 1. Overview

```
Browser
 ├─ Room (React Three Fiber)      3D room, camera, hotspots
 ├─ Emdad OS (2D canvas + HTML)   drawn onto the CRT, mirrored as HTML
 ├─ Lite view (plain React)       fallback, SEO, accessibility
 ├─ Games (loaded on demand)      each runs in its own canvas
 └─ Admin (loaded on demand)      /admin
        │  JSON                          │ signed upload
        ▼                                ▼
 Node.js API (Fastify)  ───────►  Supabase: Postgres, Auth, Storage
```

Main decisions:

| Decision | Reason |
|---|---|
| Browser never queries tables directly | One place for caching, validation and rate limits |
| Access rules live in Postgres too | An API bug still cannot leak drafts or messages |
| Admin requests use the admin's own token | The secret key stays out of ordinary admin work |
| Files upload straight to Storage | Large audio and images never pass through the API |
| OS state is separate from drawing | Canvas and HTML mirror can never disagree |
| Games do not know about the room | Each can be built, tested and removed alone |

## 2. Stack

Latest versions on npm on 24 Dec 2026. Pin exact versions in the lockfile.

| Part | Package | Version |
|---|---|---|
| UI | react, react-dom | 19.3.1 |
| Build | vite | 8.4.6 |
| Language | typescript (strict) | 7.1.2 |
| Routing | react-router | 8.5.5 |
| 3D | three | 0.188.0 |
| 3D in React | @react-three/fiber | 9.8.2 |
| State | zustand | 5.1.1 |
| Server data | @tanstack/react-query | 5.108.9 |
| API | fastify | 5.12.10 |
| Database client | @supabase/supabase-js | 2.121.0 |
| Validation | zod | 4.6.7 |
| Styles (Lite, HUD, admin) | tailwindcss | 4.3.5 |
| Tests | vitest / @playwright/test | 5.1.2 / 1.66.1 |

- Fiber 9.8.2 supports React `>=19 <19.4`. Do not upgrade React past that without checking.
- Use a current Node.js LTS release and pnpm workspaces.

## 3. Folders

```
apps/
  web/
    src/
      routes/          URL to screen mapping
      room/            RoomCanvas, CameraRig, Hotspots, PhotoFrames, Neon, materials/
      os/
        core/          state machine, input, layout helpers
        programs/      about, projects, arcade, fm, contact, help
        render/        canvas drawing, CrtMaterial
        mirror/        accessible HTML version
      hud/
      lite/            plain HTML pages
      audio/           one shared audio engine
      games/
        shell/         the engine all games share, see section 8
        <slug>/        one folder for each of the 14 games
        guides.ts      storyboard of every game in both languages
        spoken.ts      every line a voice speaks, and the credit limit
      admin/
      lib/             API client, quality detection
    scripts/           prerender.ts, check-bundle.ts
    vercel.json        how Vercel builds and serves the site (Root Directory: apps/web)
    api/index.js       hands /api on Vercel to the bundled API
    public/room/       optimised room assets
    public/games/      covers, guide pictures, people, .dat models, voices
  api/
    src/
      app.ts           buildApp(): all routes and plugins
      server.ts        long-running server (local, VPS)
      vercel.ts        serverless entry
      routes/          public, contact, admin
      plugins/         auth, rate-limit, errors
packages/
  shared/              zod schemas, types, site.config.ts
assets-src/
  room/                Blender scene and export scripts
  people/              the people of the games, made from MakeHuman
  cars/                vehicles, guns, robots, toys and the cubes
  beasts/              dinosaurs and farm animals
  voices/              who speaks for whom, cutting and checking the recordings
supabase/
  migrations/
  seed.sql
docs/                  PRD, DESIGN, ARCHITECTURE, WIREFRAMES
```

## 4. Routes

The URL is the source of truth. A link opens the room already at the right place; Back steps out one level.

| URL | Camera | OS screen |
|---|---|---|
| `/` | Room | Title screen |
| `/desk` | Desk | Title screen |
| `/os` | Screen | Program Manager |
| `/about` | Screen | Bio |
| `/about/ventures/:slug?` | Screen | Ventures |
| `/projects/:category?/:slug?` | Screen | Folders, list, detail |
| `/arcade/:game?` | Screen | Cartridges |
| `/arcade/:game/play` | Game overlay | n/a |
| `/fm/:track?` | Screen | Radio |
| `/contact` | Screen | Contact |
| `/admin/*` | n/a | Admin |

`?view=lite` shows any public URL as plain HTML.

**Pre-rendering.** At build time `prerender.ts` writes the Lite view of every public URL into its HTML file, with title, description, share image and JSON-LD. The room then loads on top. The same markup serves search engines, no-WebGL visitors and the loading state. Publishing in admin triggers a rebuild; live data comes from the API in the meantime.

## 5. The room

### How the reference does it

Its network traffic shows one compact mesh file and five painted WebP views, each with a lamp-off version. The paintings are projected onto simple 3D shapes from matching camera positions. That gives illustration quality with real depth, without heavy models or live lighting. We use the same general technique with our own code and assets.

### Our asset pipeline

One Blender scene is the source for everything, so angles cannot drift apart.

1. **Model** simple, correctly sized shapes for the room and every object. Script it with Blender's Python API so it can be rebuilt.
2. **Set cameras**: `room`, `desk`, and three helpers that see surfaces hidden from those two.
3. **Render** lit pictures from each camera, lamp on and off, plus depth and object-ID images.
4. **Finish** the renders with Blender's compositor: soft glow, gentle colour grade, light grain. Apply identical settings to every camera.
5. **Export** `room.glb` (geometry only), `cameras.json` and `hotspots.json`.
6. **Compress**: `pack.mjs` turns the geometry into `public/room/room.dat` (181 KB instead of 438), which `room/shape.ts` opens without a glTF loader; pictures as WebP.

**No AI image tool or paid software is needed.** Blender is free, and Claude Code can write and run the whole scene as Python with the `bpy` package (5.3.1 on 24 Dec 2026, needs Python 3.13). Because every angle is rendered from the same scene, they match by definition.

- Wood, plastic, cloth and wall textures are procedural. The window view is built from simple lit buildings plus a sky gradient. The quilt pattern and book spines are drawn as SVG and used as textures.
- Render small tests (600 × 400) while designing, and full size only after approval. Full-size renders are far faster with a graphics card, so run them on the best computer available.
- Commit the Python scripts, not only the `.blend` file, so any object can be changed later.
- If a painted finish is wanted later, only the final pictures are replaced. The website code does not change.

### Runtime

- **Projection material.** For each pixel, find its position in every source camera, skip cameras that cannot see it (depth test), and blend the rest by viewing angle and closeness. `uLamp` from 0 to 1 mixes the on and off pictures. If depth tests cost too much on phones, bake the best camera per vertex into the model.
- **Photo frames.** Frames are blank in the render. Each is its own flat shape showing the admin's photo multiplied by the rendered light under it, so it sits in the room under both lighting states.
- **Moving parts** are separate layers: neon, clock digits, boombox lights, steam, rain, fan shadow, CRT.
- **Hotspots** are invisible simple shapes from `hotspots.json`: `{ id, label, action }`.

### Camera

| Level | Look left/right | Look up/down | Zoom |
|---|---|---|---|
| Room | ±12° | ±5° | 1 to 1.25× |
| Desk | ±8° | ±4° | 1 to 1.15× |
| Screen | ±1° pointer drift | ±1° | Fixed |

These are starting values. Tighten them wherever the test pass shows stretching. Aspect ratios change framing through field of view and a sideways offset, never by moving outside the rendered area.

### Loading order

| Step | Loads | Budget |
|---|---|---|
| 1 | HTML, CSS, room still | 350 KB |
| 2 | App and 3D code | 450 KB compressed |
| 3 | Mesh, Room view | 1.4 MB |
| | **Room is interactive** | **2.2 MB** |
| 4 | Desk view, helpers | 1.5 MB, when idle |
| 5 | Lamp-off pictures | 1.5 MB, when idle or on first lamp click |

The still uses the exact Room camera, so the change from picture to 3D is invisible.

How the start is kept short:

- `public/boot.js` runs inside the page itself, before any other code. It puts the still in its place (the same sums as `stillStyle`, checked by `room/boot.test.ts`) and asks at once for the code, `room.dat` and the first sharp picture. The security headers in `vercel.json` hold its fingerprint: **after changing `boot.js`, renew the `sha256-` value there**, or browsers refuse to run it.
- The page always has content: `api.ts` keeps the content of the last build (`bakedContent()`), shows it at once and replaces it when the API answers. A silent API changes nothing for the visitor.
- Pictures are unpacked beside the page (`room/pictures.ts`), and the graphics card builds its programs side by side before the first picture (`compileAsync`). Nothing asks the card for error messages in the live site, because every question makes the page wait.
- Sound, wall photos (for somebody who arrives at the computer) and the other views wait until the room stands.

`node e2e/speed.ts <path> desktop|phone|both` in `apps/web` measures this against `vite preview`, with the speed of an ordinary connection and a slow phone processor. Measured on 27 December 2026, before and after this work:

| | First picture | Room ready | Page blocked | Loaded |
|---|---|---|---|---|
| Computer, before | 1.9 s | 3.6 s | 1.5 s | 1665 KB |
| Computer, now | 1.1 s | 2.2 s | 0.5 s | 950 KB |
| Phone, before | 4.6 s | 9.5 s | 4.6 s | |
| Phone, now | 1.1 s | 5.3 s | 1.9 s | 1060 KB |

### Quality levels

| Level | When | Settings |
|---|---|---|
| High | Desktop with a dedicated or recent GPU | DPR up to 2, 3000 px pictures, all effects |
| Medium | Default | DPR up to 1.5, 2400 px pictures |
| Low | Weak phones, Data Saver | DPR 1, 1600 px pictures, no rain or steam |
| Lite | No WebGL, repeated context loss, or visitor's choice | HTML only |

Drop one level after 3 seconds under 25 fps. Draw frames only when something moves. Stop completely when the tab is hidden or a game is open.

## 6. Emdad OS

```ts
type OsState = {
  route: OsRoute;               // from the URL
  focus: string | null;         // selected control id
  scroll: Record<string, number>;
};

type Program = {
  layout(state: OsState, data: OsData, size: OsSize): OsNode[];
};
```

Each program returns a list of simple nodes (text, image, button, list, scroll area) with positions. Two renderers read the same list:

- **Canvas renderer** draws it into a `CanvasTexture`, only when something changes.
- **HTML mirror** renders matching real elements, visually hidden but reachable by keyboard and screen readers.

Pointer path: ray hits the curved glass, gives UV, UV becomes OS pixels, OS pixels find the node. Apply the same curve formula in the shader and in this lookup, otherwise clicks near the corners miss.

Load fonts with `document.fonts.load()` before the first draw. Draw Bangla with one `fillText` call per line.

Real HTML overlays, placed over the CRT and closed with Esc: image viewer, video, contact form, games.

## 7. Audio

A single `AudioEngine` owns the only `AudioContext`, created on first interaction.

- Channels: ambience, effects, radio, game, each with its own volume, under one master mute.
- The radio streams through one `<audio>` element, so songs start before fully downloading. Set `crossOrigin="anonymous"` so its levels can drive the boombox lights.
- Starting a game pauses the background music. Emdad FM plays softly and shuffled during the game, never both. While a character speaks, `speak(true)` lowers the songs and the effects, and lifts them again after the line.
- Use the Media Session API for lock-screen controls.

## 8. Games

```ts
export interface GameModule {
  mount(el: HTMLElement, ctx: GameContext): Promise<GameHandle>;
}
export interface GameContext {
  quality: 'high' | 'medium' | 'low';
  input: 'keyboard' | 'touch';
  audio: GameAudio;
  /** The visitor's own browser only. */
  save: { get<T>(key: string): T | null; set<T>(key: string, value: T): void };
  onExit(): void;
}
export interface GameHandle {
  pause(): void;
  resume(): void;
  dispose(): void;   // free GPU memory, workers, listeners, sound
}
```

Each game is loaded with `import()` when PLAY is pressed and uses three.js directly, not React, for its loop. The room stops drawing while a game runs. After `dispose()`, `renderer.info.memory` must return to its starting numbers; a test opens and closes each game 10 times to prove it.

All games use a fixed 60 Hz simulation step with drawing in between, so behaviour does not depend on frame rate.

### The shared engine (`games/shell`)

| Part | Files |
|---|---|
| Life of a game | `GameShell.tsx`, `Guide.tsx`, `base.ts` (stage, HUD, menus, clean closing), `view.ts` (on the glass or over the whole screen), `lang.ts` |
| Story | `campaign.ts` (chapters, goals, stars, saves), `talk.ts` (who speaks, `talk()` and `calls()`), `voice.ts` (recordings, lips, turning the songs down) |
| Light and picture | `daylight.ts` (hours of the day), `post.ts` (depth, bloom and one colour grade for each game), `weather.ts`, `fx.ts` |
| People and animals | `people.ts` and `figure.ts` (the same 13 bones for everybody), `ik.ts` (hands and feet), `crowd.ts` (many at once), `beasts.ts` |
| Things | `vehicles.ts`, `machines.ts`, `gunview.ts`, `craft.ts`, `mold.ts` |
| Places | `facade.ts` (walls and floors with shared textures), `oldtown.ts`, `boards.ts`, `signs.ts`, `trees.ts` |
| Rules without drawing | `grid.ts`, `solids.ts`, `shooter.ts` |
| Hands | `kit.ts` (keyboard, mouse, touch), `table.ts` (board camera). A game that looks around with the mouse locks it; while something on the page must be clicked without a panel, as Skip in a film scene, set `input.free` |

Each game keeps its rules (`sim.ts`, `missions.ts`, `rules.ts`), its story (`story.ts`) and its drawing (`view.ts`, `town.ts`) apart.

### How the 3D files are made

All of it runs in Blender through Python (`bpy`), from free tools. Nothing is copied from a real make or another game.

- **People** (`assets-src/people`): bodies, faces, skin and clothes from MakeHuman (CC0), mixed and dressed for each person in `cast.py` and `cast_games.py`, with hats, scarves, bags and armour of our own in `gear.py`. Each gives `<name>.dat` (mesh and bones) and a WebP, and `-lo` files for small people. `e2e/faces.ts` takes the portraits in `public/games/people/face`.
- **Vehicles and things** (`assets-src/cars`): built with `kit.py`, joined by `pack.py` into one file for a game: `cars.dat`, `racers.dat`, `bikes.dat`, `guns.dat`, `robots.dat`, `cubes.dat`, `cubeland.dat`, `toys.dat`, `alley.dat`.
- **Animals** (`assets-src/beasts`): shaped like clay in `sculpt.py`: `beasts.dat`, `farm.dat`.
- The files end in `.dat` because download managers grab `.bin`.
- Covers and guide pictures are real pictures of the games: `e2e/covers.ts` with the poses in `poses.ts`, then `pick.py`.

### Voices

`spoken.ts` finds every line marked as spoken. Everything else is in `assets-src/voices`: `cast.json` says who speaks for whom, `takes.json` holds the text of every recording, and `takes/` the recordings themselves, which cost credits: never delete them. `align.py` and `align_bn.py` find each line in a recording with Whisper on this computer, `cut.py` cuts, evens the loudness (-19 dBFS) and writes `public/games/<slug>/voice/<en|bn>/<id>.mp3` with a `list.json`, and `listen.py` hears every file again and compares it with the script.

A line without a recording stays on the screen long enough to be read. A game without Bangla recordings speaks English under Bangla words. To add Bangla voices to a game: write its lines to a file (`OUT=lines.json npx vitest run src/games/spoken.test.ts` in `apps/web`), plan them with `python takes.py lines.json bn <slug>`, see the price with `python record.py`, record with `python record.py --go` (it uses `ELEVENLABS_API_KEY` from `apps/api/.env`), then `align_bn.py`, `cut.py` and `listen.py`. An mp3 put into `voice/bn/` by hand works as well: run `cut.py takes 0` to renew the lists.

### How a game starts quickly

- While a visitor reads the page of a game, its code comes in; while they read the guide, `files.ts` fetches its shapes and people (never with Data Saver).
- `warm.ts` asks the graphics card for all programs of a scene at once, also those for the shadows, and `GameShell` waits for them behind the loading screen (`warm()`). `Stage` looks for new things before every picture and prepares them together. Left alone, three.js asks for one program at a time and waits for each.
- A game that builds its first scene later sets `base.before`, and the loading screen waits for that too.
- `node e2e/start.ts - <slug>` measures the time from Start to the first picture: 2 to 6 seconds, where it was 3 to 11.

### Download budgets

The code, the cover and the model files a game loads before its menu stay under 4 MB (the heaviest, Highway Hungama, has 3.4). `scripts/check-bundle.ts` measures it and stops the build. People come after that, a few for each chapter.

### Saves and levels

Progress belongs to the visitor and stays in their own browser. No game sends progress to the API or to Supabase, and there is no table for it. Clearing the browser's site data, or playing on another device, starts from the beginning. Private windows forget it when they close.

- `ctx.save` writes `localStorage` under `game:<slug>:<key>`, wrapped in try/catch, so a game still runs when storage is blocked. Large saves (BlockWright worlds) use IndexedDB.
- Save the moment something is won, bought or finished, not only on quit: a closed tab must not lose a level.
- Every game must be able to carry on after a reload. The main button of its menu says Continue, or the next level, when there is something to go on with.
- Read a save as if it were damaged: check it and fall back to a new game. When the shape of a save changes, raise its version (`v`) and convert the old one, so nobody loses progress in an update.

All games keep `goals` (three bits for each chapter, by its `id`) and `heard` (talks already told) through `campaign.ts`. EMD Theft Auto VI keeps everything in `story`. The language is `room:gamelang`, the choice of glass or whole screen is `room:gameview`. On top of that:

| Game | Kept in the browser |
|---|---|
| Highway Hungama | `bike`, `far`: the endless road |
| Potka Panic | `match`, `night`: best results |
| Goli Runner | `who`, `jar`: marbles, `far`, `day`: the lane of the day |
| BlockWright | Worlds and half-built blueprints (IndexedDB), `tiles` |
| Cube & Friends | `me`, best results, `run`: the cup in progress |
| Checkpoint City | `cash`, `own`, `ride`, `letters` |
| Monsoon Nitro | `best`, `car`, `paint` |
| Rooftop Kings | `team`, `streak` |
| Rickshaw & Raptors | `hero`, `best`, `waves` |
| Steel Delta | `gun`, `best` |
| Last Island | `look`, `stats` |
| Bamboo Fort | `village` (versioned): everything |
| Golden Paddy | `farm` (versioned): everything |

Stars from before December 2026 (`stars`, `stamps`, `stage`) are read once and turned into goals.

**Growing a game level by level (planned, one game at a time):** chapters are a list in `story.ts` or `missions.ts`, without drawing, each with an `id` that never changes, a name and a place in both languages, three goals and the talks before and after. The save keeps the goals by that `id`, and what is open is worked out from them, never stored. New levels can then be added without touching old saves. Tests play each level and reload in the middle.

## 9. Database

```sql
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
```

Notes:

- `admin_users`, `rate_limits` and `contact_messages` have no visitor access at all.
- `site_settings` is fully public, so never store anything private in it.
- `links` is `[{ "kind": "visit" | "play_store" | "app_store" | "windows" | "macos" | "linux" | "chrome" | "watch", "url": "https://..." }]`, checked with zod, 3 at most.

### Storage

| Bucket | Public | Types | Max size |
|---|---|---|---|
| `images` | Yes | WebP, AVIF, PNG, JPEG | 10 MB |
| `audio` | Yes | MP3, M4A | 20 MB |

Only `is_admin()` may write. File names include a random part, so a replaced file never shows an old cached copy. Draft files in a public bucket can be opened by anyone who has the exact link; do not upload confidential work. Exclude SVG uploads, because they can carry scripts; convert logos to WebP or PNG.

Admin resizes images in the browser before upload to 480, 1080 and 2160 px wide WebP and removes location data.

## 10. API

| Method and path | Access | Purpose |
|---|---|---|
| `GET /api/content` | Public | Settings, ventures, categories, project list, games, tracks, frames |
| `GET /api/projects/:category/:slug` | Public | One project with gallery |
| `POST /api/contact` | Public | Send a message |
| `GET /api/health` | Public | Uptime check, touches the database |
| `GET/POST/PATCH/DELETE /api/admin/:resource/:id?` | Admin | Manage content; allowed resources are a fixed list |
| `POST /api/admin/reorder` | Admin | Save a new order in one transaction |
| `POST /api/admin/uploads` | Admin | Get a signed upload link |
| `POST /api/admin/publish` | Admin | Start a site rebuild |

- Zod schemas in `packages/shared` check every request and response, and give both sides their types.
- Public reads use the publishable key and send `Cache-Control: public, s-maxage=60, stale-while-revalidate=600`. This satisfies "live within 2 minutes".
- Errors always look like `{ "error": { "code": "...", "message": "..." } }`.

### Security

| Risk | Protection |
|---|---|
| Admin takeover | Public sign-up off, authenticator code required, checked by the API and again in the database |
| Leaked secret key | Server only; a build check fails if it appears in the web bundle. Used only for contact messages and rate limits |
| Contact spam | Hidden trap field, 5 messages per hour per visitor, optional Cloudflare Turnstile |
| Visitor privacy | Rate-limit key is a salted hash of the IP; the raw IP is never stored |
| Script injection | Content is plain text or limited Markdown with no raw HTML; strict Content Security Policy |
| Bad links | `https` only, `rel="noopener"` |

There is one admin, and only one: `admin_users` holds a single row and the database refuses a second (`20261227000002_one_admin.sql`). To hand the site to another account, delete that row and insert the new user's ID in the SQL editor.

### Environment variables

```
# web: safe to expose
VITE_API_URL=
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
SITE_URL=              # full address, for the sitemap and shared links

# api: secret
SUPABASE_URL=
SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SECRET_KEY=
RATE_LIMIT_SALT=
WEB_ORIGIN=            # the site's address
DEPLOY_HOOK_URL=       # optional: builds the plain pages again after a change in admin
RESEND_API_KEY=        # optional: email alert for new messages
RESEND_FROM=
NOTIFY_EMAIL=
TURNSTILE_SECRET_KEY=  # optional
```

The web app uses the Supabase client only for admin sign-in and signed uploads.

## 11. Hosting and limits

**Default: Vercel for web and API, Supabase for data.** `buildApp()` has two entry files, so moving to a VPS later means changing the start command, not the code.

Checked on 24 Dec 2026:

| Service | Limit that matters here | Source |
|---|---|---|
| Vercel Hobby | Personal, non-commercial use only. This site promotes five businesses, so plan for **Pro** or another host | vercel.com/docs/limits/fair-use-guidelines |
| Supabase Free | Pauses after 1 week without activity; at most 2 active projects | supabase.com/pricing |
| Supabase Free | 1 GB files, 50 MB per file, 5 GB transfer plus 5 GB cached per month | supabase.com/pricing |
| Supabase Pro | From $25 a month; 100 GB files, 250 GB transfer, no pausing | supabase.com/pricing |

What this means:

- A 4 MB song played 1,250 times uses 5 GB. If Emdad FM gets popular, move audio to separate object storage. Only the base URL changes, because the database stores paths.
- Room pictures ship with the website, not from Supabase, so they do not use its transfer.
- Check how many Supabase projects are already active before creating this one.

Environments: local (Supabase CLI), preview (every pull request) and production. Never point previews at the production database.

## 12. Tests

| Type | Covers |
|---|---|
| Unit | OS navigation, curved click lookup, zod schemas, block meshing, blueprint checking |
| Database | Visitor, signed-in non-admin, admin without code, full admin, for each table |
| End to end | Each program by mouse, keyboard and touch; deep links; Back button; contact success and failure; admin adds a project |
| Visual | Screenshots at 360, 768, 1440 and 2560 px; lamp on and off; both look limits |
| Games | Whole games played without drawing: every chapter can be won, each goal can be reached, better players win more often |
| Voices | Every spoken line has its file, and all games together stay inside the credit limit |
| Memory | Open and close each game 10 times |
| Budget | Build fails if section 5 sizes are exceeded |

Real devices before launch: one mid-range Android, one iPhone, one ordinary Windows laptop. Emulators do not show heat, memory limits or iOS audio rules.

## 13. Working with Claude Code

1. Put the four documents in `docs/`.
2. Create a short `CLAUDE.md`: read `docs/` first, commands to run and test, names come only from `site.config.ts`, never use files from the reference site.
3. One PRD stage per session. Start in plan mode, approve the plan, then build.
4. For stages 4 to 9, have it take and inspect browser screenshots before saying a stage is done.
5. Do not start stage 5 until the grey-block room feels right on a phone.

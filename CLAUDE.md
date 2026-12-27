# Emdad's Room

A 3D portfolio. Read `docs/` first: PRD (what), DESIGN (look), ARCHITECTURE (how), WIREFRAMES (screens).

## Commands
- `pnpm dev` starts the site (5173) and the API (8787). `pnpm typecheck`, `pnpm test`, `pnpm build`.
- `pnpm build` then `pnpm test:e2e` runs the browser tests against the production build (port 4173, live security headers).

## Rules
- Names and contact constants come only from `packages/shared/src/site.config.ts`. Everything else editable lives in Supabase.
- Never invent projects, clients, numbers or songs. Empty states are designed; keep them.
- Programs in `apps/web/src/os/programs` return a list of `OsNode`. The canvas and the hidden HTML mirror both draw that list, so never draw something the mirror cannot say.
- The URL is the only source of truth for where the visitor is.
- Game rules live in files without drawing (`sim.ts`, `world.ts`, `levels.ts`), so tests can play whole games. Games step at a fixed 60 Hz and must free everything on exit (`e2e/games.spec.ts` checks 10 rounds).
- Database changes are new files in `supabase/migrations`. The browser never writes to the database; only the API does.
- Secrets live only in `apps/api/.env` and the host's settings.

## Differences from ARCHITECTURE.md
- Cube & Friends uses its own box collision and Checkpoint City its own driving model, instead of Rapier. Rapier's character controller stuck on box edges and sank into lifts.
- The CRT picture is drawn at 4× on fast computers (`screen` in `quality.ts`), 3× elsewhere, inside a thin dark margin with rounded corners.
- The room follows Emdad's later wish for a tidy, minimal middle-class Bangladeshi home instead of the busier room in DESIGN.md: cream walls with a sage lower half, paired cotton curtains (no shutters), a teak and cane bed with an indigo kantha, a bedside money plant and a cane stool. The place and date are Dhaka, Bangladesh, 12 July 2002.

## Hosting
- The Vercel project's Root Directory is `apps/web`, so `vercel.json` and the function `api/index.js` live there. Vercel's copy of `vercel.json` can lack `headers` during a build: nothing in the build may depend on them.

## Helpers
- `?view=flat|lite|room`, `?quality=high|medium|low`, `?test` (exposes `window.__game`).
- `node e2e/look.ts <path> <out-prefix> <script.js> [w] [h] [touch]` from `apps/web` takes pictures of a running dev server.
- `node e2e/speed.ts <path> desktop|phone|both` measures how fast the site starts, `node e2e/start.ts - <slug>` a game, both against `npx vite preview`. How it is kept fast: "Loading order" and "How a game starts quickly" in `docs/ARCHITECTURE.md`.
- `public/boot.js` has its fingerprint in the security headers of `apps/web/vercel.json`. After changing it, renew the `sha256-` value and restart the preview.
- The room's shapes are `public/room/room.dat`, made by `assets-src/room/pack.mjs` and opened by `room/shape.ts`.
- There is one admin only; the database refuses a second (`admin_users_only_one`).
- Room pictures: `assets-src/room` (Blender through Python `bpy`). `all.sh` renders everything; allow about an hour and a half. The computer lives in `computer.py`; after changing only that, `computer.sh` redraws just its part of the room and desk pictures.
- The four wall canvases and the polaroid are Emdad's own pictures in `apps/web/public/room/art` (`defaultArt` in `art.ts`); a picture set in admin replaces them. After changing only `wall_art()`, run `wall.sh`.
- Emdad's 16 songs are files in `apps/web/public/music`, listed in `fallback.ts` and `seed.sql`. A track or cover path starting with `/` is a file of the site, not an upload.
- Emdad FM stations are All plus `stationLanguages`; every other language plays on World.
- Background music ("Silent Serenity") is `site_settings.theme_track_id` (admin, Emdad FM page, "Background music"). `audio.begin()` starts it quietly on the first click or key, on repeat; `tune()` in `engine.ts` pauses it for Emdad FM, videos, games, a hidden tab and sound off. The rain and rickshaw bells were removed at Emdad's wish.
- Every room and computer sound is in `audio/sfx.ts`, played with `audio.sfx(name)`, tuned to the music's key and measured against it: music about -33 LUFS, sounds about -34 to -28. Keep new ones in that range. Download managers on Emdad's PC answer script requests for .mp3 and .wav with 204; `<audio>` is fine.
- Sticky notes on the monitor are drawn by `room/notes.ts` from Settings: the first six social links, then the public email. The model only has blank paper (`computer.py`).
- The red guitar on the wall is `assets-src/room/guitar.py`; after changing only that, run `guitar.sh`. Emdad may ask to remove it: take `guitar()` out of `build()` and `guitar` out of `hotspots`, then run `guitar.sh`.
- All 14 games share the engine in `games/shell` (table in `docs/ARCHITECTURE.md`, section 8): `base.ts` (stage, HUD, menus), `mold.ts` (shapes), `figure.ts` (people), `crowd.ts` (many small people), `shooter.ts` and `gunview.ts` (guns), `table.ts` (board camera), `fx.ts`, `sound.ts`, `daylight.ts`, `facade.ts`, `campaign.ts` (chapters with three goals), `talk.ts` and `voice.ts`. Every text in a game is a pair `[en, bn]`, also in `guides.ts`. Their saves are in the visitor's browser. `e2e/play.ts` takes pictures of a game; `__game.setAuto(true)` lets the computer play.
- Game progress stays in the visitor's browser through `ctx.save` (`game:<slug>:<key>`), never in Supabase. Emdad will ask to grow the games level by level, one at a time: follow "Saves and levels" in `docs/ARCHITECTURE.md`.
- During games `audio.gameMusic()` plays Emdad FM softly, shuffled, never the background music's song (`shuffled()` in `engine.ts`); the pause menu has Next song and Music off. The background music and Emdad FM never play together.
- A game shows on the glass of the computer by default, or over the whole screen (`games/shell/view.ts`, store `gameFull`, remembered). On the glass it is laid out at least 920 wide and scaled down, so game styles use `@container`, `cqw` and `cqh`, never `@media`, `vw` or `vh`. Phones always use the whole screen.
- 3D files of the games end in `.dat` and come from `assets-src/people`, `cars` and `beasts` (Blender through Python). Never edit them by hand; change the script and build again.
- Voices: `games/spoken.ts` lists every spoken line, `assets-src/voices` makes the files. All games together may use at most 10,000 ElevenLabs credits, and about 9,674 are used: order nothing more without asking Emdad. Only EMD Theft Auto VI speaks Bangla. A changed spoken line needs a new recording, so change only lines that are read.
- Arcade order: EMD Theft Auto VI first, Highway Hungama second (Emdad's wish). `e2e/covers.ts` and `e2e/pick.py` make the covers and guide pictures from the real games.
- A new game needs: `games/index.ts`, `guides.ts`, a colour grade in `shell/post.ts`, `gameAccents`, `fallback.ts`, `seed.sql`, a migration, `public/games/<slug>.webp` (640 x 480), `games/files.ts` (what to fetch ahead), and a line in `e2e/games.spec.ts` and `e2e/phone.spec.ts`.

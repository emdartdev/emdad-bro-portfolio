# Emdad's Room

Portfolio of Emdad Hossain: a 2002 Dhaka bedroom in 3D, a working computer (Emdad OS), 14 games, an admin area and a plain version for every page.

## Start on this computer
1. `pnpm install`
2. Copy `apps/web/.env.example` to `apps/web/.env` and `apps/api/.env.example` to `apps/api/.env`, then fill them in.
3. `pnpm dev`, then open http://localhost:5173

## Finish the setup (owner only)
1. **Contact form:** Supabase dashboard > Project settings > API keys. Copy the *secret* key into `SUPABASE_SECRET_KEY` in `apps/api/.env`. Never put it in the web app.
2. **Close sign-ups:** Authentication > Sign In / Providers > turn off "Allow new users to sign up".
3. **Your admin account** is set, and the database allows only one. (On a new database: Authentication > Users > Add user, copy the ID, then run `insert into public.admin_users (user_id) values ('PASTE-ID-HERE');` in the SQL editor.)
4. Open `/admin`, sign in and connect an authenticator app when asked. Do this soon: whoever has the password first could connect theirs.
5. Add contact details in Settings, photos in Room, then projects, logos and songs.

## Put it online
`apps/web/vercel.json` is ready. In Vercel choose Add New > Project, import this repository, keep `apps/web` as the Root Directory (Vercel picks it by itself), leave every build setting as it is, and add these under Environment Variables before the first deploy:

| Name | Value |
|---|---|
| `SUPABASE_URL` | Supabase > Project settings > Data API > Project URL |
| `SUPABASE_PUBLISHABLE_KEY` | Supabase > Project settings > API keys > Publishable key |
| `SUPABASE_SECRET_KEY` | The same page > Secret keys. Mark it as sensitive |
| `RATE_LIMIT_SALT` | Any long random text. Mark it as sensitive |

Optional: `SITE_URL` (the full address, if it is not the one Vercel shows), `DEPLOY_HOOK_URL` (Settings > Git > Deploy Hooks), `RESEND_API_KEY`, `RESEND_FROM` and `NOTIFY_EMAIL` (an email for every new message), `TURNSTILE_SECRET_KEY`.

After that every push to `main` goes online by itself. The server function runs in Frankfurt (`regions`), next to the database. Vercel's free plan is for non-commercial sites only.

The API also runs on any Node 22 server: `pnpm --filter @room/api build`, then `pnpm --filter @room/api start`.

## Checks
`pnpm typecheck`, `pnpm test`, then `pnpm build` and `pnpm test:e2e`.

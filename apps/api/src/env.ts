export type Env = {
  SUPABASE_URL: string;
  SUPABASE_PUBLISHABLE_KEY: string;
  SUPABASE_SECRET_KEY?: string;
  RATE_LIMIT_SALT?: string;
  DEPLOY_HOOK_URL?: string;
  WEB_ORIGIN?: string;
  RESEND_API_KEY?: string;
  RESEND_FROM?: string;
  NOTIFY_EMAIL?: string;
  TURNSTILE_SECRET_KEY?: string;
};
export function readEnv(e: NodeJS.ProcessEnv = process.env): Env {
  for (const k of ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY']) if (!e[k]) throw new Error(`Missing ${k}`);
  return Object.fromEntries(Object.entries(e).filter(([, v]) => v)) as unknown as Env;
}

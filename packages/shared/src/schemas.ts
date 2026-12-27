import { z } from 'zod';

// The site's security policy forbids eval, so zod must not even test for it.
z.config({ jitless: true });
import { frameSlots, languages, linkKinds, topics } from './site.config.ts';

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use small letters, numbers and hyphens');
const https = z.url({ protocol: /^https$/, error: 'Links must start with https://' });
const status = z.enum(['draft', 'published']);
const path = z.string().max(300).nullable();
const order = z.number().int();

export const linkSchema = z.object({
  kind: z.enum(Object.keys(linkKinds) as [keyof typeof linkKinds, ...(keyof typeof linkKinds)[]]),
  url: https,
});
export const socialSchema = z.object({ label: z.string().min(1).max(40), url: https });
export const cropSchema = z.object({
  x: z.number().min(0).max(1), y: z.number().min(0).max(1),
  w: z.number().positive().max(1), h: z.number().positive().max(1),
});

export const settingsSchema = z.object({
  owner_name: z.string().min(1).max(100),
  owner_role: z.string().min(1).max(200),
  bio: z.string().max(5000),
  place: z.string().max(60),
  room_date: z.string().max(60),
  portrait_path: path,
  portrait_alt: z.string().max(300),
  email: z.email().nullable(),
  whatsapp: z.string().regex(/^\+?[0-9 ]{7,20}$/, 'Use the number with its country code').nullable(),
  socials: z.array(socialSchema).max(12),
  seo_title: z.string().max(120),
  seo_description: z.string().max(300),
  share_image_path: path,
  /** The song a visit starts with. Empty means the first published one. */
  theme_track_id: z.uuid().nullable(),
});

export const ventureSchema = z.object({
  id: z.uuid(), slug, name: z.string().min(1).max(100), role: z.string().max(120),
  summary: z.string().max(300), body: z.string().max(5000),
  services: z.array(z.string().min(1).max(60)).max(20),
  logo_path: path, url: https.nullable(), sort_order: order, status,
});

export const categorySchema = z.object({
  id: z.number().int(), slug, name: z.string(), accent: z.string(), sort_order: order,
});

export const projectSchema = z.object({
  id: z.uuid(), category_id: z.number().int(), venture_id: z.uuid().nullable(), slug,
  title: z.string().min(1).max(120), year_label: z.string().max(30), role: z.string().max(120),
  body: z.string().max(5000), tools: z.array(z.string().min(1).max(40)).max(20),
  cover_path: path, cover_alt: z.string().max(300), video_url: https.nullable(),
  links: z.array(linkSchema).max(3), permission_ok: z.boolean(), sort_order: order, status,
});

export const mediaSchema = z.object({
  id: z.uuid(), project_id: z.uuid(), path: z.string().min(1).max(300),
  alt: z.string().trim().min(1, 'Describe the image').max(300),
  width: z.number().int().positive(), height: z.number().int().positive(), sort_order: order,
});

export const gameSchema = z.object({
  slug, title: z.string().min(1).max(80), tagline: z.string().max(200),
  how_to_play: z.string().max(1000), preview_path: path, playable: z.boolean(),
  sort_order: order, status,
});

export const trackSchema = z.object({
  id: z.uuid(), slug, title: z.string().min(1).max(150), artist: z.string().min(1).max(100),
  language: z.enum(languages), audio_path: z.string().min(1).max(300), cover_path: path,
  duration_s: z.number().int().positive(), rights_ok: z.boolean(), sort_order: order, status,
});

export const frameSchema = z.object({
  slot: z.enum(frameSlots), image_path: path, alt: z.string().max(300), crop: cropSchema,
});

export const messageSchema = z.object({
  id: z.uuid(), name: z.string(), reply_to: z.string(), topic: z.string(), message: z.string(),
  status: z.enum(['new', 'handled', 'archived']), created_at: z.string(),
});

export const contactSchema = z.object({
  name: z.string().trim().min(1, 'Please add your name').max(100),
  reply_to: z.string().trim().min(3, 'Please add an email or phone number').max(200)
    .refine((v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || /^\+?[\d\s()-]{7,}$/.test(v),
      'Please check the email or phone number'),
  topic: z.enum(topics),
  message: z.string().trim().min(10, 'Please write at least 10 characters').max(4000),
  /** Hidden trap field. People leave it empty. */
  website: z.string().max(200).default(''),
});

export const contentSchema = z.object({
  settings: settingsSchema, ventures: z.array(ventureSchema), categories: z.array(categorySchema),
  projects: z.array(projectSchema), games: z.array(gameSchema), tracks: z.array(trackSchema),
  frames: z.array(frameSchema),
});
export const projectDetailSchema = z.object({ project: projectSchema, media: z.array(mediaSchema) });

export type Settings = z.infer<typeof settingsSchema>;
export type Venture = z.infer<typeof ventureSchema>;
export type Category = z.infer<typeof categorySchema>;
export type Project = z.infer<typeof projectSchema>;
export type Media = z.infer<typeof mediaSchema>;
export type Game = z.infer<typeof gameSchema>;
export type Track = z.infer<typeof trackSchema>;
export type Frame = z.infer<typeof frameSchema>;
export type Message = z.infer<typeof messageSchema>;
export type Contact = z.input<typeof contactSchema>;
export type Content = z.infer<typeof contentSchema>;
export type ProjectDetail = z.infer<typeof projectDetailSchema>;

/** What the admin API accepts, per resource. */
export const adminResources = {
  settings: { table: 'site_settings', key: 'id', schema: settingsSchema },
  ventures: { table: 'ventures', key: 'id', schema: ventureSchema.omit({ id: true }) },
  projects: { table: 'projects', key: 'id', schema: projectSchema.omit({ id: true }) },
  media: { table: 'project_media', key: 'id', schema: mediaSchema.omit({ id: true }) },
  games: { table: 'games', key: 'slug', schema: gameSchema },
  tracks: { table: 'tracks', key: 'id', schema: trackSchema.omit({ id: true }) },
  frames: { table: 'room_frames', key: 'slot', schema: frameSchema },
  messages: { table: 'contact_messages', key: 'id', schema: messageSchema.pick({ status: true }) },
} as const;
export type AdminResource = keyof typeof adminResources;

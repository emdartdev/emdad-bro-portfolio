import type { Content, Track } from './schemas.ts';
import { site } from './site.config.ts';

/** Starting content, shown when the API cannot be reached. Mirrors supabase/seed.sql. */
const v = (n: number, slug: string, name: string, role: string, body: string, services: string[]) => ({
  id: `00000000-0000-4000-8000-00000000000${n}`, slug, name, role, summary: body.split('. ')[0]!.replace(/\.?$/, '.'),
  body, services, logo_path: null, url: null, sort_order: n, status: 'published' as const,
});
const g = (n: number, slug: string, title: string, tagline: string, how_to_play: string) => ({
  slug, title, tagline, how_to_play, preview_path: null, playable: true, sort_order: n, status: 'published' as const,
});

/** Emdad's own songs, kept in apps/web/public/music. The last one is the background music. */
const t = (n: number, slug: string, title: string, language: Track['language'], duration_s: number): Track => ({
  id: `00000000-0000-4000-8000-${String(200 + n).padStart(12, '0')}`, slug, title, artist: site.owner.name, language, audio_path: `/music/${slug}.mp3`,
  cover_path: `/music/${slug}-1080.webp`, duration_s, rights_ok: true, sort_order: n, status: 'published',
});

export const fallbackContent: Content = {
  settings: {
    owner_name: site.owner.name,
    owner_role: site.owner.role,
    bio: `I'm ${site.owner.name}, a creative technologist and forward deployed engineer.

I use AI to make things people can see, use and rely on: creative design, video editing, motion graphics, web apps, mobile apps, and software for Windows, macOS and Linux. I also build complex AI automations, and products with AI built into the core.

Today that work runs through five ventures, from a digital agency to an aviation academy.`,
    place: site.room.place, room_date: site.room.date, portrait_path: null, portrait_alt: '',
    email: 'hemdad721@gmail.com', whatsapp: null,
    // The first six become sticky notes on the monitor, in this order.
    socials: [
      { label: 'YouTube', url: 'https://www.youtube.com/@emdart_dev' }, { label: 'Facebook', url: 'https://www.facebook.com/emdart.dev' },
      { label: 'GitHub', url: 'https://github.com/emdartdev' }, { label: 'LinkedIn', url: 'https://www.linkedin.com/in/emdart-dev/' },
      { label: 'SupportKori', url: 'https://www.supportkori.com/emdart_dev' }, { label: 'Buy Me a Coffee', url: 'https://buymeacoffee.com/emdart.dev' },
    ],
    seo_title: `${site.owner.name} | ${site.owner.role}`,
    seo_description: "Step into Emdad's room: a 2002 Dhaka bedroom where the computer runs a portfolio of apps, software, design, video and AI automation.",
    share_image_path: null, theme_track_id: '00000000-0000-4000-8000-000000000216',
  },
  ventures: [
    v(1, 'bipolar-studio', 'Bipolar Studio', 'Founder & Creative Technologist', 'Digital agency for small and medium businesses.', ['Websites', 'Apps', 'Software', 'Digital marketing', 'Graphic design', 'UI/UX', 'AI automation', 'Video editing']),
    v(2, 'ekada-studio', 'Ekada Studio', 'Founder & CEO', 'Software company making web, mobile, Windows, macOS and Linux apps, and browser extensions. Offered free, premium or as SaaS.', ['Web apps', 'Mobile apps', 'Windows', 'macOS', 'Linux', 'Browser extensions']),
    v(3, 'creative-coder', 'Creative Coder', 'Instructor (sole owner)', 'Online academy for tech skills, including AI courses for specific professions.', ['Video editing', 'Motion graphics', 'Graphic design', 'UI/UX', 'Web and software development', 'Building with AI']),
    v(4, 'tiketo-academy', 'Tiketo Academy', 'Co-founder & CTO', 'Online academy for aviation careers: air ticketing, visa processing, GDS and IT skills for aviation professionals. Also sells GDS training simulators for learning Sabre, Galileo and Amadeus workflows.', ['Air ticketing', 'Visa processing', 'GDS', 'IT skills', 'GDS training simulators']),
    v(5, 'tiketo-softwares', 'Tiketo Softwares', 'Co-founder & CTO', 'Everyday software for small and medium travel agencies.', ['Travel agency software']),
  ],
  categories: ([['app-development', 'App Development', '#5fe0d0'], ['web-development', 'Web Development', '#7fa8ff'], ['software-development', 'Software Development', '#ffc94a'], ['design-works', 'Design Works', '#ff7fb0'], ['video-editing', 'Video Editing', '#ff9a6b'], ['ai-automation', 'AI Automation', '#9fe07a']] as const)
    .map(([slug, name, accent], i) => ({ id: i + 1, slug, name, accent, sort_order: i + 1 })),
  projects: [],
  games: [
    g(1, 'emd-theft-auto', 'EMD Theft Auto VI', 'Two thieves, one grandmother, one drowning city.', 'Follow the story of Tara and Joy through ten missions, or take any car and explore the salt city of Nonapur. In English and Bangla.'),
    g(2, 'highway-hungama', 'Highway Hungama', 'Fists, fields and one stubborn tea stall.', 'Race a motorcycle down the highway where punches are allowed. Twelve days of story, or an endless road.'),
    g(3, 'potka-panic', 'Potka Panic', 'Light it, then run around the corner.', 'Stop runaway tin toys with festival crackers. Twelve little mazes, four big toys, and a match with friends.'),
    g(4, 'goli-runner', 'Goli Runner', 'She never hears the end of his sentence.', 'Run through the lanes, the market, the roofs and the river steps of Old Dhaka. Twelve chapters, a race, a new lane every day, and one very tired old man behind you.'),
    g(5, 'blockwright', 'BlockWright', 'Every builder starts with a blueprint.', 'Raise twelve buildings on a new island, block by block, before the rain comes. Then build whatever you like in four worlds.'),
    g(6, 'cube-friends', 'Cube & Friends', 'A shelf of friends and seven pieces of ribbon.', 'Climb, collect, keep the floor, steal the ribbon, jump on the big drum and paint the yard. Twelve chapters, or the old three-round cup.'),
    g(7, 'checkpoint-city', 'Checkpoint City', 'Sunset, sea breeze and twelve jobs before dawn.', 'Drive, ride or walk through a city by the sea. Twelve jobs tell one story: deliveries, races, a quiet shadow, a duel and sirens in the night.'),
    g(8, 'monsoon-nitro', 'Monsoon Nitro', 'Six cars. Wet roads. One blue flame.', 'Twelve nights of racing on six roads, from the sea to the neon rain and the harbour. Drift to fill the nitro, then use it.'),
    g(9, 'rooftop-kings', 'Rooftop Kings', 'Three against three, above the city lights.', 'Ten nights on ten roofs. Pick three fighters and beat every team, or share the keyboard with a friend.'),
    g(10, 'rickshaw-raptors', 'Rickshaw & Raptors', 'Old Dhaka has a gang problem. And a dinosaur problem.', 'Eight streets of Old Dhaka and two car chases. Clear the street, grab what lies around and beat the boss, alone or with a friend on one keyboard.'),
    g(11, 'steel-delta', 'Steel Delta', 'The machines took the river. Take it back.', 'Seven first-person missions against a robot army, from the night port to the steel heart under the river. Aim, reload, throw, and keep moving.'),
    g(12, 'last-island', 'Last Island', 'Twenty-four land. One leaves.', 'Drop from the sky, search the houses, stay inside the circle and be the last one standing. Eight matches, each with its own task.'),
    g(13, 'bamboo-fort', 'Bamboo Fort', 'Build it from bamboo. Hold it like stone.', 'Grow a village on an empty island, train a team, break nine forts along the river and hold out three nights.'),
    g(14, 'golden-paddy', 'Golden Paddy', 'A small farm, a full market day.', 'Twelve chapters through six Bengali seasons. Plant and harvest, feed the animals, cook and fill orders. The farm keeps growing while you are away.'),
  ],
  tracks: [
    t(1, 'emdad-anthem', 'Emdad Anthem', 'Mixed', 264),
    t(2, 'dheu', 'Dheu', 'Bangla', 178),
    t(3, 'rang', 'Rang', 'Bangla', 222),
    t(4, 'vibe-coding-anthem', 'Vibe Coding Anthem', 'English', 184),
    t(5, 'kaam-bolta-hai', 'Kaam Bolta Hai', 'Hindi', 180),
    t(6, 'tum-mere-ho', 'Tum Mere Ho', 'Hindi', 178),
    t(7, 'raat-ka-nasha', 'Raat Ka Nasha', 'Hindi', 165),
    t(8, 'what-if-i-told-you', 'What If I Told You', 'Hindi', 176),
    t(9, 'mood', 'MOOD', 'Mixed', 164),
    t(10, 'senin-hayalin', 'Senin Hayalin', 'Turkish', 216),
    t(11, 'tranquilo-guillao', 'Tranquilo Guillao', 'Spanish', 175),
    t(12, 'apne-dam-te', 'Apne Dam Te', 'Punjabi', 179),
    t(13, 'main-dhongi', 'Main Dhongi', 'Hindi', 180),
    t(14, 'emdart-trap', 'Emdart Trap', 'English', 165),
    t(15, 'ai-slopy-designer-track', 'AI Slopy Designer Track', 'English', 157),
    t(16, 'silent-serenity', 'Silent Serenity', 'Instrumental', 299),
  ],
  frames: [],
};

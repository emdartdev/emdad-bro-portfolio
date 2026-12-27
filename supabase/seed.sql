-- Starting content. Safe to run again: existing rows are left alone.
insert into public.site_settings (id, owner_name, owner_role, bio, place, room_date, seo_title, seo_description) values (
  true, 'Emdad Hossain', 'Creative Technologist & Forward Deployed Engineer',
  E'I''m Emdad Hossain, a creative technologist and forward deployed engineer.\n\nI use AI to make things people can see, use and rely on: creative design, video editing, motion graphics, web apps, mobile apps, and software for Windows, macOS and Linux. I also build complex AI automations, and products with AI built into the core.\n\nToday that work runs through five ventures, from a digital agency to an aviation academy.',
  'Dhaka, Bangladesh', '12 July 2002',
  'Emdad Hossain | Creative Technologist & Forward Deployed Engineer',
  'Step into Emdad''s room: a 2002 Dhaka bedroom where the computer runs a portfolio of apps, software, design, video and AI automation.'
) on conflict (id) do nothing;

insert into public.ventures (slug, name, role, summary, body, services, sort_order, status) values
('bipolar-studio','Bipolar Studio','Founder & Creative Technologist','Digital agency for small and medium businesses.','Digital agency for small and medium businesses.',array['Websites','Apps','Software','Digital marketing','Graphic design','UI/UX','AI automation','Video editing'],1,'published'),
('ekada-studio','Ekada Studio','Founder & CEO','Software company making apps for every screen.','Software company making web, mobile, Windows, macOS and Linux apps, and browser extensions. Offered free, premium or as SaaS.',array['Web apps','Mobile apps','Windows','macOS','Linux','Browser extensions'],2,'published'),
('creative-coder','Creative Coder','Instructor (sole owner)','Online academy for tech skills.','Online academy for tech skills, including AI courses for specific professions.',array['Video editing','Motion graphics','Graphic design','UI/UX','Web and software development','Building with AI'],3,'published'),
('tiketo-academy','Tiketo Academy','Co-founder & CTO','Online academy for aviation careers.','Online academy for aviation careers: air ticketing, visa processing, GDS and IT skills for aviation professionals. Also sells GDS training simulators for learning Sabre, Galileo and Amadeus workflows.',array['Air ticketing','Visa processing','GDS','IT skills','GDS training simulators'],4,'published'),
('tiketo-softwares','Tiketo Softwares','Co-founder & CTO','Everyday software for travel agencies.','Everyday software for small and medium travel agencies.',array['Travel agency software'],5,'published')
on conflict (slug) do nothing;

insert into public.games (slug, title, tagline, how_to_play, playable, sort_order, status) values
('emd-theft-auto','EMD Theft Auto VI','Two thieves, one grandmother, one drowning city.','Follow the story of Tara and Joy through ten missions, or take any car and explore the salt city of Nonapur. In English and Bangla.',true,1,'published'),
('highway-hungama','Highway Hungama','Fists, fields and one stubborn tea stall.','Race a motorcycle down the highway where punches are allowed. Twelve days of story, or an endless road.',true,2,'published'),
('potka-panic','Potka Panic','Light it, then run around the corner.','Stop runaway tin toys with festival crackers. Twelve little mazes, four big toys, and a match with friends.',true,3,'published'),
('goli-runner','Goli Runner','She never hears the end of his sentence.','Run through the lanes, the market, the roofs and the river steps of Old Dhaka. Twelve chapters, a race, a new lane every day, and one very tired old man behind you.',true,4,'published'),
('blockwright','BlockWright','Every builder starts with a blueprint.','Raise twelve buildings on a new island, block by block, before the rain comes. Then build whatever you like in four worlds.',true,5,'published'),
('cube-friends','Cube & Friends','A shelf of friends and seven pieces of ribbon.','Climb, collect, keep the floor, steal the ribbon, jump on the big drum and paint the yard. Twelve chapters, or the old three-round cup.',true,6,'published'),
('checkpoint-city','Checkpoint City','Sunset, sea breeze and twelve jobs before dawn.','Drive, ride or walk through a city by the sea. Twelve jobs tell one story: deliveries, races, a quiet shadow, a duel and sirens in the night.',true,7,'published'),
('monsoon-nitro','Monsoon Nitro','Six cars. Wet roads. One blue flame.','Twelve nights of racing on six roads, from the sea to the neon rain and the harbour. Drift to fill the nitro, then use it.',true,8,'published'),
('rooftop-kings','Rooftop Kings','Three against three, above the city lights.','Ten nights on ten roofs. Pick three fighters and beat every team, or share the keyboard with a friend.',true,9,'published'),
('rickshaw-raptors','Rickshaw & Raptors','Old Dhaka has a gang problem. And a dinosaur problem.','Eight streets of Old Dhaka and two car chases. Clear the street, grab what lies around and beat the boss, alone or with a friend on one keyboard.',true,10,'published'),
('steel-delta','Steel Delta','The machines took the river. Take it back.','Seven first-person missions against a robot army, from the night port to the steel heart under the river. Aim, reload, throw, and keep moving.',true,11,'published'),
('last-island','Last Island','Twenty-four land. One leaves.','Drop from the sky, search the houses, stay inside the circle and be the last one standing. Eight matches, each with its own task.',true,12,'published'),
('bamboo-fort','Bamboo Fort','Build it from bamboo. Hold it like stone.','Grow a village on an empty island, train a team, break nine forts along the river and hold out three nights.',true,13,'published'),
('golden-paddy','Golden Paddy','A small farm, a full market day.','Twelve chapters through six Bengali seasons. Plant and harvest, feed the animals, cook and fill orders. The farm keeps growing while you are away.',true,14,'published')
on conflict (slug) do nothing;

-- Emdad's own songs. Silent Serenity is the background music. Paths starting with / are files in apps/web/public.
insert into public.tracks (id, slug, title, artist, language, audio_path, cover_path, duration_s, rights_ok, sort_order, status) values
('00000000-0000-4000-8000-000000000201','emdad-anthem','Emdad Anthem','Emdad Hossain','Mixed','/music/emdad-anthem.mp3','/music/emdad-anthem-1080.webp',264,true,1,'published'),
('00000000-0000-4000-8000-000000000202','dheu','Dheu','Emdad Hossain','Bangla','/music/dheu.mp3','/music/dheu-1080.webp',178,true,2,'published'),
('00000000-0000-4000-8000-000000000203','rang','Rang','Emdad Hossain','Bangla','/music/rang.mp3','/music/rang-1080.webp',222,true,3,'published'),
('00000000-0000-4000-8000-000000000204','vibe-coding-anthem','Vibe Coding Anthem','Emdad Hossain','English','/music/vibe-coding-anthem.mp3','/music/vibe-coding-anthem-1080.webp',184,true,4,'published'),
('00000000-0000-4000-8000-000000000205','kaam-bolta-hai','Kaam Bolta Hai','Emdad Hossain','Hindi','/music/kaam-bolta-hai.mp3','/music/kaam-bolta-hai-1080.webp',180,true,5,'published'),
('00000000-0000-4000-8000-000000000206','tum-mere-ho','Tum Mere Ho','Emdad Hossain','Hindi','/music/tum-mere-ho.mp3','/music/tum-mere-ho-1080.webp',178,true,6,'published'),
('00000000-0000-4000-8000-000000000207','raat-ka-nasha','Raat Ka Nasha','Emdad Hossain','Hindi','/music/raat-ka-nasha.mp3','/music/raat-ka-nasha-1080.webp',165,true,7,'published'),
('00000000-0000-4000-8000-000000000208','what-if-i-told-you','What If I Told You','Emdad Hossain','Hindi','/music/what-if-i-told-you.mp3','/music/what-if-i-told-you-1080.webp',176,true,8,'published'),
('00000000-0000-4000-8000-000000000209','mood','MOOD','Emdad Hossain','Mixed','/music/mood.mp3','/music/mood-1080.webp',164,true,9,'published'),
('00000000-0000-4000-8000-000000000210','senin-hayalin','Senin Hayalin','Emdad Hossain','Turkish','/music/senin-hayalin.mp3','/music/senin-hayalin-1080.webp',216,true,10,'published'),
('00000000-0000-4000-8000-000000000211','tranquilo-guillao','Tranquilo Guillao','Emdad Hossain','Spanish','/music/tranquilo-guillao.mp3','/music/tranquilo-guillao-1080.webp',175,true,11,'published'),
('00000000-0000-4000-8000-000000000212','apne-dam-te','Apne Dam Te','Emdad Hossain','Punjabi','/music/apne-dam-te.mp3','/music/apne-dam-te-1080.webp',179,true,12,'published'),
('00000000-0000-4000-8000-000000000213','main-dhongi','Main Dhongi','Emdad Hossain','Hindi','/music/main-dhongi.mp3','/music/main-dhongi-1080.webp',180,true,13,'published'),
('00000000-0000-4000-8000-000000000214','emdart-trap','Emdart Trap','Emdad Hossain','English','/music/emdart-trap.mp3','/music/emdart-trap-1080.webp',165,true,14,'published'),
('00000000-0000-4000-8000-000000000215','ai-slopy-designer-track','AI Slopy Designer Track','Emdad Hossain','English','/music/ai-slopy-designer-track.mp3','/music/ai-slopy-designer-track-1080.webp',157,true,15,'published'),
('00000000-0000-4000-8000-000000000216','silent-serenity','Silent Serenity','Emdad Hossain','Instrumental','/music/silent-serenity.mp3','/music/silent-serenity-1080.webp',299,true,16,'published')
on conflict (slug) do nothing;
update public.site_settings set theme_track_id = (select id from public.tracks where slug = 'silent-serenity') where theme_track_id is null;
update public.site_settings set email = 'hemdad721@gmail.com' where email is null;
update public.site_settings set socials = '[{"label":"YouTube","url":"https://www.youtube.com/@emdart_dev"},{"label":"Facebook","url":"https://www.facebook.com/emdart.dev"},{"label":"GitHub","url":"https://github.com/emdartdev"},{"label":"LinkedIn","url":"https://www.linkedin.com/in/emdart-dev/"},{"label":"SupportKori","url":"https://www.supportkori.com/emdart_dev"},{"label":"Buy Me a Coffee","url":"https://buymeacoffee.com/emdart.dev"}]'::jsonb where socials = '[]'::jsonb;

insert into public.room_frames (slot, alt) values
('polaroid',''),('hanging',''),('wall_1',''),('wall_2',''),('wall_3',''),('wall_4','')
on conflict (slot) do nothing;

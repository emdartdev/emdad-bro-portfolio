-- Four new cartridges at the top of the Arcade, and new texts for the ten games that grew. Safe to run twice.
insert into public.games (slug, title, tagline, how_to_play, playable, sort_order, status) values
('emd-theft-auto','EMD Theft Auto VI','Two thieves, one grandmother, one drowning city.','Follow the story of Tara and Joy through ten missions, or take any car and explore the salt city of Nonapur. In English and Bangla.',true,1,'published'),
('highway-hungama','Highway Hungama','Fists, fields and one stubborn tea stall.','Race a motorcycle down the highway where punches are allowed. Twelve days of story, or an endless road.',true,2,'published'),
('potka-panic','Potka Panic','Light it, then run around the corner.','Stop runaway tin toys with festival crackers. Twelve little mazes, four big toys, and a match with friends.',true,3,'published'),
('goli-runner','Goli Runner','She never hears the end of his sentence.','Run through the lanes, the market, the roofs and the river steps of Old Dhaka. Twelve chapters, a race, a new lane every day, and one very tired old man behind you.',true,4,'published')
on conflict (slug) do nothing;

-- The older games move down four places. A game whose place was changed in admin keeps it.
update public.games g set sort_order = v.now_at from (values
('blockwright',1,5),
('cube-friends',2,6),
('checkpoint-city',3,7),
('monsoon-nitro',4,8),
('rooftop-kings',5,9),
('rickshaw-raptors',6,10),
('steel-delta',7,11),
('last-island',8,12),
('bamboo-fort',9,13),
('golden-paddy',10,14)
) as v(slug, was_at, now_at) where g.slug = v.slug and g.sort_order = v.was_at;

-- Texts change only where nobody edited them in admin.
update public.games g set tagline = v.now_line from (values
('cube-friends','Three rounds. Five friends. One cup.','A shelf of friends and seven pieces of ribbon.'),
('checkpoint-city','Sunset, sea breeze and six jobs to finish.','Sunset, sea breeze and twelve jobs before dawn.')
) as v(slug, was_line, now_line) where g.slug = v.slug and g.tagline = v.was_line;
update public.games g set how_to_play = v.now_text from (values
('blockwright','Build freely, or raise a blueprint block by block.','Raise twelve buildings on a new island, block by block, before the rain comes. Then build whatever you like in four worlds.'),
('cube-friends','Climb the Sky Steps, grab coins, and be the last cube standing.','Climb, collect, keep the floor, steal the ribbon, jump on the big drum and paint the yard. Twelve chapters, or the old three-round cup.'),
('checkpoint-city','Drive, ride or walk. Finish races, deliveries and a chase.','Drive, ride or walk through a city by the sea. Twelve jobs tell one story: deliveries, races, a quiet shadow, a duel and sirens in the night.'),
('monsoon-nitro','Race along the sea, through old town rain and over tea hills. Drift to fill the nitro, then use it.','Twelve nights of racing on six roads, from the sea to the neon rain and the harbour. Drift to fill the nitro, then use it.'),
('rooftop-kings','Pick three fighters and beat every team on the rooftops. A friend can join on the same keyboard.','Ten nights on ten roofs. Pick three fighters and beat every team, or share the keyboard with a friend.'),
('rickshaw-raptors','Walk right, clear every street, grab what lies around and beat the boss. Two can play on one keyboard.','Eight streets of Old Dhaka and two car chases. Clear the street, grab what lies around and beat the boss, alone or with a friend on one keyboard.'),
('steel-delta','First-person missions against a robot army. Aim, reload, throw, and keep moving.','Seven first-person missions against a robot army, from the night port to the steel heart under the river. Aim, reload, throw, and keep moving.'),
('last-island','Drop from the sky, search the houses, stay inside the circle and be the last one standing.','Drop from the sky, search the houses, stay inside the circle and be the last one standing. Eight matches, each with its own task.'),
('bamboo-fort','Build and improve your fort, train a team, then raid the forts along the river.','Grow a village on an empty island, train a team, break nine forts along the river and hold out three nights.'),
('golden-paddy','Plant and harvest, feed the animals, cook, and fill orders. The farm keeps growing while you are away.','Twelve chapters through six Bengali seasons. Plant and harvest, feed the animals, cook and fill orders. The farm keeps growing while you are away.')
) as v(slug, was_text, now_text) where g.slug = v.slug and g.how_to_play = v.was_text;

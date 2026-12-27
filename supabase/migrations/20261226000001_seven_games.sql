-- Seven more cartridges for the Arcade. Safe to run twice; edits made in admin are kept.
insert into public.games (slug, title, tagline, how_to_play, playable, sort_order, status) values
('monsoon-nitro','Monsoon Nitro','Six cars. Wet roads. One blue flame.','Race along the sea, through old town rain and over tea hills. Drift to fill the nitro, then use it.',true,4,'published'),
('rooftop-kings','Rooftop Kings','Three against three, above the city lights.','Pick three fighters and beat every team on the rooftops. A friend can join on the same keyboard.',true,5,'published'),
('rickshaw-raptors','Rickshaw & Raptors','Old Dhaka has a gang problem. And a dinosaur problem.','Walk right, clear every street, grab what lies around and beat the boss. Two can play on one keyboard.',true,6,'published'),
('steel-delta','Steel Delta','The machines took the river. Take it back.','First-person missions against a robot army. Aim, reload, throw, and keep moving.',true,7,'published'),
('last-island','Last Island','Twenty-four land. One leaves.','Drop from the sky, search the houses, stay inside the circle and be the last one standing.',true,8,'published'),
('bamboo-fort','Bamboo Fort','Build it from bamboo. Hold it like stone.','Build and improve your fort, train a team, then raid the forts along the river.',true,9,'published'),
('golden-paddy','Golden Paddy','A small farm, a full market day.','Plant and harvest, feed the animals, cook, and fill orders. The farm keeps growing while you are away.',true,10,'published')
on conflict (slug) do nothing;

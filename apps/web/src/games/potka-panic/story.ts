import type { Two } from '../guides.ts';
import type { Chapter } from '../shell/campaign.ts';
import type { HourId } from '../shell/daylight.ts';
import { calls, talk, type Teller } from '../shell/talk.ts';
import type { Good, Rules, Wish } from './sim.ts';

/** Four places of the old town. Each has its own walls, crates and trick. */
export type Place = 'lane' | 'roof' | 'ghat' | 'works';
export type Level = Chapter & Rules & { land: Place; hour: HourId; brief: Two };
export const tellers: Record<string, Teller> = {
  potka: { name: ['Potka', 'পটকা'], face: 'potka', c: '#ff8a3a' }, mithu: { name: ['Mithu', 'মিঠু'], face: 'mithu', c: '#ff5aa8' }, ostad: { name: ['Karim Ostad', 'করিম ওস্তাদ'], face: 'ostad', c: '#ff7a4a' }, dadu: { name: ['Nobab Dadu', 'নবাব দাদু'], face: 'dadu', c: '#ffd45e' },
  moyna: { name: ['Moyna', 'ময়না'], face: 'moyna', c: '#ff8ab8' }, boatman: { name: ['Kashem Majhi', 'কাশেম মাঝি'], face: 'boatman', c: '#5ab8e8' }, voice: { name: ['Karim Ostad', 'করিম ওস্তাদ'], face: 'ostad', c: '#ff7a4a' },
};
export const shouts = calls({ go: ['Light it, then run!', 'জ্বালাও, তারপর দৌড়!'], chain: ['Two with one bang!', 'এক পটকায় দুইটা!'], eat: ['The goat ate it!', 'ছাগলে খেয়ে ফেলেছে!'], gate: ['Quiet at last. The gate is open!', 'এতক্ষণে শান্তি। দরজা খুলেছে!'], hurt: ['Not so close, child!', 'এত কাছে না, বাবা!'], lose: ['Wash your face. Then again.', 'মুখ ধুয়ে নাও। তারপর আবার।'], boss: ['That is a big one. Watch its feet!', 'এটা তো বিরাট। পায়ের দিকে নজর রাখো!'] });
export const goodNames: Record<Good, Two> = { more: ['One more cracker', 'আরও একটা পটকা'], long: ['Longer bang', 'লম্বা বিস্ফোরণ'], fast: ['Faster feet', 'জোরে দৌড়'], kick: ['Kick crackers', 'পটকায় লাথি'], heart: ['Courage', 'সাহস'] };
const bn = (v: number) => String(v).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]!);
const goal = ([k, n]: readonly [Wish, number]): Two => (k === 'time' ? [`Finish in ${n} seconds`, `${bn(n)} সেকেন্ডে শেষ করো`] : k === 'hurt' ? (n ? [`Lose courage ${n === 1 ? 'once' : `${n} times`} at most`, `${bn(n)} বারের বেশি ধাক্কা খেয়ো না`] : ['Never lose courage', 'একবারও ধাক্কা খেয়ো না']) : k === 'chain' ? [`Stop ${n} toys with one bang`, `এক পটকায় ${bn(n)}টা খেলনা থামাও`] : k === 'crates' ? [`Open ${n}% of the crates`, `${bn(n)}% বাক্স খোলো`] : [`Use ${n} crackers at most`, `${bn(n)}টার বেশি পটকা নয়`]);
const level = ({ main, ...d }: Omit<Level, 'goals'> & { main: Two }): Level => ({ ...d, goals: [main, goal(d.wishes[0]), goal(d.wishes[1])] });
const quiet: Two = ['Stop every toy, then take the gate', 'সব খেলনা থামিয়ে দরজা দিয়ে বেরোও'];

export const levels: readonly Level[] = [
  level({
    id: 'spark', name: ['The First Spark', 'প্রথম ফুলকি'], place: ['Toy lane, Chawkbazar', 'চকবাজার, খেলনাপট্টি'], face: 'potka', c: '#ff8a3a', land: 'lane', hour: 'morning', main: quiet, wishes: [['time', 100], ['hurt', 0]], goods: ['long', 'more', 'fast', 'heart'],
    map: ['#######D#######', '#P..:.:.:.:..m#', '#.#:#.#:#.#:#.#', '#.:.:.:.:.:.:.#', '#:#.#:#.#:#.#:#', '#.:.:..m..:.:.#', '#:#.#:#.#:#.#:#', '#.:.:.:.:.:.:.#', '#.#:#.#:#.#:#.#', '#m..:.:.:.:...#', '###############'],
    brief: ['Lay a cracker, step around the corner, and wait for the bang.', 'পটকা রাখো, কোণের আড়ালে সরো, তারপর শব্দের অপেক্ষা।'],
    before: talk('pp-spark-a', [['mithu', 'Potka! I only wanted them to dance at the fair tomorrow!', 'পটকা আপু! আমি শুধু চেয়েছিলাম কাল মেলায় ওরা নাচুক!'], ['potka', 'Mithu. How many toys did you wind up?', 'মিঠু। কয়টা খেলনায় চাবি দিয়েছিস?'], ['mithu', 'All of them. With the big key from the wall.', 'সবগুলো। দেয়ালের ওই বড় চাবিটা দিয়ে।', 1], ['ostad', 'A tin toy stops when its spring gets a fright. And what frightens a spring? A good, honest bang.', 'টিনের খেলনা থামে যখন স্প্রিং ভয় পায়। আর স্প্রিং কিসে ভয় পায়? একটা ভালো, সৎ আওয়াজে।'], ['potka', 'Paper crackers, Ostad. No fire, no harm. Only noise.', 'কাগজের পটকা, ওস্তাদ। আগুন নেই, ক্ষতি নেই। শুধু শব্দ।'], ['ostad', 'The fair opens at sunrise. Go. And never stand in line with your own cracker.', 'ভোরে মেলা শুরু। যাও। আর নিজের পটকার সোজাসুজি কোনোদিন দাঁড়াবে না।']]),
    after: talk('pp-spark-c', [['mithu', 'They are asleep! Look, they are smiling!', 'ঘুমিয়ে গেছে! দেখো, হাসছে!'], ['potka', 'Three down. Where did the others go?', 'তিনটা হলো। বাকিগুলো গেল কোথায়?'], ['mithu', 'Um. I heard something go “ribbit” near the well.', 'ইয়ে। কুয়ার পাশে কী যেন “ঘ্যাঙর” করে উঠল।']]),
  }),
  level({
    id: 'frogs', name: ['Frog Weather', 'ব্যাঙের দিন'], place: ['The old well', 'পুরোনো কুয়ার পাড়'], face: 'mithu', c: '#59c84f', land: 'lane', hour: 'noon', main: quiet, wishes: [['crates', 80], ['time', 110]], goods: ['more', 'long', 'fast', 'heart', 'long'],
    map: ['#######D#######', '#P.:..:.:..:..#', '#.##.#...#.##:#', '#:..:..:..:..:#', '#.#:#.#:#.#:#.#', '#..:..f.f..:..#', '#.#:#.#:#.#:#.#', '#:..:..:..:..:#', '#:##.#...#.##.#', '#..:..:.:..:.m#', '###############'],
    brief: ['Frogs jump over crates and crackers. Catch them when they land.', 'ব্যাঙ বাক্স আর পটকা টপকে যায়। নামার সময় ধরো।'],
    before: talk('pp-frogs-a', [['moyna', 'Your frogs are in my flower baskets! I sell marigolds, not mosquitoes!', 'তোমাদের ব্যাঙ আমার ফুলের ঝুড়িতে! আমি গাঁদা বেচি, মশা না!'], ['potka', 'Sorry, Moyna. Two minutes.', 'সরি ময়না। দুই মিনিট।'], ['mithu', 'They were made by Nobab Dadu. He could make tin laugh, people say.', 'এগুলো নবাব দাদুর বানানো। লোকে বলে, উনি টিনকেও হাসাতে পারতেন।'], ['ostad', 'Hmph. People say many things.', 'হুঁ। লোকে কত কিছুই বলে।']]),
    after: talk('pp-frogs-c', [['mithu', 'Ostad, do you know Nobab Dadu?', 'ওস্তাদ, আপনি নবাব দাদুকে চেনেন?'], ['ostad', 'I knew him. Thirty years ago. Pass me that glue.', 'চিনতাম। তিরিশ বছর আগে। আঠাটা দাও তো।'], ['potka', 'Ostad. The glue is in your hand.', 'ওস্তাদ। আঠা আপনার হাতেই।']]),
  }),
  level({
    id: 'cock', name: ['The Rooster at Dawn', 'ভোরের মোরগ'], place: ['Chawk square', 'চকের মোড়'], face: 'moyna', c: '#e23a2e', land: 'lane', hour: 'dawn', main: ['Stop the great rooster', 'বড় মোরগটাকে থামাও'], wishes: [['hurt', 1], ['time', 110]], goods: ['more', 'long', 'fast', 'heart', 'more', 'long'],
    map: ['#######D#######', '#P....:.:.....#', '#..#.:...:.#..#', '#.:...#.#...:.#', '#...:.....:...#', '#:.#...K...#.:#', '#...:.....:...#', '#.:...#.#...:.#', '#..#.:...:.#..#', '#.....:.:.....#', '###############'],
    brief: ['It crows, then it runs straight. After the wall it is dizzy.', 'আগে ডাকে, তারপর সোজা ছোটে। দেয়ালে ঠেকলে মাথা ঘোরে।'],
    before: talk('pp-cock-a', [['moyna', 'It has been shouting “good morning” since midnight. Nobody in the Chawk has slept.', 'মাঝরাত থেকে “সুপ্রভাত” বলে চিৎকার করছে। চকের কেউ ঘুমায়নি।'], ['mithu', 'That one was the shop sign. It is as big as a rickshaw!', 'ওটা তো দোকানের সাইনবোর্ড ছিল। রিকশার সমান বড়!'], ['potka', 'Then we need more than one bang.', 'তাহলে এক পটকায় হবে না।']]),
    after: talk('pp-cock-c', [['potka', 'There is a letter inside its door. “Tuned by Nobab, painted by Karim.” Karim? Ostad, that is you.', 'ভেতরে একটা চিঠি। “সুর নবাবের, রং করিমের।” করিম? ওস্তাদ, এটা তো আপনি।'], ['ostad', 'We were partners. Until he said a toy must be quiet, and I said a toy must be heard.', 'আমরা পার্টনার ছিলাম। যতদিন না সে বলল খেলনা হবে চুপচাপ, আর আমি বললাম খেলনার আওয়াজ থাকবে।', 1], ['mithu', 'You stopped talking for thirty years. About noise?', 'তিরিশ বছর কথা বন্ধ। আওয়াজ নিয়ে?'], ['ostad', 'It sounded smaller at the time.', 'তখন এত ছোট মনে হয়নি।']]),
  }),
  level({
    id: 'kites', name: ['Kites and Tanks', 'ঘুড়ি আর ট্যাংকি'], place: ['Above Shakhari lane', 'শাঁখারি গলির ছাদ'], face: 'kiter', c: '#3da2d8', land: 'roof', hour: 'gold', main: quiet, wishes: [['hurt', 0], ['laid', 26]], goods: ['more', 'long', 'fast', 'heart', 'long', 'more'],
    map: ['#######D#######', '#P..:.....:..r#', '#.#.#:#o#:#.#.#', '#..:..:o:..:..#', '#:ooo.:.:.ooo:#', '#..:..m.m..:..#', '#:ooo.:.:.ooo:#', '#..:..:o:..:..#', '#.#.#:#o#:#.#.#', '#..:..:o:..:.r#', '###############'],
    brief: ['Nobody can cross a skylight, but a bang flies right over it.', 'ছাদের ফাঁক কেউ পার হতে পারে না, কিন্তু পটকার শব্দ পারে।'],
    before: talk('pp-kites-a', [['potka', 'Two small roosters up here. When they see you in a straight line, they run.', 'এখানে দুইটা ছোট মোরগ। সোজাসুজি দেখলেই ছুটে আসে।'], ['mithu', 'So never be in a straight line!', 'তাহলে সোজাসুজি থাকবই না!'], ['potka', 'In a town built of straight lines. Thanks, Mithu.', 'পুরো পাড়াটাই সোজা লাইনে বানানো। ধন্যবাদ মিঠু।']]),
    after: talk('pp-kites-c', [['mithu', 'From here I can see the old tin works. There is light in the window!', 'এখান থেকে পুরোনো টিনের কারখানা দেখা যায়। জানালায় আলো!'], ['potka', 'Nobody has worked there for years.', 'ওখানে তো বহু বছর কেউ কাজ করে না।']]),
  }),
  level({
    id: 'goat', name: ['The Goat That Ate the Fuse', 'সলতেখোর ছাগল'], place: ['The laundry roof', 'ধোপার ছাদ'], face: 'mithu', c: '#ff8fbf', land: 'roof', hour: 'gold', main: quiet, wishes: [['chain', 2], ['time', 130]], goods: ['more', 'long', 'more', 'fast', 'heart', 'kick', 'long'],
    map: ['#######D#######', '#P.:.:...:.:..#', '#.#.#.#:#.#.#:#', '#:.:..:g:..:.:#', '#.oo.#.:.#.oo.#', '#:..:..:..:..:#', '#.oo.#.:.#.oo.#', '#:.:..:g:..:.:#', '#.#.#.#:#.#.#:#', '#..:.:.r.:.:.m#', '###############'],
    brief: ['A goat eats every cracker it can reach. Give it two at once.', 'ছাগল যে পটকা পায়, খেয়ে ফেলে। একসঙ্গে দুইটা দাও।'],
    before: talk('pp-goat-a', [['mithu', 'It ate a shirt, a sandal and half a kite.', 'একটা শার্ট, একটা চপ্পল আর আধখানা ঘুড়ি খেয়েছে।'], ['potka', 'Tin goats do not eat.', 'টিনের ছাগল খায় না।'], ['mithu', 'Tell the shirt.', 'শার্টটাকে বলো।']]),
    after: talk('pp-goat-c', [['potka', 'Inside the goat: one shirt, one sandal, and a brass key. Half a key.', 'ছাগলের পেটে: একটা শার্ট, একটা চপ্পল, আর একটা পিতলের চাবি। অর্ধেক চাবি।'], ['ostad', 'Give me that. Where did you get that?', 'দাও ওটা। এটা কোথায় পেলে?']]),
  }),
  level({
    id: 'tiger', name: ['The Tiger on the Roof', 'ছাদের বাঘ'], place: ['The highest roof', 'সবচেয়ে উঁচু ছাদ'], face: 'kiter', c: '#ff9a2e', land: 'roof', hour: 'dusk', main: ['Stop the tin tiger', 'টিনের বাঘটাকে থামাও'], wishes: [['hurt', 1], ['crates', 60]], goods: ['more', 'long', 'fast', 'heart', 'more', 'long', 'kick'],
    map: ['#######D#######', '#P..:.....:...#', '#..o..:.:..o..#', '#:...#...#...:#', '#..:...:...:..#', '#....:.T.:....#', '#..:...:...:..#', '#:...#...#...:#', '#..o..:.:..o..#', '#...:.....:...#', '###############'],
    brief: ['Red floor means it will land there. Step away, then strike back.', 'লাল মেঝে মানে ওখানেই নামবে। সরে যাও, তারপর জবাব দাও।'],
    before: talk('pp-tiger-a', [['ostad', 'I painted every stripe on that tiger. Forty-one stripes.', 'ওই বাঘের প্রতিটা ডোরা আমার আঁকা। একচল্লিশটা।'], ['potka', 'Does it have a weak spot?', 'ওর দুর্বল জায়গা কোনটা?'], ['ostad', 'Yes. It believes it can fly. After every jump it needs a moment to remember that it cannot.', 'আছে। ও ভাবে ও উড়তে পারে। প্রতিটা লাফের পর মনে পড়তে একটু সময় লাগে যে পারে না।']]),
    after: talk('pp-tiger-c', [['ostad', 'Two halves of one key. We cut it, he and I. So that nobody could wind Raja alone.', 'এক চাবির দুই ভাগ। আমরাই কেটেছিলাম, সে আর আমি। যেন রাজাকে কেউ একা চাবি দিতে না পারে।'], ['mithu', 'Who is Raja?', 'রাজা কে?'], ['ostad', 'The best thing we ever made. And the last.', 'আমাদের সবচেয়ে ভালো কাজ। আর শেষ কাজ।', 1]]),
  }),
  level({
    id: 'tide', name: ['Low Tide', 'ভাটার সময়'], place: ['Sadarghat, the jute steps', 'সদরঘাট, পাটের ঘাট'], face: 'boatman', c: '#5ab8e8', land: 'ghat', hour: 'dawn', main: quiet, wishes: [['time', 130], ['hurt', 1]], goods: ['more', 'long', 'fast', 'heart', 'long', 'more', 'kick'],
    map: ['#######D#######', '#P..:.~~~.:..t#', '#.#:#.#~#.#:#.#', '#.:..:...:..:.#', '#:#.#:#:#:#.#:#', '#~~.:.:.:.:.~~#', '#:#.#:#:#:#.#:#', '#.:..:...:..:.#', '#.#:#.#~#.#:#.#', '#t..:.~~~.:..m#', '###############'],
    brief: ['A wet fuse does not burn. Tortoises need two bangs.', 'ভেজা সলতে জ্বলে না। কচ্ছপের লাগে দুইটা পটকা।'],
    before: talk('pp-tide-a', [['boatman', 'Two tortoises are blocking the jute steps. I have carried brides and buffaloes, but I do not argue with tortoises.', 'দুইটা কচ্ছপ পাটের ঘাট আটকে রেখেছে। আমি বউ পার করেছি, মহিষ পার করেছি, কিন্তু কচ্ছপের সঙ্গে তর্ক করি না।'], ['potka', 'One bang and they hide. Then they come out angry.', 'এক পটকায় খোলে ঢোকে। তারপর রেগে বেরোয়।'], ['boatman', 'Like my uncle.', 'আমার মামার মতো।']]),
    after: talk('pp-tide-c', [['boatman', 'There is an old man on my boat every evening. He looks at the tin works and says nothing.', 'রোজ সন্ধ্যায় আমার নৌকায় এক বুড়ো বসে। টিনের কারখানার দিকে তাকিয়ে থাকে, কিছু বলে না।'], ['mithu', 'Does he wear golden glasses?', 'চোখে কি সোনালি চশমা?'], ['boatman', 'And he hums. Always the same song.', 'আর গুনগুন করে। সবসময় একই গান।']]),
  }),
  level({
    id: 'sacks', name: ['Sacks and Shadows', 'বস্তা আর ছায়া'], place: ['The jute store', 'পাটের গুদাম'], face: 'boatman', c: '#c8a670', land: 'ghat', hour: 'rain', main: quiet, wishes: [['chain', 2], ['crates', 80]], goods: ['more', 'long', 'fast', 'heart', 'kick', 'long', 'more'],
    map: ['#######D#######', '#P.:..:.:..:..#', '#.#.##.:.##.#:#', '#:..:..b..:..:#', '#.#:#.~~~.#:#.#', '#..:.:~o~:.:..#', '#.#:#.~~~.#:#.#', '#:..:..f..:..:#', '#.#.##.:.##.#:#', '#..:..:.:..:.t#', '###############'],
    brief: ['The robot sees your crackers and follows you. Close its way.', 'রোবট পটকা চেনে আর তোমার পিছু নেয়। ওর পথ আটকাও।'],
    before: talk('pp-sacks-a', [['mithu', 'That robot is looking at me. It is thinking.', 'রোবটটা আমার দিকে তাকিয়ে আছে। ভাবছে।'], ['potka', 'It walks around crackers. So we leave it no way around.', 'ও পটকা এড়িয়ে চলে। তাহলে এড়ানোর রাস্তাই রাখব না।']]),
    after: talk('pp-sacks-c', [['dadu', 'You hold a cracker the way Karim did. Left hand low.', 'তুমি পটকা ধরো করিমের মতো। বাঁ হাত নিচে।'], ['potka', 'You are Nobab Dadu.', 'আপনি নবাব দাদু।'], ['dadu', 'And you are very loud, child. It is almost pleasant.', 'আর তুমি বড্ড আওয়াজ করো, বাবা। শুনতে খারাপ লাগছে না।', 1]]),
  }),
  level({
    id: 'croc', name: ['The Crocodile of the Ghat', 'ঘাটের কুমির'], place: ['Under the pontoon', 'পন্টুনের নিচে'], face: 'dadu', c: '#4fae5a', land: 'ghat', hour: 'dusk', main: ['Stop the tin crocodile', 'টিনের কুমিরটাকে থামাও'], wishes: [['hurt', 1], ['time', 130]], goods: ['more', 'long', 'fast', 'heart', 'more', 'long', 'kick', 'heart'],
    map: ['#######D#######', '#P...:...:....#', '#..#...:...#..#', '#:...~~.~~...:#', '#..:.~...~.:..#', '#.:....C....:.#', '#..:.~...~.:..#', '#:...~~.~~...:#', '#..#...:...#..#', '#....:...:....#', '###############'],
    brief: ['It snaps at everything in front of it. Stay behind, or far away.', 'সামনে যা পায় কামড়ায়। পেছনে থাকো, নয়তো অনেক দূরে।'],
    before: talk('pp-croc-a', [['dadu', 'I built the crocodile for the river fair. It was meant to snap at sweets.', 'কুমিরটা বানিয়েছিলাম নদীর মেলার জন্য। মিষ্টিতে কামড় দেওয়ার কথা ছিল।'], ['mithu', 'I have a sweet!', 'আমার কাছে মিষ্টি আছে!'], ['potka', 'Mithu, put the sweet away.', 'মিঠু, মিষ্টিটা রেখে দে।']]),
    after: talk('pp-croc-c', [['dadu', 'Here. The other half. If Raja is awake, one key alone will not stop him.', 'নাও। বাকি অর্ধেক। রাজা জেগে থাকলে এক চাবিতে থামবে না।'], ['potka', 'It needs both of you.', 'আপনাদের দুজনকেই লাগবে।'], ['dadu', 'Karim will not come.', 'করিম আসবে না।'], ['mithu', 'He said the same about you!', 'উনিও আপনার কথা ঠিক এটাই বলেছেন!']]),
  }),
  level({
    id: 'belt', name: ['The Belt', 'চলন্ত বেল্ট'], place: ['The tin works', 'টিনের কারখানা'], face: 'worker', c: '#2f8f86', land: 'works', hour: 'night', main: quiet, wishes: [['hurt', 1], ['time', 130]], goods: ['more', 'long', 'fast', 'heart', 'kick', 'more', 'long'],
    map: ['#######D#######', '#P..:.:.:.:..b#', '#.#>>>>>>>>v#.#', '#:#^.:.:.:.v#:#', '#..^:#.:.#:v..#', '#:.^.:.m.:.v.:#', '#..^:#.:.#:v..#', '#:#^.:.:.:.v#:#', '#.#^<<<<<<<<#.#', '#m..:.:.:.:..r#', '###############'],
    brief: ['The belt carries you, the toys and your crackers. Send them a present.', 'বেল্টে তুমি, খেলনা, পটকা সবই চলে। ওদের একটা উপহার পাঠাও।'],
    before: talk('pp-belt-a', [['potka', 'The belts are running. Who switched them on?', 'বেল্ট চলছে। চালু করল কে?'], ['mithu', 'The toys did. They are making more toys!', 'খেলনারাই করেছে। ওরা আরও খেলনা বানাচ্ছে!']]),
    after: talk('pp-belt-c', [['mithu', 'I heard a trumpet. Behind the big door.', 'একটা শুঁড়ের ডাক শুনলাম। বড় দরজার ওপাশে।'], ['potka', 'That is Raja. He is not angry, Mithu. He is calling somebody.', 'ওটা রাজা। ও রাগেনি, মিঠু। ও কাউকে ডাকছে।']]),
  }),
  level({
    id: 'crowd', name: ['Everybody Wound Up', 'সবাই একসঙ্গে'], place: ['The painting hall', 'রঙের ঘর'], face: 'ostad', c: '#d8508a', land: 'works', hour: 'night', main: quiet, wishes: [['chain', 3], ['hurt', 2]], goods: ['more', 'long', 'more', 'fast', 'heart', 'kick', 'long', 'more', 'heart'],
    map: ['#######D#######', '#P.:<<<<<<<:.r#', '#.#:#.#:#.#:#.#', '#:..:.g.:..:.:#', '#v#.#:#:#:#.#^#', '#v.:..b.f..:.^#', '#v#.#:#:#:#.#^#', '#:.:..:.t..:.:#', '#.#:#.#:#.#:#.#', '#m.:>>>>>>>:.m#', '###############'],
    brief: ['All of them at once. Let one cracker light the next.', 'সবাই একসঙ্গে। এক পটকা দিয়ে আরেকটা ধরাও।'],
    before: talk('pp-crowd-a', [['ostad', 'I am only here for my paint brushes.', 'আমি শুধু আমার তুলিগুলো নিতে এসেছি।'], ['dadu', 'I am only here for my hat.', 'আমি শুধু আমার টুপিটা নিতে এসেছি।'], ['mithu', 'You are wearing it, Dadu.', 'টুপি তো আপনার মাথায়, দাদু।'], ['potka', 'Good. You are both here. Stay behind me.', 'ভালো। দুজনেই এসেছেন। আমার পেছনে থাকুন।']]),
    after: talk('pp-crowd-c', [['dadu', 'That was a terrible noise.', 'কী ভয়ংকর আওয়াজ।'], ['ostad', 'Thank you.', 'ধন্যবাদ।'], ['dadu', 'You always made the best terrible noise in Dhaka.', 'ঢাকার সেরা ভয়ংকর আওয়াজ তো সবসময় তুমিই করতে।']]),
  }),
  level({
    id: 'raja', name: ['Raja', 'রাজা'], place: ['Behind the big door', 'বড় দরজার ওপাশে'], face: 'dadu', c: '#6f8fb8', land: 'works', hour: 'night', main: ['Stop Raja, the tin elephant', 'টিনের হাতি রাজাকে থামাও'], wishes: [['hurt', 2], ['time', 170]], goods: ['more', 'long', 'fast', 'heart', 'more', 'long', 'kick', 'heart', 'long'],
    map: ['#######D#######', '#P....:.:.....#', '#..:.#...#.:..#', '#....v...v....#', '#.#:.v.:.v.:#.#', '#:..:..E..:..:#', '#.#:.^.:.^.:#.#', '#....^...^....#', '#..:.#...#.:..#', '#.....:.:.....#', '###############'],
    brief: ['When he lifts his trunk, look at the floor. Red means move.', 'শুঁড় তুললেই মেঝে দেখো। লাল মানে সরো।'],
    before: talk('pp-raja-a', [['dadu', 'He has waited for thirty years. We told him we would come back after lunch.', 'তিরিশ বছর ধরে অপেক্ষা করছে। বলে গিয়েছিলাম, দুপুরে খেয়েই ফিরব।'], ['ostad', 'It was a long lunch.', 'খাওয়াটা লম্বা হয়ে গেছে।'], ['potka', 'I will let his spring go. Then you two turn the key. Together!', 'আমি ওর স্প্রিং ছাড়াব। তারপর আপনারা দুজন চাবি ঘোরাবেন। একসঙ্গে!']]),
    after: talk('pp-raja-c', [['ostad', 'On three?', 'তিন বললে?'], ['dadu', 'You always turn on two.', 'তুমি তো সবসময় দুইয়েই ঘোরাও।'], ['ostad', 'Then on two.', 'তাহলে দুইয়ে।'], ['mithu', 'Potka, look! He is dancing!', 'পটকা আপু, দেখো! ও নাচছে!'], ['potka', 'Good morning, Chawkbazar. The fair is open. Mind the elephant.', 'সুপ্রভাত, চকবাজার। মেলা শুরু। হাতি সামলে।', 1]]),
  }),
];
/** The same square for the endless night and for a match with friends. */
export const night: Rules = { map: ['###############', '#..:.:.:.:.:..#', '#.#:#.#:#.#:#.#', '#:.:.:...:.:.:#', '#.#:#.#.#.#:#.#', '#:.:...P...:.:#', '#.#:#.#.#.#:#.#', '#:.:.:...:.:.:#', '#.#:#.#:#.#:#.#', '#..:.:.:.:.:..#', '###############'], fill: 0.7, goods: ['more', 'long', 'fast', 'kick', 'heart', 'more', 'long'], wishes: [['time', 0], ['hurt', 0]], night: true };
export const match: Rules = { map: ['###############', '#P.:.:.:.:.:..#', '#.#:#:#:#:#:#.#', '#:.:.:.:.:.:.:#', '#:#:#.#:#.#:#:#', '#.:.:.:.:.:.:.#', '#:#:#.#:#.#:#:#', '#:.:.:.:.:.:.:#', '#.#:#:#:#:#:#.#', '#..:.:.:.:.:..#', '###############'], fill: 0.8, goods: ['more', 'more', 'more', 'long', 'long', 'long', 'fast', 'fast', 'kick', 'kick', 'heart', 'heart'], wishes: [['time', 0], ['hurt', 0]], rivals: 3 };

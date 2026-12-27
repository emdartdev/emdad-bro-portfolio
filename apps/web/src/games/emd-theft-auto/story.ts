/** The whole story of EMD Theft Auto VI in English and Bangla. Every person, place and company is invented. `scripts/voices.ts` turns these lines into speech. */
export type Two = readonly [en: string, bn: string];
export type Who = 'tara' | 'joy' | 'nanu' | 'bulbul' | 'kaiser' | 'dilruba' | 'sohrab' | 'guard' | 'radio';
export type Mood = 'calm' | 'smile' | 'angry' | 'worry';
export type Line = { id: string; who: Who; mood: Mood; text: Two };
type Raw = readonly [Who, Mood, string, string];
const say = (id: string, l: readonly Raw[]): Line[] => l.map(([who, mood, en, bn], i) => ({ id: `${id}-${i + 1}`, who, mood, text: [en, bn] }));

export const names: Record<Who, Two> = { tara: ['Tara', 'তারা'], joy: ['Joy', 'জয়'], nanu: ['Nanu Rokeya', 'নানু রোকেয়া'], bulbul: ['Bulbul', 'বুলবুল'], kaiser: ['Kaiser Mirza', 'কায়সার মির্জা'], dilruba: ['Inspector Dilruba', 'ইন্সপেক্টর দিলরুবা'], sohrab: ['Hashi', 'হাসি'], guard: ['Guard', 'পাহারাদার'], radio: ['Radio Nona', 'রেডিও নোনা'] };
export const about: Partial<Record<Who, Two>> = {
  tara: ['27. A ferryman\'s daughter. She learned to drive before she learned to queue.', '২৭। মাঝির মেয়ে। লাইনে দাঁড়াতে শেখার আগেই গাড়ি চালাতে শিখেছে।'],
  joy: ['29. Guarded the port for six years. Counted one container too many.', '২৯। ছয় বছর বন্দর পাহারা দিয়েছে। একদিন একটা কনটেইনার বেশি গুনে ফেলল।'],
  nanu: ['74. Sells fuchka in the old town. Hears everything. Forgets nothing.', '৭৪। পুরান শহরে ফুচকা বেচেন। সব শোনেন। কিছুই ভোলেন না।'],
  bulbul: ['19. Runs a radio station from a water tank. Everybody calls it Signal.', '১৯। পানির ট্যাংকের ভেতর থেকে রেডিও চালায়। সবাই ডাকে সিগন্যাল।'],
  kaiser: ['55. Owns the port, the bank and the smile on every poster.', '৫৫। বন্দর তার, ব্যাংক তার, পোস্টারের হাসিটাও তার।'],
  dilruba: ['38. The one police officer in Nonapur who still fills in her own reports.', '৩৮। নোনাপুরের একমাত্র পুলিশ, যে এখনো নিজের রিপোর্ট নিজে লেখে।'],
  sohrab: ['33. Finds jobs for people. Always smiling. Count your fingers after.', '৩৩। লোকজনকে কাজ জুটিয়ে দেয়। সবসময় হাসে। হাত মেলানোর পর আঙুল গুনে নিও।'],
};

export const lines: Record<string, Line[]> = {
  // 1. Last Ferry
  m1a: say('m1a', [
    ['nanu', 'calm', 'In this city, salt gets into everything. The walls. The rice. Even promises.', 'এই শহরে লবণ সবকিছুতে ঢোকে। দেয়ালে, ভাতে, এমনকি কথা দেওয়াতেও।'],
    ['nanu', 'calm', 'That night the last ferry was late. And a girl was waiting for a parcel.', 'সেই রাতে শেষ ফেরিটা দেরি করেছিল। আর ঘাটে একটা মেয়ে একটা পার্সেলের জন্য দাঁড়িয়ে ছিল।'],
    ['joy', 'worry', 'You are Tara? Open the door. Now, please!', 'তুমি তারা? দরজাটা খোলো! এক্ষুনি!'],
    ['tara', 'calm', 'I came for a parcel. Parcels do not shout at me.', 'আমি তো একটা পার্সেল নিতে এসেছি। পার্সেল আমার সঙ্গে চেঁচায় না।'],
    ['joy', 'worry', 'This one does. Those men behind me want it back, in pieces.', 'এই পার্সেলটা চেঁচায়। পেছনের লোকগুলো ওকে টুকরো টুকরো করে ফেরত চায়।'],
    ['tara', 'smile', 'Hashi said easy money. Hashi always says easy money. Get in.', 'হাসি বলেছিল সহজ টাকা। হাসি সবসময় এটাই বলে। ওঠো।'],
  ]),
  m1b: say('m1b', [
    ['joy', 'worry', 'Two cars behind us!', 'পেছনে দুইটা গাড়ি!'],
    ['tara', 'calm', 'I have mirrors. Hold on to something that is not my arm.', 'আমার গাড়িতে আয়না আছে। কিছু একটা ধরে বসো, আমার হাত বাদে।'],
    ['tara', 'smile', 'This is where they learn about old town corners.', 'এবার ওরা পুরান শহরের মোড় চিনবে।'],
    ['joy', 'calm', 'They are gone. You drive like somebody who hates brakes.', 'ওরা নেই। তুমি এমন চালাও, যেন ব্রেকের সঙ্গে তোমার শত্রুতা।'],
    ['tara', 'calm', 'I know a place. The food is good and nobody asks your name.', 'একটা জায়গা চিনি। খাবার ভালো, আর কেউ নাম জিজ্ঞেস করে না।'],
  ]),
  m1c: say('m1c', [
    ['nanu', 'calm', 'You are late. Sit. First eat, then run.', 'দেরি করেছিস। বোস। আগে খা, তারপর পালাবি।'],
    ['tara', 'calm', 'Nanu, this is the parcel. The parcel has a name.', 'নানু, এ-ই পার্সেল। পার্সেলের একটা নামও আছে।'],
    ['joy', 'worry', 'Joy. I guarded the port. I counted the containers and one was wrong. Number 604.', 'আমি জয়। বন্দর পাহারা দিতাম। কনটেইনার গুনতে গিয়ে দেখি একটায় গোলমাল। নম্বর ৬০৪।'],
    ['joy', 'angry', 'I wrote it down. The next morning, they said I stole it.', 'খাতায় লিখে রেখেছিলাম। পরদিন সকালে ওরা বলল, ওটা নাকি আমিই চুরি করেছি।'],
    ['nanu', 'calm', 'Who said?', 'কে বলল?'],
    ['joy', 'angry', 'Kaiser Mirza.', 'কায়সার মির্জা।'],
    ['nanu', 'calm', 'Hm. More chilli for the boy. He will need it.', 'হুম। ছেলেটাকে আরেকটু ঝাল দে। ওর লাগবে।'],
  ]),
  // 2. Borrowed Wheels
  m2a: say('m2a', [
    ['sohrab', 'smile', 'My favourite driver! And her parcel! Look at you, still alive, both of you!', 'আমার প্রিয় ড্রাইভার! সঙ্গে তার পার্সেল! বাহ, দুজনেই বেঁচে আছ দেখি!'],
    ['tara', 'angry', 'You did not say people would shoot at it, Hashi.', 'হাসি, লোকে যে ওটাকে গুলি করবে, সেটা তো বলোনি।'],
    ['sohrab', 'smile', 'And ruin the surprise? Listen. A silver car sleeps in front of the Hotel Sagarika. Kaiser\'s own.', 'সারপ্রাইজটা নষ্ট করব? শোনো। হোটেল সাগরিকার সামনে একটা রুপালি গাড়ি ঘুমায়। খোদ কায়সারের।'],
    ['sohrab', 'smile', 'Bring it to my garage. No scratches. It is a gift for nobody you know.', 'ওটা আমার গ্যারেজে আনো। একটা আঁচড়ও যেন না লাগে। কার জন্য উপহার, সেটা জেনে লাভ নেই।'],
    ['joy', 'calm', 'His own car? He will feel that.', 'তার নিজের গাড়ি? গায়ে লাগবে।'],
    ['tara', 'smile', 'Good. I will take the wheel. You take the feelings.', 'ভালো। স্টিয়ারিং আমার, আর গায়ে লাগাটা তোমার।'],
  ]),
  m2b: say('m2b', [
    ['tara', 'calm', 'There she is. Leather seats. She has never carried a goat in her life.', 'ওই যে। চামড়ার সিট। জীবনে একটা ছাগলও তোলেনি।'],
    ['guard', 'angry', 'Hey! That is Mr. Mirza\'s car! Stop!', 'এই! ওটা মির্জা সাহেবের গাড়ি! থামেন!'],
    ['joy', 'worry', 'Police. Tara, police!', 'পুলিশ। তারা, পুলিশ!'],
    ['tara', 'calm', 'Then we need a new colour. There is a garage under a blue light.', 'তাহলে নতুন রং লাগবে। নীল আলোর নিচে একটা গ্যারেজ আছে।'],
    ['tara', 'smile', 'Silver to green. Even her mother would walk past.', 'রুপালি থেকে সবুজ। ওর নিজের মা-ও এখন চিনবে না।'],
  ]),
  m2c: say('m2c', [
    ['sohrab', 'smile', 'Beautiful! Not one scratch! You two are artists.', 'অপূর্ব! একটা আঁচড়ও নেই! তোমরা তো শিল্পী।'],
    ['joy', 'calm', 'There was a book in the glove box. Names. Numbers. Land.', 'গাড়ির ড্রয়ারে একটা খাতা ছিল। নাম, নম্বর, জমির হিসাব।'],
    ['sohrab', 'worry', 'Books are heavy, my friend. Leave it here.', 'খাতা খুব ভারী জিনিস, বন্ধু। এখানেই রেখে যাও।'],
    ['joy', 'calm', 'I like heavy things.', 'আমার ভারী জিনিস পছন্দ।'],
    ['nanu', 'calm', 'That was the first time I saw Hashi forget to smile. It lasted one second. I counted.', 'সেদিনই প্রথম দেখলাম হাসি হাসতে ভুলে গেছে। মাত্র এক সেকেন্ড। আমি গুনেছি।'],
  ]),
  // 3. The Fuchka Protocol
  m3a: say('m3a', [
    ['nanu', 'calm', 'Forty tea stalls. Forty radios. Every ear in this city belongs to somebody\'s aunt.', 'চল্লিশটা চায়ের দোকান। চল্লিশটা রেডিও। এই শহরের প্রতিটা কান কারও না কারও খালার।'],
    ['joy', 'smile', 'You run a spy network. With tea.', 'আপনি গোয়েন্দা দল চালান। চা দিয়ে।'],
    ['nanu', 'calm', 'I run a snack business. We call it the Fuchka Protocol.', 'আমি নাস্তার ব্যবসা করি। আমরা নাম দিয়েছি ফুচকা প্রোটোকল।'],
    ['nanu', 'calm', 'Kaiser\'s accountant leaves the bazaar now, in a green CNG. Follow him. Not too close. Not too far.', 'কায়সারের হিসাবরক্ষক এখনই বাজার থেকে বেরোবে, সবুজ সিএনজিতে। পিছু নে। বেশি কাছে না, বেশি দূরেও না।'],
    ['tara', 'calm', 'Like a mother at a wedding.', 'বিয়েবাড়িতে মেয়ের মায়ের মতো।'],
  ]),
  m3b: say('m3b', [
    ['radio', 'calm', 'Stall eleven here. He bought two bananas. He is nervous.', 'এগারো নম্বর দোকান থেকে বলছি। দুইটা কলা কিনেছে। লোকটা ঘাবড়ে আছে।'],
    ['radio', 'calm', 'Stall twenty. He turned his head three times. Stay back, girl.', 'বিশ নম্বর দোকান। তিনবার পেছনে তাকিয়েছে। একটু পিছিয়ে থাক, মা।'],
    ['joy', 'calm', 'He is stopping. That is the Salt Bank.', 'থামছে। ওটা তো লবণ ব্যাংক।'],
    ['tara', 'calm', 'A bank that opens its back door at night. How friendly.', 'রাতের বেলা পেছনের দরজা খোলে, এমন ব্যাংক! কী আন্তরিক।'],
  ]),
  m3c: say('m3c', [
    ['joy', 'angry', 'The book has 4,000 names. Every one is a family. Every one signed with a thumb.', 'খাতায় চার হাজার নাম। প্রতিটা নাম একটা পরিবার। প্রতিটা সই বুড়ো আঙুলের।'],
    ['nanu', 'calm', 'Land papers. My father\'s hand is in there somewhere.', 'জমির দলিল। ওর ভেতরে কোথাও আমার বাবার আঙুলের ছাপও আছে।'],
    ['tara', 'calm', 'So where are the papers?', 'তাহলে দলিলগুলো কোথায়?'],
    ['joy', 'calm', 'The key to the answer is in that vault. I know that model. I know its bad habits.', 'উত্তরটা ওই ভল্টের ভেতরে। ওই মডেলটা আমি চিনি। ওর বদভ্যাসগুলোও চিনি।'],
  ]),
  // 4. The Salt Bank
  m4a: say('m4a', [
    ['joy', 'calm', 'A safe is like a shy person. You listen. You do not push.', 'সিন্দুক হলো লাজুক মানুষের মতো। শুনতে হয়। ঠেলাঠেলি করতে নেই।'],
    ['tara', 'smile', 'Is that how you talk to people too?', 'মানুষের সঙ্গেও এভাবেই কথা বলো?'],
    ['joy', 'smile', 'I do not talk to people. That is why I like safes.', 'মানুষের সঙ্গে কথা বলি না। তাই তো সিন্দুক ভালো লাগে।'],
    ['tara', 'calm', 'You go in. I keep the engine warm. If you hear my horn, run.', 'তুমি ভেতরে যাও। আমি ইঞ্জিন গরম রাখি। হর্ন শুনলেই দৌড়।'],
  ]),
  m4b: say('m4b', [
    ['joy', 'calm', 'Click. Click. There you are.', 'ক্লিক। ক্লিক। এই তো, পেয়েছি।'],
    ['joy', 'angry', 'No money in here. Only one receipt. Container 604. Still in the port!', 'ভেতরে কোনো টাকা নেই। শুধু একটা রসিদ। কনটেইনার ৬০৪। এখনো বন্দরেই আছে!'],
    ['guard', 'angry', 'Vault alarm! Close the doors!', 'ভল্টের অ্যালার্ম! দরজা বন্ধ করো!'],
    ['tara', 'worry', 'That was me, the horn. Why are you not running?', 'হর্নটা আমিই দিলাম। দৌড়াচ্ছ না কেন?'],
    ['joy', 'smile', 'I was reading.', 'পড়ছিলাম।'],
  ]),
  m4c: say('m4c', [
    ['kaiser', 'calm', 'Somebody opened my vault and left the money.', 'কেউ একজন আমার ভল্ট খুলেছে, অথচ টাকা ছোঁয়নি।'],
    ['sohrab', 'smile', 'Honest thieves, sir. Very rare.', 'সৎ চোর, স্যার। খুব কম মেলে।'],
    ['kaiser', 'angry', 'Honest people are the expensive kind. Find out what they want.', 'সৎ মানুষের দামই সবচেয়ে বেশি। কী চায়, বের করো।'],
    ['kaiser', 'calm', 'And ask the weather office about the storm. I need it on time.', 'আর আবহাওয়া অফিসে খোঁজ নাও, ঝড়টা কবে আসছে। আমার ওটা সময়মতো দরকার।'],
  ]),
  // 5. Container 604
  m5a: say('m5a', [
    ['joy', 'calm', 'Six years I walked this yard. I know where the light does not reach.', 'ছয় বছর এই ইয়ার্ডে হেঁটেছি। কোথায় আলো পৌঁছায় না, আমি জানি।'],
    ['tara', 'worry', 'And I know where the bullets do. Here. Take this.', 'আর গুলি কোথায় পৌঁছায়, সেটা আমি জানি। ধরো, এটা রাখো।'],
    ['joy', 'calm', 'You are staying outside?', 'তুমি বাইরে থাকছ?'],
    ['tara', 'calm', 'Somebody has to be the good news at the end.', 'শেষে ভালো খবরটা তো কাউকে হতে হবে।'],
  ]),
  m5b: say('m5b', [
    ['guard', 'angry', 'It is him! The one who counts!', 'ওই যে সে! যে শুধু গোনে!'],
    ['joy', 'calm', '601. 602. 603. There. They painted over the number. Badly.', '৬০১। ৬০২। ৬০৩। এই তো। নম্বরের ওপর রং করেছে। তা-ও ঠিকমতো পারেনি।'],
    ['joy', 'worry', 'Tara. It is full of paper. Boxes and boxes. It is everybody\'s home.', 'তারা, পুরোটা কাগজে ভরা। বাক্সের পর বাক্স। এ তো সবার ঘরবাড়ি।'],
    ['tara', 'calm', 'Then we take everybody home. I am bringing the truck.', 'তাহলে সবার ঘর ফিরিয়ে দিই। আমি ট্রাক নিয়ে আসছি।'],
  ]),
  m5c: say('m5c', [
    ['joy', 'angry', 'There is a map with the papers. A new city, drawn right on top of the old town.', 'কাগজের সঙ্গে একটা নকশা ছিল। পুরান শহরের ঠিক ওপরে একটা নতুন শহর আঁকা।'],
    ['tara', 'calm', 'People live there. He cannot build on people.', 'ওখানে মানুষ থাকে। মানুষের ওপর তো দালান তোলা যায় না।'],
    ['joy', 'worry', 'There is a red line on the embankment. And one word. Storm.', 'বাঁধের ওপর একটা লাল দাগ দেওয়া। আর পাশে একটা শব্দ লেখা। ঝড়।'],
    ['nanu', 'angry', 'He will let the sea in. If the land is under water, nobody asks for a paper.', 'ও সাগর ঢুকিয়ে দেবে। জমি পানির নিচে গেলে কেউ আর দলিল চাইবে না।'],
  ]),
  // 6. Sea Without Lights
  m6a: say('m6a', [
    ['nanu', 'calm', 'The papers cannot stay in the city. Char Nona, west of here. My old friend keeps a dry room.', 'কাগজগুলো শহরে রাখা যাবে না। পশ্চিমে চর নোনা। আমার পুরোনো এক বন্ধুর ওখানে একটা শুকনো ঘর আছে।'],
    ['tara', 'calm', 'His boats are out there with searchlights.', 'সাগরে তো ওর নৌকা ঘুরছে, সার্চলাইট নিয়ে।'],
    ['nanu', 'calm', 'So switch yours off. The sea knows the way.', 'তাহলে তোরটা নিভিয়ে দে। সাগর পথ চেনে।'],
    ['tara', 'calm', 'My father used to say that. He never told me where he heard it.', 'বাবা এই কথাটা বলতেন। কার কাছে শুনেছেন, কোনোদিন বলেননি।'],
    ['nanu', 'smile', 'Did he? Go now, girl. The tide does not wait for questions.', 'তাই নাকি? যা মা, যা। জোয়ার প্রশ্নের জন্য দাঁড়িয়ে থাকে না।'],
  ]),
  m6b: say('m6b', [
    ['tara', 'calm', 'Engine low. Lights off. Do not breathe so loudly.', 'ইঞ্জিন আস্তে। বাতি বন্ধ। এত জোরে নিঃশ্বাস নিও না।'],
    ['joy', 'worry', 'I cannot swim.', 'আমি সাঁতার জানি না।'],
    ['tara', 'smile', 'You tell me this now?', 'এখন বলছ এ কথা?'],
    ['joy', 'smile', 'You never asked!', 'তুমি তো জিজ্ঞেস করোনি!'],
  ]),
  m6c: say('m6c', [
    ['tara', 'calm', 'Four thousand homes in a hut. It smells like fish and freedom.', 'একটা কুঁড়েঘরে চার হাজার ঘরবাড়ি। গন্ধটা মাছের, আর মুক্তির।'],
    ['joy', 'calm', 'Look at the wall. There is a photograph. A woman with a black boat.', 'দেয়ালে দেখো। একটা ছবি। কালো নৌকা নিয়ে এক মহিলা।'],
    ['tara', 'calm', 'Kalo Tara. The Black Star. Every ferryman tells that story. Nobody ever caught her.', 'কালো তারা। সব মাঝি এই গল্প বলে। তাকে কেউ কোনোদিন ধরতে পারেনি।'],
    ['joy', 'smile', 'She has your name.', 'তোমার নামে নাম।'],
    ['tara', 'calm', 'No. I have hers.', 'না। আমারটাই ওনার নামে।'],
  ]),
  // 7. Pirate Frequency
  m7a: say('m7a', [
    ['bulbul', 'smile', 'Welcome to Radio Nona! Ninety-one point nothing! We are illegal and we are live!', 'রেডিও নোনায় স্বাগতম! একানব্বই দশমিক কিছু-না! আমরা বেআইনি, আর আমরা লাইভ!'],
    ['tara', 'calm', 'You live in a water tank.', 'তুমি পানির ট্যাংকে থাকো।'],
    ['bulbul', 'smile', 'The echo is free. So, you want to read 4,000 names to the whole city?', 'প্রতিধ্বনিটা ফ্রি। তো, পুরো শহরকে চার হাজার নাম পড়ে শোনাতে চাও?'],
    ['joy', 'calm', 'Every name. So that nobody can say they never existed.', 'প্রতিটা নাম। যাতে কেউ বলতে না পারে ওরা কোনোদিন ছিলই না।'],
    ['bulbul', 'calm', 'Then I need three aerials. Beach hotel, old clock tower, TV hill. Put these boxes on them and tune until it sings.', 'তাহলে তিনটা এরিয়াল লাগবে। সৈকতের হোটেল, পুরোনো ঘড়িঘর, টিভি পাহাড়। এই বাক্সগুলো বসিয়ে টিউন করবে, যতক্ষণ না গান গায়।'],
  ]),
  m7b: say('m7b', [
    ['bulbul', 'smile', 'One is singing! It is a bit flat, but so was my school choir.', 'একটা গাইছে! একটু বেসুরো, তবে আমার স্কুলের কোরাসও এমনই ছিল।'],
    ['bulbul', 'smile', 'Two! My mother can hear me now. That may be a problem.', 'দুইটা! এখন আমার মা শুনতে পাচ্ছে। এটা একটা সমস্যা হতে পারে।'],
    ['bulbul', 'smile', 'Three! Good evening, Nonapur. Please sit down. These names are yours.', 'তিনটা! শুভ সন্ধ্যা, নোনাপুর। একটু বসুন। এই নামগুলো আপনাদের।'],
    ['bulbul', 'worry', 'Oh. The police can hear me too. Run!', 'ওহ। পুলিশও শুনতে পাচ্ছে। পালাও!'],
  ]),
  m7c: say('m7c', [
    ['dilruba', 'calm', 'Do not get up. I am off duty for eleven more minutes.', 'উঠতে হবে না। আমার ডিউটি শুরু হতে আরও এগারো মিনিট বাকি।'],
    ['nanu', 'calm', 'Extra tamarind, Inspector?', 'তেঁতুল বেশি দেব, ইন্সপেক্টর?'],
    ['dilruba', 'calm', 'I heard my grandmother\'s name on an illegal radio tonight. I should write a report.', 'আজ রাতে এক বেআইনি রেডিওতে আমার দাদির নাম শুনলাম। আমার তো রিপোর্ট লেখা উচিত।'],
    ['tara', 'angry', 'Then write it.', 'লিখুন তাহলে।'],
    ['dilruba', 'calm', 'Give me the papers and I will write a better one. In front of a judge.', 'কাগজগুলো আমাকে দাও, আরও ভালো একটা রিপোর্ট লিখব। জজের সামনে।'],
    ['nanu', 'calm', 'Trust is like fuchka, girl. You only know after it breaks.', 'বিশ্বাস হলো ফুচকার মতো, মা। ভাঙার পরেই বোঝা যায় ভেতরে কী ছিল।'],
  ]),
  // 8. Hashi's Smile
  m8a: say('m8a', [
    ['joy', 'angry', 'The hut is empty. All of it. Gone.', 'ঘরটা ফাঁকা। সব কাগজ। কিচ্ছু নেই।'],
    ['tara', 'angry', 'Only four people knew about the island.', 'চরের কথা জানত মাত্র চারজন।'],
    ['sohrab', 'smile', 'Five. You really should not talk in my garage. The walls are thin and I am very poor.', 'পাঁচজন। আমার গ্যারেজে বসে কথা বলা তোমাদের উচিত হয়নি। দেয়াল পাতলা, আর আমি বড্ড গরিব।'],
    ['tara', 'angry', 'We ate at the same table, Hashi.', 'হাসি, আমরা এক টেবিলে খেয়েছি।'],
    ['sohrab', 'smile', 'And I paid! Nobody ever remembers that. Goodbye, my artists!', 'আর বিলটা আমি দিয়েছি! এটা কেউ মনে রাখে না। বিদায়, আমার শিল্পীরা!'],
  ]),
  m8b: say('m8b', [
    ['joy', 'angry', 'He has the papers in the van! Do not lose him!', 'কাগজ ওর গাড়িতেই! ওকে হারাতে দিও না!'],
    ['sohrab', 'smile', 'You are making a mistake! I give discounts!', 'ভুল করছ তোমরা! আমি ছাড় দিই কিন্তু!'],
    ['tara', 'angry', 'I am not chasing him. I am bringing him his bill.', 'আমি ওকে ধাওয়া করছি না। ওর বিলটা দিতে যাচ্ছি।'],
  ]),
  m8c: say('m8c', [
    ['sohrab', 'worry', 'All right. All right! He has half already. The other half is here. Take it.', 'আচ্ছা, আচ্ছা! অর্ধেক কাগজ ওর কাছে চলে গেছে। বাকি অর্ধেক এখানে। নিয়ে যাও।'],
    ['tara', 'angry', 'Why, Hashi?', 'কেন, হাসি?'],
    ['sohrab', 'worry', 'My house is on the wrong side of the embankment too. He promised me the right side.', 'আমার বাড়িটাও বাঁধের ভুল পাশে। ও আমাকে ঠিক পাশটা দেবে বলেছিল।'],
    ['joy', 'calm', 'When?', 'কবে?'],
    ['sohrab', 'worry', 'Before tomorrow night. The storm comes tomorrow night.', 'কাল রাতের আগে। ঝড়টা কাল রাতেই আসছে।'],
    ['nanu', 'calm', 'He was not smiling any more. He looked much younger.', 'সেদিন ও আর হাসছিল না। বয়সটা অনেক কম লাগছিল।'],
  ]),
  // 9. Nanu Drives
  m9a: say('m9a', [
    ['nanu', 'calm', 'Men in black suits. Six at the corner. Nobody orders fuchka in a suit.', 'কালো স্যুট পরা লোক। মোড়ে ছয়জন। স্যুট পরে কেউ ফুচকা খেতে আসে না।'],
    ['tara', 'angry', 'Nanu, go inside.', 'নানু, ভেতরে যান।'],
    ['nanu', 'angry', 'I was inside in 1971. I did not like it.', 'একাত্তরে ভেতরে ছিলাম। ভালো লাগেনি।'],
    ['joy', 'calm', 'Behind the cart! They are coming!', 'গাড়ির আড়ালে! ওরা আসছে!'],
  ]),
  m9b: say('m9b', [
    ['kaiser', 'calm', 'Rokeya apa. You taught me to count boats in the dark.', 'রোকেয়া আপা। অন্ধকারে নৌকা গুনতে আপনিই শিখিয়েছিলেন।'],
    ['nanu', 'angry', 'I taught you to bring them home, Kaiser. All of them.', 'আমি শিখিয়েছিলাম ওদের ঘরে ফেরাতে, কায়সার। সবাইকে।'],
    ['tara', 'worry', 'Kalo Tara. It was you. The black boat was you.', 'কালো তারা। আপনিই! কালো নৌকাটা আপনার ছিল!'],
    ['nanu', 'smile', 'Your father was my best sailor. He asked if he could borrow the name. Now move over. I am driving.', 'তোর বাবা ছিল আমার সেরা মাঝি। নামটা ধার চেয়েছিল। এবার সরে বোস। গাড়ি আমি চালাব।'],
  ]),
  m9c: say('m9c', [
    ['nanu', 'smile', 'Seventy-four years old and still no driving licence.', 'বয়স চুয়াত্তর, এখনো ড্রাইভিং লাইসেন্স নেই।'],
    ['joy', 'worry', 'You have no what?', 'কী নেই?'],
    ['dilruba', 'calm', 'I did not hear that. I heard an engine and a storm. Tell me where he is.', 'ওটা আমি শুনিনি। আমি শুধু ইঞ্জিন আর ঝড়ের শব্দ শুনেছি। ও কোথায় বলো।'],
    ['nanu', 'calm', 'At the sluice gate. With enough powder to move the sea.', 'স্লুইসগেটে। সঙ্গে এত বারুদ যে সাগরও সরিয়ে দেবে।'],
    ['tara', 'calm', 'Then tonight we hold the sea.', 'তাহলে আজ রাতে সাগরকে আমরাই আটকাব।'],
  ]),
  // 10. The Embankment
  m10a: say('m10a', [
    ['radio', 'worry', 'This is Radio Nona. The water is high. If you hear this, go up. Take your neighbour with you.', 'রেডিও নোনা থেকে বলছি। পানি অনেক উঁচুতে। শুনতে পেলে ওপরে উঠে যান। পাশের বাড়ির মানুষটাকেও নিন।'],
    ['tara', 'calm', 'Three charges on the gate. You cut, I cover.', 'গেটে তিনটা বোমা। তুমি তার কাটবে, আমি পাহারা দেব।'],
    ['joy', 'calm', 'And if I cut the wrong one?', 'আর যদি ভুল তার কাটি?'],
    ['tara', 'smile', 'Then I will be very angry with you for one second.', 'তাহলে আমি তোমার ওপর এক সেকেন্ড খুব রাগ করব।'],
  ]),
  m10b: say('m10b', [
    ['joy', 'calm', 'One.', 'এক।'], ['joy', 'calm', 'Two. My hands are shaking. That is normal. That is normal.', 'দুই। হাত কাঁপছে। এটা স্বাভাবিক। এটা স্বাভাবিক।'],
    ['joy', 'smile', 'Three! Tara! The sea stays outside!', 'তিন! তারা! সাগর বাইরেই থাকছে!'],
    ['kaiser', 'angry', 'Do you know what I would have built here? Towers! Light! And you want tin roofs!', 'জানো এখানে আমি কী বানাতাম? টাওয়ার! আলো! আর তোমরা চাও টিনের চাল!'],
    ['nanu', 'calm', 'We want to be asked, Kaiser. That is all anybody wants.', 'আমরা চাই কেউ একবার জিজ্ঞেস করুক, কায়সার। সবাই শুধু এটুকুই চায়।'],
  ]),
  m10c: say('m10c', [
    ['kaiser', 'worry', 'I have a safe with nine crore taka. Let me go, and it is yours.', 'আমার একটা সিন্দুকে নয় কোটি টাকা আছে। আমাকে যেতে দাও, ওটা তোমাদের।'],
    ['dilruba', 'calm', 'Or give him to me, with the papers. It will be slow. It will be right.', 'নাহলে কাগজসহ ওকে আমার হাতে দাও। দেরি হবে। কিন্তু ঠিক হবে।'],
    ['joy', 'calm', 'Tara. You choose.', 'তারা। সিদ্ধান্তটা তোমার।'],
  ]),
  endLaw: say('endLaw', [
    ['nanu', 'calm', 'It took two years. Four thousand people stood in line, and nobody pushed.', 'দুই বছর লেগেছিল। চার হাজার মানুষ লাইনে দাঁড়িয়েছিল, কেউ ধাক্কা দেয়নি।'],
    ['dilruba', 'smile', 'Name?', 'নাম?'],
    ['nanu', 'smile', 'Rokeya Begum. My father signed with his thumb. I will sign with a pen.', 'রোকেয়া বেগম। বাবা আঙুলের ছাপ দিয়েছিলেন। আমি কলমে সই করব।'],
    ['tara', 'smile', 'So what now, parcel?', 'এবার কী, পার্সেল?'],
    ['joy', 'smile', 'I hear the port needs somebody who can count.', 'শুনলাম বন্দরে নাকি গুনতে পারে এমন একজন লোক লাগবে।'],
    ['nanu', 'calm', 'In this city salt gets into everything. That is also why things here do not rot.', 'এই শহরে লবণ সবকিছুতে ঢোকে। আর সেজন্যই এখানে কোনো কিছু পচে না।'],
  ]),
  endSea: say('endSea', [
    ['nanu', 'calm', 'They opened his safe that same night. By morning, every house in the old town had a new roof on order.', 'সেই রাতেই ওরা সিন্দুকটা খুলল। সকালের মধ্যে পুরান শহরের প্রতিটা ঘরের জন্য নতুন চালের ফরমাশ চলে গেল।'],
    ['nanu', 'calm', 'Kaiser left on a small boat. No lights. I hope he remembered how to count.', 'কায়সার চলে গেল ছোট্ট একটা নৌকায়। বাতি ছাড়া। আশা করি গুনতে ভোলেনি।'],
    ['dilruba', 'angry', 'I will find you two. I am very patient.', 'তোমাদের দুজনকে আমি খুঁজে বের করবই। আমার ধৈর্য অনেক।'],
    ['tara', 'smile', 'Bring an appetite, Inspector. Nanu will save you a plate.', 'খিদে নিয়ে আসবেন, ইন্সপেক্টর। নানু এক প্লেট রেখে দেবেন।'],
    ['joy', 'smile', 'I still cannot swim.', 'আমি কিন্তু এখনো সাঁতার জানি না।'],
    ['tara', 'smile', 'Good. Then you have to stay in the boat.', 'ভালো। তাহলে তোমাকে নৌকাতেই থাকতে হবে।'],
  ]),
  // small talk in free time
  chat: say('chat', [
    ['tara', 'calm', 'Sorry! Emergency! I will wash it!', 'সরি! জরুরি দরকার! ধুয়ে ফেরত দেব!'], ['joy', 'calm', 'I am borrowing this. I will write it down.', 'এটা একটু ধার নিচ্ছি। খাতায় লিখে রাখব।'],
    ['tara', 'smile', 'Four stars! Nanu gives five.', 'চার তারা! নানু পাঁচটা দেন।'], ['joy', 'worry', 'I counted that wall. I still hit it.', 'দেয়ালটা গুনেছিলাম। তবু লাগল।'],
    ['nanu', 'smile', 'Eat. Nobody runs well on an empty stomach.', 'খা। খালি পেটে কেউ ভালো দৌড়ায় না।'], ['dilruba', 'calm', 'All units. They are driving badly again.', 'সব ইউনিট শোনো। ওরা আবার বাজেভাবে গাড়ি চালাচ্ছে।'],
  ]),
};
/** The scenes with recorded voices, in English and in Bangla: the opening of every mission, the first meal, the last night and both endings. The others are read. */
export const spokenScenes = ['m1a', 'm1c', 'm2a', 'm3a', 'm4a', 'm5a', 'm6a', 'm7a', 'm8a', 'm9a', 'm10a', 'm10c', 'endLaw', 'endSea'] as const;
export const allLines = (): Line[] => Object.values(lines).flat();
export const lineOf = (id: string): Line | undefined => { const k = id.lastIndexOf('-'); return lines[id.slice(0, k)]?.[Number(id.slice(k + 1)) - 1]; };

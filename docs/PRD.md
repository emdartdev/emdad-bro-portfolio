# PRD: Emdad's Room

Interactive 3D portfolio for Emdad Hossain. Read this first, then `DESIGN.md`, `ARCHITECTURE.md` and `WIREFRAMES.html`.

| | |
|---|---|
| Owner | Emdad Hossain |
| Status | Draft 1, 24 Dec 2026 |
| Builder | Claude Code |
| Stack | React, Node.js, Supabase |
| Reference | https://eduardomonteiro.com/ (studied live on desktop and mobile) |

## 1. What we are building

A visitor lands in a 1990s Dhaka bedroom at dusk. There is a desk, a lamp, a boombox and a beige PC. They can look around, switch the lamp off, play the radio, or sit down at the computer. The computer runs **Emdad OS**, and every section of the portfolio is a program inside it.

It must do three jobs:

1. **Impress**: the first five seconds should make people want to share it.
2. **Prove skill**: the site is itself the strongest project in the portfolio.
3. **Convert**: a client can find a relevant project and contact Emdad in under a minute.

### Audience

| Who | Wants | Must reach within |
|---|---|---|
| Business owner needing software, design or automation | Proof, services, a way to contact | 3 clicks |
| Travel agency owner or aviation student | Tiketo Softwares and Tiketo Academy | 3 clicks |
| Recruiter or collaborator | Role, skills, real work | 2 clicks |
| Friends, followers, students | Games and music | 2 clicks |

## 2. Names

Emdad confirmed the owner name, title, ventures, games and Dhaka setting in writing on 24 Dec 2026. Use them exactly as spelled here. Rows marked Proposed can still change. Keep every name in `packages/shared/src/site.config.ts` and never hard-code them elsewhere.

| Key | Working value | Status |
|---|---|---|
| `owner.name` | Emdad Hossain | Confirmed |
| `owner.role` | Creative Technologist & Forward Deployed Engineer | Confirmed |
| `owner.roleShort` (phones) | Creative Technologist | From the confirmed title |
| `os.name` | Emdad OS | Proposed |
| `room.title` | EMDAD'S ROOM | Proposed |
| `room.place` / `room.date` | DHAKA, BD / 13 APR 1997 | Dhaka confirmed; date proposed (day of Bangladesh's ICC Trophy win) |
| `radio.name` | Emdad FM | From brief |
| `venture.1` | Bipolar Studio | Confirmed |
| `venture.2` | Ekada Studio | Confirmed |
| `venture.3` | Creative Coder | Confirmed |
| `venture.4` | Tiketo Academy | Confirmed |
| `venture.5` | Tiketo Softwares | Confirmed |
| `game.1` | BlockWright | Confirmed |
| `game.2` | Cube & Friends | Confirmed |
| `game.3` | Checkpoint City | Confirmed |
| `game.4` | Monsoon Nitro | Proposed |
| `game.5` | Rooftop Kings | Proposed |
| `game.6` | Rickshaw & Raptors | Proposed |
| `game.7` | Steel Delta | Proposed |
| `game.8` | Last Island | Proposed |
| `game.9` | Bamboo Fort | Proposed |
| `game.10` | Golden Paddy | Proposed |
| `game.11` | EMD Theft Auto VI | Confirmed by Emdad on 26 Dec 2026, knowing that the name leans on a trademark |
| `game.12` | Highway Hungama | Proposed |
| `game.13` | Potka Panic | Proposed |
| `game.14` | Goli Runner | Proposed |

## 3. What we keep from the reference, and what must be ours

**Keep (structure and behaviour):**

- Full-screen room with a HUD: identity top left, sound / fullscreen / help top right, place and date bottom left, five-icon dock bottom centre, view toggle bottom right.
- Three camera levels: Room, Desk, Screen.
- Drag to look around within limits, clickable objects with tooltips, working desk lamp.
- A curved CRT where the whole OS lives, with a persistent bottom bar: OS home, Desk, Room.
- Program Manager home, two-pane Projects, cartridge-style Arcade, radio player, modem-style Contact, Help.
- Full keyboard control.

**Must be original:** all code, room artwork, mesh, posters, icons, copy, music and games. Do not download, trace or ship any file from the reference site. Its posters, toys and football crests are also third-party property. Ours are Emdad's own photos, illustrations and Dhaka objects.

**Deliberately better than the reference:**

| Reference | Ours |
|---|---|
| Projects is one flat list | Six category folders, project galleries, install links |
| Content is a JSON file | Admin dashboard |
| Contact only links to LinkedIn | Working form plus WhatsApp, email and socials |
| Side-by-side panes shrink to tiny text on a phone | Stacked, larger phone layout |
| Everything lives at one URL | Every program, project, song and game has its own link |
| Wall art is painted into the room | Frames can be changed from admin |

## 4. Sections

Priority: **P0** launch blocker, **P1** launch target, **P2** after launch.

### 4.1 Room and Desk (P0)

- First visit opens on Room view. "Desk view" moves closer, and the button then reads "Room view".
- Drag or swipe looks around. The camera stays inside safe limits so the illusion never breaks.
- Clickable objects:

| Object | Action |
|---|---|
| Monitor | Opens Emdad OS |
| Polaroid on the monitor (Emdad's photo) | About me |
| Disk box labelled PROJECTS | Projects |
| Game controller | Arcade |
| Boombox | Plays or pauses Emdad FM |
| Sticky note with phone number | Contact |
| Desk lamp | Load-shedding: the lamp and string lights go out, the neon and CRT stay on |
| Wall frames | Open that photo in the image viewer |
| Tea glass, alarm clock | Small animation and sound (P1) |

- No sound before the visitor's first interaction. The mute choice is remembered.

### 4.2 About me (P0)

Two tabs in one program: **Bio** and **Ventures**.

**Bio** has Emdad's portrait on the left, and name, role, location and scrolling text on the right.

Draft copy, for Emdad to approve:

> I'm Emdad Hossain, a creative technologist and forward deployed engineer.
>
> I use AI to make things people can see, use and rely on: creative design, video editing, motion graphics, web apps, mobile apps, and software for Windows, macOS and Linux. I also build complex AI automations, and products with AI built into the core.
>
> Today that work runs through five ventures, from a digital agency to an aviation academy.

**Ventures** lists these five only. Do not add other businesses. Opening one shows logo, Emdad's role, description, services and a **Visit site** button (new tab).

| Venture | Role | Description to publish |
|---|---|---|
| Bipolar Studio | Founder & Creative Technologist | Digital agency for small and medium businesses. Websites, apps, software, digital marketing, graphic design, UI/UX, AI automation and video editing. |
| Ekada Studio | Founder & CEO | Software company making web, mobile, Windows, macOS and Linux apps, and browser extensions. Offered free, premium or as SaaS. |
| Creative Coder | Instructor (sole owner) | Online academy for tech skills: video editing, motion graphics, graphic design, UI/UX, web and software development, building with AI, and AI courses for specific professions. |
| Tiketo Academy | Co-founder & CTO | Online academy for aviation careers: air ticketing, visa processing, GDS and IT skills for aviation professionals. Also sells GDS training simulators. |
| Tiketo Softwares | Co-founder & CTO | Everyday software for small and medium travel agencies. |

The simulators are for learning Sabre, Galileo and Amadeus workflows. Name those systems in plain text only, with no logos and no suggestion of partnership.

### 4.3 Projects (P0)

Three levels: **folders → project list → project detail**. The folders, in this order:

1. App Development
2. Web Development
3. Software Development
4. Design Works
5. Video Editing
6. AI Automation

Project detail shows title, year, Emdad's role, cover, description, tools, gallery, and up to three labelled buttons: Visit, Install (Play Store, App Store, Windows, macOS, Linux, Chrome) and Watch.

- Gallery images open in a full-resolution viewer with zoom, next, previous and swipe.
- Video projects use a YouTube or Vimeo embed, loaded only after a click.
- A folder with no published project shows "Disk empty. New work is being copied." and never placeholder projects.
- Client work is published only with the client's permission. Admin has a tick box that must be on before publishing.

### 4.4 Arcade (P0 shell, games phased)

Choose a cartridge, see its preview and controls, press PLAY. Games run on this site with no external page.

Every one is an **original game in a familiar genre**. No characters, textures, sounds, maps or logos from any other game, in the game or in its marketing. Fourteen games, in this order (Emdad's choice for the first two):

| # | Game | Kind | Story | Chapters |
|---|---|---|---|---|
| 1 | EMD Theft Auto VI | Open salt city: driving, sailing, shooting, sneaking | Tara and Joy hold the land papers of four thousand families, and the richest man in town wants them back | 10 missions, 2 endings, free roam |
| 2 | Highway Hungama | Motorcycle racing with fists | Badhon rides twelve days to save a tea stall at milestone 47 | 12 days, endless road |
| 3 | Potka Panic | Mazes and paper crackers | Wind-up tin toys run loose the night before the fair | 12 mazes, 4 big toys, a match |
| 4 | Goli Runner | Endless runner | An old man runs after Tuni and never gets to finish his sentence | 12 chapters, race, lane of the day |
| 5 | BlockWright | Voxel building | A village starts again on a new river island | 12 buildings, 4 free worlds |
| 6 | Cube & Friends | Party obstacle game | Fourteen little cubes and a torn ribbon | 12 chapters, 6 kinds of rounds, the old cup |
| 7 | Checkpoint City | City driving | A taxi office gets twelve jobs before dawn | 12 jobs, free drive |
| 8 | Monsoon Nitro | Arcade racing | A cup that a father never won | 12 nights on 6 roads |
| 9 | Rooftop Kings | Fighting, three against three | The lights of the city go out, roof by roof | 10 nights, endless, two players |
| 10 | Rickshaw & Raptors | Side-scrolling brawler | A toy maker brings dinosaurs back | 8 streets, 2 car chases, one or two players |
| 11 | Steel Delta | First-person shooter | Machines hold the river. Robots only, never people | 7 missions |
| 12 | Last Island | Battle royale | A winter game for a lighthouse key | 8 matches, free match |
| 13 | Bamboo Fort | Building and raids | A village drum, and the king who stole it | 12 chapters, 9 forts, 3 nights |
| 14 | Golden Paddy | Farming | A clay jar with a grandfather's letter | 12 chapters in 6 Bengali seasons |

**Rules for every game**

- Starts in under 8 seconds on 10 Mbps, has pause and quit, supports keyboard and touch, shows its guide before play, and stops completely on quit.
- Tells a story in chapters. Each chapter has three goals, worth one star each. A goal once reached stays reached.
- All words are in English and Bangla, and the visitor changes the language at any time. The guide is a storyboard: what it is about, what to do, how, and three tips.
- People, animals and machines are made one by one with free tools (MakeHuman, Blender). Every name, person, place, sound and shape is original. There is no blood.
- Progress stays in the visitor's browser.
- Songs from Emdad FM play softly in every game and step back while somebody speaks. They can be skipped or turned off in the pause menu.

**Voices** (ElevenLabs, ready-made voices, a different one for each character): EMD Theft Auto VI is spoken in English and Bangla. Every other game has short English voices, with its words in both languages; Emdad adds Bangla voices later. All games together may never use more than 10,000 ElevenLabs credits.

**The first three games**, as they were planned: BlockWright is done when a new player finishes the first house within 5 minutes. Cube & Friends has no chat and no typed names. Checkpoint City has no guns, blood or attacks on people, pedestrians always jump clear, and a car never gets stuck for good, because clients will see this site.

### 4.5 Emdad FM (P0)

- Radio player showing title, language and progress, with play/pause, previous, next and power off.
- Station buttons filter by language: All, Bangla, English, Other. They are generated from published songs.
- Music continues while the visitor uses other programs, and pauses when a game starts.
- Song titles can be in Bangla script and must render correctly on the CRT.
- Each track carries an "AI-assisted music by Emdad Hossain" credit.
- Only publish songs when the plan used to make them allows public and commercial use.

### 4.6 Contact (P0)

- Modem-style connection screen (skippable), then a form: name, email or phone, topic, message.
- Topics: Website or app, Software, Design or video, AI automation, Courses, Travel agency software, Something else.
- Direct buttons for WhatsApp, email and social profiles.
- The success message says when to expect a reply, and the message appears in admin.
- If sending fails, the text stays in the form and the WhatsApp and email buttons are offered.

### 4.7 Lite view (P0)

A normal, fast HTML version of all content. It serves visitors without WebGL, people using screen readers, slow connections, and search engines. A "Simple view" link is always available in Help.

## 5. Admin dashboard (P0)

Private, at `/admin`. An ordinary clean dashboard, not a retro one, because it is a daily tool.

| Page | Does |
|---|---|
| Overview | Unread messages, content counts, drafts |
| Projects | Create, edit, reorder, upload gallery, draft or publish |
| Ventures | Edit text, role, logo, services, link, order |
| Arcade | Edit titles, preview and instructions; turn a game on or off |
| Emdad FM | Upload audio and cover, set language, order, publish |
| Room | Change the portrait and wall photos, with a preview and crop per frame |
| Messages | Read, mark as handled, archive, delete |
| Settings | Name, role, bio, place and date, social links, SEO text and share image |

- One admin account at launch, with an authenticator-app code required.
- No public sign-up page.
- A published change appears on the live site within 2 minutes.
- Deleting asks for confirmation and names the item.

## 6. Quality bar

| Area | Target |
|---|---|
| First room picture visible | Under 2.5 s on 4G |
| Room interactive | Under 5 s on 4G |
| Data before room is interactive | 2.5 MB or less |
| Frame rate in room | 60 fps on mid-range laptop, 30 fps or more on mid-range Android |
| Lite view | Lighthouse 95+ for performance, accessibility and SEO |
| Keyboard | Everything outside the games' own play can be used without a mouse |
| Reduced motion | Camera moves become cross-fades; flicker is off |
| Browsers | Latest two versions of Chrome, Edge, Safari and Firefox; Android Chrome; iOS Safari |
| Screens | 360 px wide up to 2560 px |

## 7. Not in version 1

Online multiplayer, comments, visitor accounts, payments, course sales, a blog, and a full Bangla interface. The database leaves room for Bangla text later.

## 8. Build order

Finish and check each stage before starting the next. Each should be its own Claude Code session and pull request.

| # | Stage | Finished when |
|---|---|---|
| 0 | Project setup | Web and API run locally, checks pass, a preview deploy works |
| 1 | Database and API | Migrations, access rules and seed run; tests prove visitors cannot read drafts or messages |
| 2 | Lite view | Every section works as plain HTML with real content |
| 3 | Emdad OS | All programs work on a flat test page, by mouse, touch and keyboard |
| 4 | Room with grey blocks | All three cameras, look limits, hotspots and the CRT work on untextured shapes |
| 5 | Room artwork | Final art, lamp on/off, neon and photo frames, approved by Emdad |
| 6 | Admin | Emdad can add a project, song and room photo without help |
| 7 | BlockWright | Meets its "done when" |
| 8 | Cube & Friends | Meets its "done when" |
| 9 | Checkpoint City | Meets its "done when" |
| 10 | Launch | Quality bar measured on real devices, domain live |

**The site can go live after stage 6.** Unfinished games show a "Coming soon" cartridge. Do not hold the portfolio back for them.

Stage 4 comes before stage 5 on purpose: proving the camera on grey blocks is cheap, and redoing finished art is not.

## 9. What Emdad supplies

| Item | Specification | Needed by |
|---|---|---|
| Portrait | 1200 × 1600 px or larger, face clear | Stage 2 |
| Polaroid photo | Square, fun or casual | Stage 5 |
| Wall photos / illustrations | 4 to 6 files, 2000 px on the long side; own work or permission held | Stage 5 |
| Venture details | Logo (SVG or transparent PNG), site link for each | Stage 2 |
| Projects | Per project: title, category, year, 2 to 4 sentences, 3 to 8 screenshots, links. At least 2 per folder | Stage 2 |
| Songs | MP3, title, language, square cover. At least 5 | Stage 6 |
| Contact details | Public email, WhatsApp number, social links | Stage 2 |
| Domain | Name and access to its DNS settings | Stage 10 |
| Bio | Approve or edit section 4.2 | Stage 2 |

## 10. Risks

| Risk | Plan |
|---|---|
| Room art does not line up between camera angles | One 3D scene is the source for all angles (`ARCHITECTURE.md` section 5). Approve one angle before finishing the rest |
| Scripted 3D looks plain next to a hand-painted reference | Spend the effort on lighting, cloth, wear and clutter; compare side by side at every review; buy or commission one or two hero objects only if needed |
| The games take longer than the whole site | Site launches first; games ship one at a time |
| Weak phones overheat or crash | Quality levels, plus automatic fallback to Lite view |
| Free database plan pauses or runs out of transfer | Limits listed in `ARCHITECTURE.md` section 11 |
| Too similar to the reference | Section 3 is an acceptance test at stage 5 |

## 11. Note on the Tripo prompt

The pasted Tripo prompt was background, not the specification. Two of its rules do not apply: it forbids game controls and scoring, which the Arcade needs, and it describes a scrolling page with a footer, while the reference is a single full-screen room. Generated GLB models are optional and never block a stage.

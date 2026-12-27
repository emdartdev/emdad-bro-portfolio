# DESIGN: Emdad's Room

Visual and interaction rules. Screen layouts are in `WIREFRAMES.html`.

## 1. Direction

**A Dhaka bedroom, 1997, just after rain.** The city is blue and wet outside, the lamp is warm inside, and rickshaw-art colours glow where a Miami room would have palm trees and flamingos.

The camera, layout and flow follow the reference closely. The objects, colours and stories are Emdad's. That difference is what makes it a portfolio and not a copy.

Three principles:

1. **Everything clickable is a real object.** No floating markers or arrows in the room.
2. **One light tells the story.** The desk lamp points at the computer, because that is where the visitor should go.
3. **Retro look, modern manners.** Pixel text and scanlines, but readable, fast and easy to leave.

**Signature moment:** clicking the lamp causes *load-shedding*. Lamp and string lights die with a relay click, the fan slows, and only the neon, the CRT and the city remain.

## 2. The room

### Composition (Room view, 3:2 master frame)

| Zone | Contents |
|---|---|
| Left third | Bed with a nakshi-kantha quilt, two printed cushions, cloth wall hanging above |
| Centre left | Window with wooden shutters and grille: wet rooftops, water tanks, a mosque dome and distant towers at dusk, rain on the glass |
| Centre | Desk with boombox, alarm clock, controller, floppy disks |
| Centre right | Beige PC, the brightest and sharpest object in the frame |
| Right third | Lamp, books, disk box, tea glass, notepad. Four photo frames above |

Keep the bottom 18% dark and quiet, because the dock sits there. On portrait phones the view centres on the PC, so the PC, one frame and part of the window must make a complete picture alone.

### Objects

| Object | Notes |
|---|---|
| Computer | Generic beige tower and CRT, invented brand "EMDAD 486" |
| Neon sign | A doyel (magpie-robin) in pink and teal tube, on the sill |
| Boombox | Two-speaker, level lights move with the music |
| Alarm clock | Red LED showing the visitor's real local time |
| Polaroid | Emdad's photo, taped to the monitor's left edge |
| Sticky notes | Handwritten; one carries the contact hint |
| Tea glass | Small ribbed glass with steam |
| Books | Invented spines: "BANGLA TYPE", "C IN 30 NIGHTS", "GDS FOR HUMANS" |
| Ceiling fan | Seen only as a slow moving shadow |
| String lights | Warm bulbs along the frames |

No real brands, film posters, team crests or cartoon characters anywhere in the room.

### Light

| Source | Colour | Lamp on | Load-shedding |
|---|---|---|---|
| Desk lamp | `#FFB45C` | Key light | Off |
| String lights | `#FFD49A` | Low | Off |
| Window dusk | `#4C6FB3` to `#D9748F` | Fill | Main light |
| Neon doyel | `#FF4F93` + `#38D6C4` | Accent | Stronger |
| CRT | `#7FA8FF` | Accent | Stronger |

Materials are rendered realism with a slightly painted finish: wood grain, aged plastic, folded cloth, dust and small scratches. Bevel every hard edge so it catches light. Nothing is perfectly clean, straight or pure black.

## 3. Colour tokens

```css
:root {
  /* Room and HUD */
  --night: #0c1222;
  --night-glass: rgb(12 18 34 / 0.78);
  --hairline: rgb(255 246 228 / 0.18);
  --cream: #fff6e4;
  --cream-dim: #c9c3b6;

  /* Emdad OS */
  --os-bar: #ede4d0;
  --os-ink: #1b1a33;
  --os-panel: #17203f;
  --os-panel-2: #212c55;
  --os-border: #8fa0d8;
  --os-select: #7a1f4b;
  --os-gold: #ffc94a;
  --os-teal: #5fe0d0;
  --os-pink: #ff7fb0;
  --os-text: #fff6e4;

  /* States */
  --ok: #6fdc8c;
  --error: #ff9a8a;
}
```

- **Gold** marks the selected item and the one main button on a screen.
- **Teal** marks labels and secondary information.
- **Pink** is for artwork, headers and folder accents, never long text.
- Body text on panels must keep a contrast of at least 7:1; all other text at least 4.5:1.

Folder accents: App `#5fe0d0`, Web `#7fa8ff`, Software `#ffc94a`, Design `#ff7fb0`, Video `#ff9a6b`, AI `#9fe07a`.

## 4. Type

| Use | Font | Size |
|---|---|---|
| Room title, OS headings | Pixelify Sans 600 | OS 16 px and 24 px |
| OS body and buttons | VT323 | OS 16 px |
| HUD and Lite view | Rubik 400 / 500 / 600 | 14 to 18 px |
| All Bangla text | Baloo Da 2 500 | Same as neighbour, +10% |
| Handwritten notes | Part of the room render | n/a |

"OS px" means pixels of the virtual screen (section 6). All four fonts are on Google Fonts; self-host them as WOFF2 and subset them.

Bangla joins letters into shapes, so it must be drawn as whole strings. Never draw it character by character, never letter-space it, and never use a pixel font for it. Typewriter effects are English only.

Sentence case everywhere, except the short CRT status lines written in capitals.

## 5. HUD

| Element | Desktop | Phone |
|---|---|---|
| Identity | Top left: 48 px pixel PC, name, role. Opens About | Smaller, with the short role |
| Sound, fullscreen, help | Top right, 52 px circles | Sound and help only, 48 px |
| Place and date | Bottom left, pixel type | Above dock, left |
| Dock | Bottom centre, 5 items, 24 px radius | Full width, 16 px side margin |
| View toggle | Bottom right pill | Above dock, right |

Panels use `--night-glass`, a 1 px `--hairline` and a 16 px blur. The HUD fades out in Screen mode, since the OS has its own bar. Respect phone safe areas.

Dock items: a 48 px pixel icon over a label, in the order About me, Projects, Arcade, Emdad FM, Contact. Hover lifts an icon by 4 px. Draw all icons on one 24 × 24 grid with the same light direction and a 1 px dark outline.

## 6. Emdad OS

### Virtual screen

| | Landscape / tablet | Portrait phone |
|---|---|---|
| Virtual size | 512 × 384 | 320 × 240 |
| Panes | Two side by side | One at a time, with Back |
| Smallest text | 16 OS px | 16 OS px |

The smaller phone size makes the same text about 60% larger. This fixes the reference's weakest point.

Drawn at 3× into a texture so text stays clean, then curved. Glow, scanlines and colour fringing are applied by the screen shader:

| Effect | Strength |
|---|---|
| Curve | 4% at the corners |
| Scanlines | 10% dark, off when a screen row is under 2 device pixels |
| Colour fringe | 0.6 px at the edge, 0 at the centre |
| Flicker | 1.5%, off with reduced motion |
| Glass reflection | Window shape at 5% |

### Frame shared by every program

```
+------------------------------------------------+
| icon  Title                  sound  full  help |  36 px bar
+------------------------------------------------+
|                                                |
|                  program area                  |
|                                                |
+------------------------------------------------+
|  [ Emdad OS ]     [ Desk ]        [ Room ]     |  40 px bar
+------------------------------------------------+
```

Wallpaper: pixel Dhaka skyline at dusk, with rain in two layers.

### Components

| Component | Rule |
|---|---|
| Button | Cream face, dark text, 2 px lower shadow. Pressed: moves down 2 px and shadow disappears |
| Main button | Gold face. One per screen |
| List row | 32 OS px high. Selected: `--os-select`, 3 px gold bar on the left, gold text |
| Scroll area | Visible arrows and thumb; also wheel, swipe, arrow keys, Page Up / Down |
| Tab | Cream when active, `--os-panel-2` otherwise |
| Focus | 2 px teal outline, always visible with keyboard |
| Dialog | One at a time, Esc closes it |

### Program notes

| Program | Character |
|---|---|
| About me | Photo with light dithering, never so much that the face is hard to recognise |
| Projects | Six folders on a 3 × 2 grid. Header takes the folder's accent. Projects are floppy disks |
| Arcade | Cartridges on the left, moving preview on the right |
| Emdad FM | Large title, tuner needle that slides between language stations |
| Contact | Green-black terminal, `CONNECT 2400`, then form |
| Help | Two-column key list |

Full-resolution images, videos, the contact form's text fields and games are shown as normal web elements above the CRT. A texture is the wrong place for typing or for judging design work.

## 7. Motion

| Move | Time | Feel |
|---|---|---|
| Room to Desk | 1.1 s | Smooth ease in and out |
| Desk to Screen | 0.9 s | Slightly faster at the end |
| Leaving Screen | 0.8 s | Smooth |
| Look around | Follows pointer, 0.15 s lag | Soft stop at the limits |
| Idle sway | ±0.4°, 9 s cycle | Stops while dragging |
| Program open | 0.18 s | Steps of 4 frames, not a smooth fade |
| Load-shedding | 0.12 s flicker, then 0.35 s fade | Off with a click sound |

A new choice during a camera move redirects it immediately. Visitors never wait for an animation.

With reduced motion: camera moves become a 0.2 s cross-fade, and sway, flicker, rain and fan shadow stop.

## 8. Sound

| Moment | Sound |
|---|---|
| Room | Rain, distant rickshaw bells, low fan |
| Lamp | Relay click |
| Computer | Fan hum, short key clicks |
| Program open | One soft beep |
| Contact | Original modem-like chirp, under 2 s, skippable |

Nothing plays before the first interaction. Room sound drops to 20% while music plays. Everything is self-made or licensed.

## 9. Responsive

| Width | Layout |
|---|---|
| Under 640 px | Phone HUD, one-pane OS, PC-centred camera |
| 640 to 1023 px | Desktop HUD at 85%, two-pane OS |
| 1024 px and up | Full layout |
| Phone in landscape | HUD labels hide, dock moves to the right edge |

In Screen mode the CRT glass fits the width on portrait and the height on landscape, always showing some monitor casing.

## 10. Lite view and admin

**Lite view** keeps the palette and the pixel headings but uses Rubik for reading, one column up to 720 px, and a static picture of the room at the top. No CRT effects.

**Admin** uses Rubik on a light neutral background, a left menu, tables and plain forms. Pixel styling appears only in the logo.

## 11. Accessibility

- Every OS screen has a matching hidden HTML version with real buttons and headings, kept in sync with what is drawn.
- Keys: `1`-`5` open programs, arrows select or scroll, `Enter` opens, `Esc` goes back, `M` sound, `L` lamp, `?` help. Shortcuts are off while typing or playing.
- Touch targets are at least 44 px on screen, including those drawn on the CRT.
- Photos and gallery images need a text description. Admin will not publish without one.
- Nothing flashes more than three times a second.

## 12. Room art checklist

Approve each step before the next.

1. Grey-block render of all angles, with a dock overlay.
2. One finished Room view, lamp on, rendered in Blender.
3. The same view during load-shedding.
4. Desk and remaining angles matched to it.
5. Test on the 3D shapes at every look limit: no stretched edges, double edges or visible seams.
6. Frames, CRT and polaroid left blank in the art, because the site fills them.
7. Check against PRD section 3: nothing taken from the reference.

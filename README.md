# produceathon

A hackathon for music. Producers, singers, rappers and the "I've never opened a DAW" crowd get 24 hours to make a song, a snippet, or something that has no name yet.

This is the event's website: **Next.js** (App Router) + **React Three Fiber** + **Rapier** physics, every sound synthesized live in the browser, no audio files and no 3D model downloads.

## Run it

You need **Node 20.9 or newer** (`node -v` to check).

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:3000. Other scripts:

| Script              | What it does                                          |
| ------------------- | ----------------------------------------------------- |
| `npm run build`     | Production build into `.next/`                        |
| `npm start`         | Serve the production build (run `build` first)        |
| `npm run typecheck` | TypeScript check without emitting                     |

**Deploying:** import the repo on [Vercel](https://vercel.com/new) and click Deploy. Set `APPLY_WEBHOOK_URL` first if you want to receive applications (see below). Any host that runs Next.js works too.

## A 3D world behind the whole site

One WebGL canvas sits fixed behind every page (`src/world/World.tsx`). Each page section marked with a `data-station="…"` attribute gets its own stop in that world, with its own 3D scene and backdrop colour. It's built from a few layers:

- **The flight.** Every section is a station straight ahead along the path, each a little higher or lower than the last. Scrolling flies the camera from one to the next on a soft glide: the lens widens slightly mid-flight and the backdrop colour slides between sections along a soft edge. The scene you're leaving travels along with you for a moment and folds away into its spot, so you never fly through it; the next one swings in from the outer edge of its side and turns to face you as it lands.
- **The particle field** (`src/world/Field.tsx`, shapes in `shapes.ts`). 32,768 points live on the GPU and take a different shape for every section: a galaxy for the hero, an ocean for the idea, clockwork rings for the schedule, rings of sound spreading across the floor of the listening party, rays of light with falling glitter behind the prizes, a skyline with the CN Tower for the venue, a DNA helix for the team, a bubble for the FAQ and ripples for /apply. Between sections the points flow along a soft arc into the next shape as a light mist. The mouse parts them, sounds you trigger push them out, and they go quiet over the text column (on whichever side it is). Points are capped at a few pixels, so nothing turns into a blurry blob up close.
- **Things you pass** (`src/world/Drifters.tsx`). A handful of pearl and violet shapes per flight. At rest they're out of sight; as you scroll they come out of the haze and slide past on the side where the next section's scene will be, away from its text. On phones only the ones flying close by show.
- **Dust and speed lines.** Fine dust hangs along the whole path, and thin violet streaks appear only while you're moving, longer the faster you scroll.
- **A frosted veil behind the words.** On wide screens each section's text column has a soft, edgeless patch of frosted haze behind it (`backdrop-filter`, feathered with a mask), so the 3D behind the text is blurred and lifted and the words stand clear. It fades out at every edge, so it never reads as a card.
- **Text drifting off.** As each line of text reaches the nav it blurs, fades and lifts away instead of being cut off by the bar (CSS scroll-driven animation, in browsers that support it; off with `prefers-reduced-motion`).

Text and 3D never overlap: on wide screens the text sits in one column and the scene beside it. The sections take turns: text on the left, then text on the right (a section with `.stage--flip`; on the home page that's `<Schedule flip />`, `<Prizes flip />` and `<Team flip />` in `src/views/Home.tsx`), so every scene arrives from a new side. On phones each section has an empty `.stage__art` slot right under its headline, and the world moves that section's scene into the slot so it scrolls with the page.

| Section        | Station (`src/world/stations/`) | What you can do with it                                                                                           |
| -------------- | -------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| **Hero**       | `Studio`                         | Studio gear floating in zero gravity. Grab a piece (it lifts and lights up), steer it around and let go to give it a gentle glide. Tap one to hear it. |
| **The idea**   | `Waves`                          | A field of equaliser bars rolling like the sea. They swell under the mouse and ripple where you click. |
| **Schedule**   | `Dial`                           | A 24-hour clock. The violet arc follows the agenda row you're on; click any hour on the dial to jump the agenda there. |
| **Listening party** | `Turntable`                 | A cream turntable alone under a spotlight in a dark room: a soft beam with slowly drifting shafts and dust turning in it, a pool of light on the floor and a real soft shadow under the deck. Drag the record to spin it. |
| **Prizes**     | `Awards`                         | Three paper-white plinths (grand prize in the middle, craft and genre either side), each with a gold, platinum or violet award record floating above it under its own soft beam, with real soft shadows. Hover a record to lift it, click to spin it. |
| **Venue**      | `VenueStation`                   | A diorama of the floor. Drag to turn it; click a pin (or a zone in the list) to fly in.                           |
| **Team**       | `Portrait`                       | An instant photo of the organizer (click to flip it over for a note on the back) and a guitar you can strum.     |
| **FAQ / 404**  | `Orbs`                           | Liquid metal: blobs that drift and melt into each other (marching cubes). One follows the mouse, so you can pull a drop out of the pool; click for a note. |
| **/apply**     | (none)                           | Kept quiet on purpose: just the particle field, as ripples spreading across the floor under the form.            |

Stations mount as the camera approaches and unmount once it has flown well past, so only one or two are ever drawn. On phones the scenes don't fly: each one, and its particle shape, rides along in its section's slot. With `prefers-reduced-motion` on, the camera jumps quickly between stations and the particles stop drifting and reacting to the mouse.

**Adding a station:** write a component that takes `{ index, near }` (do no per-frame work when `near` is false), register it in `STATIONS` in `World.tsx` with a backdrop colour, and put `data-station="yourname"` on a section, with a `<div className="stage__art" aria-hidden />` slot under its headline for phones. Build it as if the camera were 10 units in front of it; `useSide()` in `src/world/frame.ts` tells you where the scene's spot is on this screen and which side it's on (`dir`: 1 right, -1 left). Multiply any sideways turn or offset by `dir`, so a scene on the left faces the middle too. Don't mirror with a negative scale: that would flip any text drawn on it. Ignore clicks on page UI with `fromUi(e)`.

## The pages

- **Home (`/`)** has everything: hero, about, schedule, the listening party, prizes, venue, team and FAQ. The nav links jump to each section and highlight the one you're on.
- **Apply (`/apply`)** is a plain application form, like any hackathon portal: name, email, and one question, "Why do you like music?" (with a footnote: *I'm just looking for something clever*), capped at 280 characters. It checks the answers as you go once you've tried to send. Afterwards the page shows your application's status and your answer, and it remembers on that device that you applied.
- **404** is "Track not found".

There's no background music: sound only plays when you touch something (tap an instrument in the hero, strum the guitar, poke the FAQ blob), and the scenes react to those sounds.

## Receiving applications

The form posts to `src/app/api/apply/route.ts`, which forwards each application as JSON to `APPLY_WEBHOOK_URL`. Point it at anything that accepts a JSON POST: a Zapier or Make webhook, n8n, a Google Apps Script web app that appends to a Sheet, or your own server.

```bash
APPLY_WEBHOOK_URL=https://hooks.zapier.com/hooks/catch/123/abc
```

Put that in `.env.local` for local testing, and in your host's environment settings (on Vercel: Project → Settings → Environment Variables) for production. Without it, applications are only printed to the terminal in development, and in production the form says applications aren't open yet, so nothing is lost silently.

Each application looks like this:

```json
{ "name": "Sam Rivera", "email": "sam@example.com", "why": "Because it's the only language where being off-key still counts as an accent.", "question": "Why do you like music?", "submittedAt": "2027-01-12T18:04:11.000Z" }
```

The question, its footnote and the length limits live in `src/data/apply.ts`. The server checks answers with that same code.

## Fill in your details

All the copy lives in `src/data/`. Search the project for `TODO` to find every placeholder.

| File                   | What to change                                                                                           |
| ---------------------- | -------------------------------------------------------------------------------------------------------- |
| `src/data/event.ts`    | **Dates** (`dateLabel` is what the site shows), contact email, socials (Instagram and Discord only show in the footer once filled in), `venue.confirmed` |
| `src/data/team.ts`     | Your name, role, a one-line intro, things you've built (with the prize each won), what you ran before, links and the roles you're looking for. The photo is `public/team/jerry.jpg` (about 4:5); it goes on the 3D instant photo |
| `src/data/schedule.ts` | The run sheet (hours are counted from midnight on day 1, so `33` = 9am day 2). The agenda shows a day at a time (Saturday / Sunday tabs), and a meal that starts with something else joins that line ("Beatmaking 101 · Lunch"). |
| `src/data/prizes.ts`   | The six big prize tracks, the craft prizes and the genre prizes. Icons are [lucide](https://lucide.dev/icons) names; add new ones to `ICONS` in `src/sections/Prizes.tsx`. |
| `src/data/apply.ts`    | The one question on the application, its footnote and the length limits                                  |
| `src/data/faq.ts`      | FAQ questions and one-line answers                                                                       |
| `src/data/venue.ts`    | Zone descriptions and the "Good to know" notes (`VENUE_NOTES`)                                           |
| `src/data/about.ts`    | The "The idea" notes, one short line each                                                                |

**House style:** no cards or boxes on the home page. Every section is a headline, then short notes (`ul.notes`, one line each) and a subhead or two. Keep new copy that short. The one exception is the application form, which sits on a sheet of paper like any portal.

## The look

Warm off-white paper, near-black ink and one **violet** signal colour (`#6A4CFF`). Headlines are set in **Geist**, with one word in **Instrument Serif** italic for a bit of personality; small labels use **Geist Mono**. The fonts are self-hosted through fontsource, so there are no requests to Google Fonts.

All the colours, spacing and radii are CSS variables at the top of `src/styles/global.css`. To re-skin the site, change `--accent` there, `VIOLET` in `src/world/frame.ts` and `accent` in `src/three/instruments/palette.ts`. The listening party uses `.section--dark`, which flips the ink colours.

## The physics hero

`src/world/stations/Studio.tsx` puts each instrument in a Rapier rigid body with gravity switched off.

- **Calm by default:** moving the mouse over an object only nudges it softly, with a cooldown, and a spring brings it home.
- **Grab:** pressing on an object lifts it toward you, scales it up a touch and lights it with a violet glow. It follows the pointer on a soft spring and swings a little as you move.
- **Let go:** it keeps a capped share of your hand's speed and glides on low damping, then settles wherever it stops. A tap (no drag) makes it hop and play its sound.
- **Walls:** invisible walls at the edges of the screen keep everything in view, and they resize with the window.
- **Sound:** once you've touched something, hard collisions play a soft hit.
- **Debug:** add `?physics-debug` to the URL to see the collision boxes.

The physics pauses once the camera has flown on to the next section.

## Why the instruments aren't GLB files

The instruments (keyboard, guitar, synth, mic, headphones, speaker, cassette, vinyl) and everything in the other stations are built from three.js primitives and canvas textures. That's on purpose:

- **They're animatable part by part:** keys press, strings wobble, reels spin, tonearms move.
- **They're tiny:** no multi-MB downloads before the page appears.
- **They match each other:** same satin material and palette (`src/three/materials.ts`, `palette.ts`).

**Swapping in GLBs:**
1. Grab a model (CC0 is easiest: [Poly Pizza](https://poly.pizza), [Quaternius](https://quaternius.com), or CC-BY from [Sketchfab](https://sketchfab.com), credited in the footer).
2. Put it in `public/models/`.
3. Load it with drei's `useGLTF` and add it to the `ITEMS` list in `src/world/stations/Studio.tsx`, with a collision box roughly its size:

```tsx
import { useGLTF } from '@react-three/drei'

function Trumpet() {
  const { scene } = useGLTF('/models/trumpet.glb')
  return <primitive object={scene} scale={0.8} />
}
```

## How the audio works

- **`src/audio/engine.ts`:** a Tone.js engine with every voice synthesized (membrane kick, noise snare/hats, FM keys, pluck, mono lead, a "vox" formant synth, and a filtered-noise voice for scratching). It's code-split and only loads on the first click, so it never blocks the page.
- **`src/store/jam.ts`:** the sequencer state behind the engine (tracks, steps, BPM, swing and presets). Nothing on the site starts the beat any more; it's kept so a beat can come back without rewiring the engine.
- **`src/audio/bus.ts`:** every note that plays is broadcast on a tiny event bus, synced to the audio clock. 3D objects subscribe through `usePulse()` (`src/three/usePulse.ts`) to bounce, glow or wobble on specific sounds.

## Project layout

```
src/
  app/              Next.js routes: layout.tsx (fonts, metadata), page.tsx (home), apply/,
                    api/apply/route.ts (receives applications) and not-found.tsx
  views/            The page components those routes render (Home, Apply, NotFound)
  components/       Nav, Footer and SiteShell (the 3D world, nav and footer that stay between pages)
  sections/         Home page sections (hero, about, schedule, listening party, prizes, venue, team, faq)
  world/            The 3D world: World.tsx (flight, bands, lighting), path.ts, Field.tsx +
                    shapes.ts (particles), Drifters.tsx, store.ts, frame.ts
  world/stations/   One scene per section
  world/parts/      Pieces shared by stations: turntable deck, record, light cone, venue diorama
  three/            Shared 3D helpers: materials, canvas textures, sound pulse
  three/instruments/  The procedural instruments and their palette
  audio/            Tone.js engine, sound list, trigger bus
  store/            The sequencer store (zustand)
  data/             All the copy: edit these
  styles/           Theme tokens and utility classes
```

## Notes

- **Physics warning:** the console warning "using deprecated parameters for the initialization function" comes from Rapier's WASM loader inside `@react-three/rapier`. It's harmless.
- **Server rendering:** pages are prerendered to HTML at build time, so the text is there for search engines and link previews. The 3D world and audio only start in the browser.
- **Console notices you can ignore:** "was preloaded using link preload but not used" is Next prefetching linked pages so they open instantly; "THREE.Clock: This module has been deprecated" comes from inside React Three Fiber.
- **`AGENTS.md`:** Next writes this note for AI coding tools on every `next dev`. It's safe to leave alone.
- **React version:** React is pinned to `~19.3` because `@react-three/fiber` 9.8 declares a peer range below 19.4.

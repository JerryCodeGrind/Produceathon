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

**Deploying:** import the repo on [Vercel](https://vercel.com/new) and click Deploy; there's nothing to configure. Every page is prerendered to static HTML, so any host that runs Next.js works too.

## What's on the site

| Where          | What it is                                                                                                                                                                                  |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Hero**       | Studio gear floating in zero gravity. Grab it, throw it, knock pieces into each other; they bounce off and drift back home. Tap one to hear it; the vinyl starts the site-wide beat.         |
| **The idea**   | The pitch as a short tracklist.                                                                                                                                                              |
| **Schedule**   | The weekend as a DAW arrangement view. Drag the playhead, click a clip for details, or press play and watch it roll.                                                                         |
| **Jam room**   | A working step sequencer. Drag sounds onto tracks, drop your own `.wav`, paint steps, mute/solo, change BPM and swing, share a link to your beat, or bounce it to an audio file.             |
| **Categories** | The six prize categories.                                                                                                                                                                    |
| **FAQ**        | The usual questions, as an accordion.                                                                                                                                                        |
| **/venue**     | A 3D diorama of the floor at Shopify Toronto: main stage, producer pods, vocal booths, lounge, fuel bar. Tap a pin and the camera flies there.                                               |
| **/team**      | Short one-pager: who's behind it, how they got here, songs.                                                                                                                                  |
| **/apply**     | Build a "producer pass" on a physics lanyard you can fling around, download it, then continue to the real application form.                                                                 |
| **404**        | Track not found.                                                                                                                                                                             |

The beat started anywhere keeps playing across pages. The 3D scenes react to it: the speaker cone pumps, guitar strings vibrate on plucks, the people in the venue bob their heads, and the orange dot after the hero title pulses on the kick.

## Fill in your details

All the copy lives in `src/data/`. Search the project for `TODO` to find every placeholder.

| File                   | What to change                                                                                           |
| ---------------------- | -------------------------------------------------------------------------------------------------------- |
| `src/data/event.ts`    | **Dates** (`dateLabel` is what the site shows), `applyUrl` (your Google Form / Tally / Luma), contact email, socials, `venue.confirmed` |
| `src/data/team.ts`     | Your name, role, bio, photo (drop it in `public/` and set `photo: '/me.jpg'`), links, history, songs    |
| `src/data/schedule.ts` | The run sheet (hours are counted from midnight on day 1, so `33` = 9am day 2)                            |
| `src/data/prizes.ts`   | Prize categories                                                                                         |
| `src/data/faq.ts`      | FAQ answers                                                                                              |
| `src/data/venue.ts`    | Zone descriptions and the getting-there / accessibility cards                                            |
| `src/data/about.ts`    | The "The idea" tracklist pitch                                                                           |

**Songs on the team page:** give a song a `url` to link it, or an `embed` (a Spotify / SoundCloud / YouTube embed URL) to show a player instead of the cover card.

## The look

One theme across every page: warm off-white paper, near-black ink, and a single orange accent. Headlines are set in **Geist**, with one word in **Instrument Serif** italic for a bit of personality; small labels use **Geist Mono**. The fonts are self-hosted through fontsource, so there are no requests to Google Fonts.

All the colours, spacing and radii are CSS variables at the top of `src/styles/global.css`. Change `--accent` there (and `accent` in `src/three/instruments/palette.ts` for the 3D gear) to re-skin the whole site. The jam room is the one dark surface, styled like a piece of hardware sitting on the page.

## The physics hero

`src/sections/HeroScene.tsx` puts each instrument in a Rapier rigid body with gravity switched off.

- **Springs, not keyframes:** every body is pulled back to its home spot by a soft spring and drifts a little while idle. Push one far enough and it settles somewhere new instead.
- **Drag and throw:** pressing on an object grabs it and steers it toward the pointer, so it still collides with everything on the way. Let go mid-swipe and it keeps that velocity.
- **Flick:** sweeping the cursor quickly across an object knocks it without clicking.
- **Walls:** invisible walls at the edges of the screen keep everything in view, and they resize with the window.
- **Sound:** once you've touched something, hard collisions play a soft hit.
- **Mobile:** fewer objects, pushed above and below the text. Vertical swipes still scroll the page.
- **Debug:** add `?physics-debug` to the URL to see the collision boxes.

The physics and rendering pause when the hero scrolls out of view.

## Why the instruments aren't GLB files

The instruments (keyboard, guitar, synth, mic, headphones, speaker, cassette, vinyl) are built from three.js primitives in `src/three/instruments/`. That's on purpose:

- **They're animatable part by part:** keys press, strings wobble, reels spin, the synth's screen shows a live spectrum. A single baked GLB can't do that without rigging.
- **They're tiny:** no multi-MB downloads before the hero appears.
- **They match each other:** same satin material and palette (`src/three/materials.ts`, `palette.ts`).

**Swapping in GLBs:**
1. Grab a model (CC0 is easiest: [Poly Pizza](https://poly.pizza), [Quaternius](https://quaternius.com), or CC-BY from [Sketchfab](https://sketchfab.com), credited in the footer).
2. Put it in `public/models/`.
3. Load it with drei's `useGLTF` and add it to the `ITEMS` list in `src/sections/HeroScene.tsx`, with a collision box roughly its size:

```tsx
import { useGLTF } from '@react-three/drei'

function Trumpet() {
  const { scene } = useGLTF('/models/trumpet.glb')
  return <primitive object={scene} scale={0.8} />
}
```

## How the audio works

- **`src/audio/engine.ts`:** a Tone.js engine with every voice synthesized (membrane kick, noise snare/hats, FM keys, pluck, mono lead, a "vox" formant synth). It's code-split and only loads on the first click, so it never blocks the page.
- **`src/store/jam.ts`:** the sequencer state (zustand): tracks, steps, BPM, swing, presets, share-link encoding (`#beat=...`).
- **`src/audio/bus.ts`:** every note that plays is broadcast on a tiny event bus, synced to the audio clock. 3D objects subscribe through `usePulse()` (`src/three/usePulse.ts`) to bounce, glow or wobble on specific sounds.
- **Custom samples:** dropped files are decoded locally and never uploaded anywhere. Clips are trimmed to 1.6 s.

## Project layout

```
src/
  app/          Next.js routes: layout.tsx (fonts, metadata, nav/footer), page.tsx (home),
                venue/, team/, apply/ and not-found.tsx. Page titles live here.
  views/        The page components those routes render (Home, Venue, Team, Apply, NotFound)
  components/   Nav, Footer and SiteShell (the parts that stay between pages)
  sections/     Home page sections (hero + physics scene, about, schedule, jam, prizes, faq)
  sections/jam/ Sequencer UI: transport, sound browser, channel rack
  three/        Shared 3D: MouseParallax, materials, LazyCanvas, hooks
  three/instruments/  The procedural instruments and their palette
  venue/        The venue diorama
  apply/        Producer pass drawing + Rapier lanyard
  audio/        Tone.js engine, sound list, trigger bus
  store/        The jam sequencer store (zustand)
  data/         All the copy: edit these
  styles/       Theme tokens and utility classes
```

## Notes

- **Performance:** each 3D canvas only mounts when it scrolls near the viewport, and pauses rendering when off-screen. With `prefers-reduced-motion` on, the hero parallax and the scroll reveals are switched off.
- **Mouse parallax:** `src/three/MouseParallax.tsx` is your component, adapted. The mouse is kept in a ref instead of state so it doesn't re-render, damping is frame-rate independent, and it takes a `target` to orbit around.
- **Physics warning:** the console warning "using deprecated parameters for the initialization function" comes from Rapier's WASM loader inside `@react-three/rapier`. It's harmless.
- **Server rendering:** pages are prerendered to HTML at build time, so the text is there for search engines and link previews. The 3D scenes and audio only start in the browser.
- **Console notices you can ignore:** "was preloaded using link preload but not used" is Next prefetching the pages linked in the nav so they open instantly.
- **`AGENTS.md`:** Next writes this note for AI coding tools on every `next dev`. It's safe to leave alone.
- **React version:** React is pinned to `~19.3` because `@react-three/fiber` 9.8 declares a peer range below 19.4.

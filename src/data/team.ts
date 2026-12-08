/**
 * ─────────────────────────────────────────────────────────────
 *  TEAM PAGE: replace the placeholders below with your real info.
 *  Drop a photo at /public/team/me.jpg and set `photo` to '/team/me.jpg'.
 * ─────────────────────────────────────────────────────────────
 */
export const ME = {
  name: 'Jerry', // TODO: your name
  role: 'Founder · Organizer · Producer-in-progress',
  photo: '', // e.g. '/team/me.jpg'; leave empty to show initials on the record
  location: 'Toronto',
  intro: [
    "I've spent the last few years in hackathon land, first as a hacker pulling all-nighters and then as an organizer running events of my own.",
    'Somewhere along the way I fell hard for music production. What I loved about hackathons (a room full of people building something from nothing, fast) turns out to be exactly how great songs get made.',
    'Produceathon is me smashing those two worlds together.',
  ],
  links: [
    { label: 'Instagram', url: 'https://instagram.com/' }, // TODO
    { label: 'SoundCloud', url: 'https://soundcloud.com/' }, // TODO
    { label: 'Spotify', url: 'https://open.spotify.com/' }, // TODO
    { label: 'GitHub', url: 'https://github.com/' }, // TODO
  ],
}

/** "Track record": short and sweet. TODO: swap in your real events, years and links. */
export const HISTORY = [
  { tag: 'Ch. 1', title: 'The hacker', note: 'First hackathon: built something janky, slept zero hours, got hooked. Kept showing up, including Counterspell Toronto at Shopify.' },
  { tag: 'Ch. 2', title: 'The organizer', note: 'Crossed to the other side of the badge: running events for student builders (logistics, sponsors, vibes).' },
  { tag: 'Ch. 3', title: 'The producer', note: 'Opened a DAW "just to try it". Have not closed it since.' },
  { tag: 'Now', title: 'Produceathon', note: 'Putting all three together. You should come.' },
]

/**
 * Songs. Add a Spotify/SoundCloud link in `url`.
 * Optional `embed`: a Spotify embed URL like https://open.spotify.com/embed/track/<id>
 */
export const SONGS: { title: string; meta: string; url: string; embed?: string; colors: [string, string] }[] = [
  { title: 'Untitled Demo 01', meta: 'Single · 2026', url: '', colors: ['#FF5B3A', '#FFD23F'] }, // TODO
  { title: 'Late Night Loop', meta: 'Beat tape · 2026', url: '', colors: ['#7B5CFF', '#FF8AD8'] }, // TODO
  { title: 'King St Sketch', meta: 'Snippet · 2026', url: '', colors: ['#3EE0B5', '#6CC6FF'] }, // TODO
]

export const OPEN_ROLES = [
  { role: 'Co-organizers', note: 'Logistics, ops and keeping 100 people fed at 3am.' },
  { role: 'Mentors', note: 'Producers, engineers and vocalists who love teaching.' },
  { role: 'Sponsors', note: 'Gear, software, food or prizes. Let us talk.' },
]

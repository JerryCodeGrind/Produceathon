/**
 * ─────────────────────────────────────────────────────────────
 *  TEAM PAGE: replace the placeholders below with your real info.
 *  Drop a photo at /public/team/me.jpg and set `photo` to '/team/me.jpg'.
 * ─────────────────────────────────────────────────────────────
 */
export const ME = {
  name: 'Jerry', // TODO: your name
  role: 'Founder · Organizer · Producer-in-progress',
  photo: '', // e.g. '/team/me.jpg'; leave empty to show your initials on the 3D polaroid
  location: 'Toronto',
  /** A few quick notes about you. */
  notes: [
    'Years of hackathons: first hacking, then organizing.',
    'Fell hard for music production along the way.',
    'Produceathon is those two worlds smashed together.',
  ],
  links: [
    { label: 'Instagram', url: 'https://instagram.com/' }, // TODO
    { label: 'SoundCloud', url: 'https://soundcloud.com/' }, // TODO
    { label: 'Spotify', url: 'https://open.spotify.com/' }, // TODO
    { label: 'GitHub', url: 'https://github.com/' }, // TODO
  ],
}

/** Songs. Add a Spotify / SoundCloud / YouTube link in `url`. TODO */
export const SONGS: { title: string; meta: string; url: string }[] = [
  { title: 'Untitled Demo 01', meta: 'Single', url: '' },
  { title: 'Late Night Loop', meta: 'Beat tape', url: '' },
  { title: 'King St Sketch', meta: 'Snippet', url: '' },
]

/** Who you're looking for to help run it. */
export const OPEN_ROLES = ['Co-organizers', 'Mentors', 'Sponsors']

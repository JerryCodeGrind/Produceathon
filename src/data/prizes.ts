/**
 * Prize tracks. Every song is eligible for every prize.
 * Icons are names from lucide-react (https://lucide.dev/icons).
 * TODO: confirm what each prize actually is.
 */
export type Prize = {
  name: string
  icon: string
  desc: string
  prize?: string
}

/** The big, broad tracks. */
export const TRACKS: Prize[] = [
  {
    name: 'Song of the Weekend',
    icon: 'Trophy',
    desc: 'The grand prize. The track the whole room is still humming on the way home.',
    prize: 'Grand prize · TBA',
  },
  {
    name: 'The Flip',
    icon: 'Shuffle',
    desc: 'Everyone gets the same mystery sample pack at kickoff. Turn it into something nobody saw coming.',
    prize: 'TBA',
  },
  {
    name: 'Toronto, Sampled',
    icon: 'MapPinned',
    desc: 'Build your song out of sounds you record around the city: streetcar bells, subway chimes, Kensington on a Saturday.',
    prize: 'TBA',
  },
  {
    name: 'Strangers to Bandmates',
    icon: 'Users',
    desc: 'Best song from a team that met at the kickoff mixer. Proof that the room is the instrument.',
    prize: 'TBA',
  },
  {
    name: 'One Take',
    icon: 'CircleDot',
    desc: 'Recorded live, start to finish, in a single pass. No comping, no quantize, no do-overs.',
    prize: 'TBA',
  },
  {
    name: 'Genre Roulette',
    icon: 'Dices',
    desc: 'Spin the wheel at kickoff and commit to whatever it lands on. Shoegaze country? Polka trap? Go.',
    prize: 'TBA',
  },
]

/** Smaller prizes for one great part of a song. */
export const CRAFT: Prize[] = [
  { name: 'Best Guitar Riff', icon: 'Guitar', desc: 'The riff you could pick out of a crowd.' },
  { name: 'Best Hook', icon: 'EighthNotes', desc: 'Stuck in everyone’s head by Sunday.' },
  { name: 'Best Groove', icon: 'Drum', desc: 'Drums and bass that make the room nod.' },
  { name: 'Best Vocal', icon: 'MicVocal', desc: 'Delivery, tone, harmonies, a take that gave chills.' },
  { name: 'Best Lyric', icon: 'Quote', desc: 'The line people quote back to you.' },
  { name: 'Best Sound Design', icon: 'AudioWaveform', desc: 'The weirdest, most beautiful sound of the night.' },
  { name: 'First Song Ever', icon: 'Sprout', desc: 'Best track from someone finishing their very first song.' },
  { name: 'Crowd Favourite', icon: 'Heart', desc: 'Voted live at the listening party. No judges, just the room.' },
]

/** One prize per broad genre. */
export const GENRES: Prize[] = [
  { name: 'Indie & Folk', icon: 'Trees', desc: 'Acoustic guitars, close mics, songs with a story.' },
  { name: 'Hip-hop & R&B', icon: 'Headphones', desc: 'Bars, beats and silky chords.' },
  { name: 'Electronic & Dance', icon: 'Zap', desc: 'House, techno, drum & bass and everything with a drop.' },
  { name: 'Pop', icon: 'Star', desc: 'Big choruses, bigger feelings.' },
  { name: 'Rock & Alt', icon: 'Flame', desc: 'Loud guitars and live drums.' },
  { name: 'Lo-fi & Chill', icon: 'Moon', desc: 'Dusty drums for 3am.' },
  { name: 'Experimental', icon: 'FlaskConical', desc: 'Doesn’t fit anywhere? Good.' },
]

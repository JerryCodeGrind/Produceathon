/** "Side A": the about section, written as an album tracklist. */
export type AboutTrack = {
  title: string
  feat?: string
  length: string
  color: string
  lede: string
  points: string[]
}

export const SIDE_A: AboutTrack[] = [
  {
    title: "What's a Produceathon?",
    feat: 'Intro',
    length: '0:24',
    color: '#FF5B3A',
    lede: "It's a hackathon, except you ship songs instead of apps.",
    points: [
      'Producers, vocalists, rappers, songwriters, DJs and the musically curious in one room for 24 hours.',
      'Show up with nothing, leave with a finished track (or a gloriously weird snippet).',
      'Every team gets the same mystery sample pack at kickoff. What you do with it is up to you.',
    ],
  },
  {
    title: 'Come As You Are',
    feat: 'feat. Everyone',
    length: '1:00',
    color: '#FFD23F',
    lede: "Never opened a DAW? Perfect. Been producing for ten years? Also perfect.",
    points: [
      'Beginners get a crash course on day one plus mentors floating around all night.',
      'Bring a laptop, headphones, and whatever makes noise: a guitar, a MIDI keyboard, your voice.',
      'No experience required. Curiosity is.',
    ],
  },
  {
    title: 'Build Your Band',
    length: '2:30',
    color: '#3EE0B5',
    lede: 'Teams of 1–4. Come with friends or find your people at the kickoff mixer.',
    points: [
      'Team-matching sorts people by role (beats, vocals, keys, lyrics) so every group has range.',
      'The best collabs happen between people who would never have met otherwise.',
      'Going solo is fine too. Plenty of bedroom legends started alone.',
    ],
  },
  {
    title: '24 Hours to Bounce',
    length: '24:00',
    color: '#6CC6FF',
    lede: 'Theme drops at kickoff. Then it is just you, the clock and the click track.',
    points: [
      'Workshops through the day: beatmaking, toplining, mixing, recording vocals.',
      'Vocal booths and borrowable gear on the floor. Snacks are on us, and so is sleep (optional).',
      'Submit by Sunday morning: a bounced track plus a one-line story of how it came together.',
    ],
  },
  {
    title: 'Listening Party',
    feat: 'Outro',
    length: '3:33',
    color: '#7B5CFF',
    lede: 'Every finished song plays on the big speakers, in front of everyone.',
    points: [
      'Judges score, the crowd votes, and somebody wins Crowd Fave by a landslide.',
      'Prizes across categories, from Best Track to Weirdest Sound.',
      "You own everything you make. Always. We'll just ask before we play it.",
    ],
  },
]

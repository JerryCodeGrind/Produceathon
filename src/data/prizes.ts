/** Prize categories. TODO: confirm the real prizes. */
export type Category = {
  name: string
  prize: string
  desc: string
}

export const CATEGORIES: Category[] = [
  {
    name: 'Best Track',
    prize: 'Grand prize · TBA',
    desc: 'The one that slaps hardest, start to finish. The song people are still humming on the subway home.',
  },
  {
    name: 'Best Vocal',
    prize: 'Mic + studio time · TBA',
    desc: 'Topline, delivery, lyrics, harmonies, a verse that made the room go quiet.',
  },
  {
    name: 'Theme Master',
    prize: 'TBA',
    desc: 'Best use of the mystery sample pack and the theme revealed at kickoff.',
  },
  {
    name: 'Weirdest Sound',
    prize: 'TBA',
    desc: 'Most creative sound design. Bonus points for sampling the venue: elevators, coffee machines, chairs.',
  },
  {
    name: 'First Timer',
    prize: 'Gear bundle · TBA',
    desc: 'Best track from someone who had never finished a song before this weekend.',
  },
  {
    name: 'Crowd Favourite',
    prize: 'Bragging rights · TBA',
    desc: 'Voted live at the listening party. No judges, just the room.',
  },
]

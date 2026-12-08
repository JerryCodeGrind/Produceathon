/** Categories, presented as channels on a mixing desk. TODO: real prizes. */
export type Channel = {
  name: string
  short: string
  prize: string
  color: string
  desc: string
  listensFor: string[]
}

export const CHANNELS: Channel[] = [
  {
    name: 'Best Track',
    short: 'MAIN',
    prize: 'Grand prize · TBA',
    color: '#FF5B3A',
    desc: 'The one that slaps hardest, start to finish. The song people are still humming on the subway home.',
    listensFor: ['Hook', 'Production', 'Replay value'],
  },
  {
    name: 'Best Vocal',
    short: 'VOX',
    prize: 'Mic + studio time · TBA',
    color: '#FF8AD8',
    desc: 'Topline, delivery, lyrics, harmonies, a rap verse that made the room go "ooooh".',
    listensFor: ['Melody', 'Delivery', 'Lyrics'],
  },
  {
    name: 'Theme Master',
    short: 'THEME',
    prize: 'TBA',
    color: '#FFD23F',
    desc: 'Best use of the mystery sample pack and the theme revealed at kickoff.',
    listensFor: ['Flip creativity', 'Theme fit', 'Surprise'],
  },
  {
    name: 'Weirdest Sound',
    short: 'FX',
    prize: 'TBA',
    color: '#3EE0B5',
    desc: 'Most creative sound design. Bonus points for sampling the venue: elevators, coffee machines, chairs.',
    listensFor: ['Originality', 'Sound design', 'Chaos (good)'],
  },
  {
    name: 'First Timer',
    short: 'NEW',
    prize: 'Gear bundle · TBA',
    color: '#6CC6FF',
    desc: 'Best track from someone who had never finished a song before this weekend.',
    listensFor: ['Courage', 'Growth', 'Heart'],
  },
  {
    name: 'Crowd Fave',
    short: 'CROWD',
    prize: 'Bragging rights + TBA',
    color: '#7B5CFF',
    desc: 'Voted live at the listening party. Pure vibes, no judges.',
    listensFor: ['Whatever the crowd loves'],
  },
]

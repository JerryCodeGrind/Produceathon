/**
 * The run sheet, laid out like a DAW arrangement.
 * Times are hours from Saturday 00:00 (so Sunday 09:30 = 33.5).
 * TODO: swap in the real schedule.
 */
export type Clip = { name: string; start: number; end: number; desc: string }
export type Lane = { id: string; name: string; color: string; clips: Clip[] }

export const TIMELINE = { from: 9, to: 39, startLabel: 'SAT', days: ['SAT', 'SUN'] }

export const LANES: Lane[] = [
  {
    id: 'main',
    name: 'Main stage',
    color: '#FF5A1F',
    clips: [
      { name: 'Doors + check-in', start: 9.5, end: 10.5, desc: 'Grab your pass, a lanyard and a seat near an outlet.' },
      { name: 'Kickoff', start: 10.5, end: 11.5, desc: 'Welcome, rules (there are like four), and the theme reveal.' },
      { name: 'Halfway listen', start: 22, end: 23, desc: 'Optional: play 30 seconds of your work-in-progress for the room. Huge cheers guaranteed.' },
      { name: 'Pens down', start: 34, end: 34.5, desc: 'Bounce it. Upload it. Write one line about how it came together.' },
      { name: 'Listening party', start: 35.5, end: 37.5, desc: 'Every submission plays on the big speakers. Judges score, the crowd votes.' },
      { name: 'Awards', start: 37.5, end: 38.5, desc: 'Prizes, photos, and a lot of people who now have a song.' },
    ],
  },
  {
    id: 'workshops',
    name: 'Workshops',
    color: '#8C8F95',
    clips: [
      { name: 'Beatmaking 101', start: 12.5, end: 13.5, desc: 'Drums, bass, chords: build a loop from scratch in any DAW.' },
      { name: 'Write a topline', start: 14, end: 15, desc: 'Melody + lyrics over a beat, even if you "can\'t sing".' },
      { name: 'Found sound', start: 16.5, end: 17.5, desc: 'Turn a stapler, a door and a coffee machine into a drum kit.' },
      { name: 'Vocals at home', start: 19.5, end: 20.5, desc: 'Mic technique, comping takes, and why the closet is the best booth.' },
      { name: 'Mix in 30', start: 31.5, end: 32.5, desc: 'A sunrise mixing clinic: levels, EQ, glue, done.' },
      { name: 'Bounce help', start: 32.5, end: 34, desc: 'Mentors on deck for exports, stems and last-minute panic.' },
    ],
  },
  {
    id: 'studio',
    name: 'The session',
    color: '#2B2B2E',
    clips: [
      { name: 'Team mixer', start: 11.5, end: 12.25, desc: 'Find collaborators by role: beats, vocals, keys, lyrics.' },
      { name: 'Making music', start: 12.25, end: 34, desc: '22 uninterrupted hours to make the thing. Vocal booths and loaner gear open all night.' },
    ],
  },
  {
    id: 'fuel',
    name: 'Fuel',
    color: '#C9A47E',
    clips: [
      { name: 'Breakfast', start: 9.5, end: 10.5, desc: 'Coffee first. Then music.' },
      { name: 'Lunch', start: 12.5, end: 13.5, desc: 'Fuel for the first big session.' },
      { name: 'Dinner', start: 18.5, end: 19.5, desc: 'Family-style dinner. Talk shop, swap samples.' },
      { name: 'Midnight snack', start: 24, end: 24.75, desc: 'Pizza o\'clock.' },
      { name: 'Breakfast', start: 32, end: 33, desc: 'Second breakfast for the survivors.' },
      { name: 'Brunch', start: 35.5, end: 36.5, desc: 'Snacks for the listening party.' },
    ],
  },
  {
    id: 'after',
    name: 'After hours',
    color: '#B5B0A7',
    clips: [
      { name: 'Sample hunt', start: 15, end: 16, desc: 'Scavenger hunt: record the weirdest sound on the floor. Best one wins a prize.' },
      { name: 'Cypher', start: 23, end: 24, desc: 'Open-mic freestyle circle. Beats provided.' },
      { name: 'Karaoke', start: 25, end: 26, desc: 'A palate cleanser. Mandatory fun (not mandatory).' },
      { name: 'Lo-fi nap room', start: 26, end: 31, desc: 'Dim lights, soft beats, beanbags.' },
      { name: 'Sunrise stretch', start: 31, end: 31.5, desc: 'Five minutes of moving your body before the final push.' },
    ],
  },
]

export function formatTime(h: number) {
  const day = TIMELINE.days[Math.floor(h / 24)] ?? 'SUN'
  const hh = Math.floor(h % 24)
  const mm = Math.round((h % 1) * 60)
  return `${day} ${String(hh).padStart(2, '0')}:${String(mm === 60 ? 0 : mm).padStart(2, '0')}`
}

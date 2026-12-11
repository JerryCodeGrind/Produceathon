/**
 * The team section on the home page, and the polaroid in its 3D scene.
 * The photo lives at /public/team/jerry.jpg (portrait, about 4:5).
 */
export const ME = {
  name: 'Jerry Huang',
  first: 'Jerry',
  role: 'Founder · EngSci, University of Toronto',
  photo: '/team/jerry.jpg',
  location: 'Toronto',
  /** One line on who you are, under the headline. */
  intro: 'I’m a hackathon regular. I once built a robot that tunes your guitar to each chord, so all you do is strum. Produceathon is a hackathon where the whole project is a song.',
  /** Things you've built, newest first. `award` is the quieter half of the line. */
  built: [
    { name: 'Ferdinand', award: '1st place, Hack The Ridge', what: 'control your screen with your voice' },
    { name: 'RoboGuitar', award: 'Best Solo Hack, Hack The Valley X', what: 'servos tune each chord, you strum' },
    { name: 'Rora', award: 'Hack The North', what: 'photos and videos, turned 3D in VR' },
    { name: 'socialize.ai', award: 'Best Young Hacker, Eureka Hacks', what: 'real-time tips for talking to people' },
  ],
  /** Running things before this. */
  ran: [
    'Founded TEDxMcfarren Boulevard Youth: 15 speakers, 100+ people.',
    'Co-founded Bluebox, an in-person AI diagnostician, as CTO.',
  ],
  links: [
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/jerry-huang-4b9a602a1/' },
    { label: 'GitHub', url: 'https://github.com/JerryCodeGrind' },
  ],
}

/** Who you're looking for to help run it. */
export const OPEN_ROLES = ['co-organizers', 'mentors', 'sponsors']

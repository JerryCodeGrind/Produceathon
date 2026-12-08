/**
 * Venue zones shown in the 3D diorama. Positions are in diorama units.
 * The diorama is a stylized mock-up of the floor, not an exact plan.
 */
export type Zone = {
  id: string
  name: string
  color: string
  pin: [number, number, number]
  /** camera position + target when focused */
  view: [number, number, number, number, number, number]
  blurb: string
  bullets: string[]
}

export const ZONES: Zone[] = [
  {
    id: 'stage',
    name: 'Main stage',
    color: '#6A4CFF',
    pin: [2.6, 3.6, -3.6],
    view: [3.5, 4.2, 4.5, 2.6, 1.2, -3.4],
    blurb: 'Kickoff, workshops and the listening party.',
    bullets: ['Big screen + PA', 'DJ table for the cypher', 'Front-row beanbags'],
  },
  {
    id: 'pods',
    name: 'Producer pods',
    color: '#2B2B2E',
    pin: [-3.6, 2.4, 1.6],
    view: [-3.2, 5.2, 8.2, -3.6, 0.4, 1.4],
    blurb: 'Long tables and power at every seat.',
    bullets: ['Outlets at every seat', 'Loaner MIDI keyboards', 'Headphones on, world off'],
  },
  {
    id: 'booths',
    name: 'Vocal booths',
    color: '#8C8F95',
    pin: [-6.2, 3.4, -3.4],
    view: [-2.6, 3.4, 1.2, -6.2, 1.2, -3.6],
    blurb: 'Mics for vocals and takes. Book a slot.',
    bullets: ['Condenser mics + pop filters', '20-minute booking slots', '"ON AIR" means shh'],
  },
  {
    id: 'lounge',
    name: 'Lounge',
    color: '#C9A47E',
    pin: [4.4, 2.2, 2.8],
    view: [8.2, 4.4, 8.6, 4.4, 0.4, 2.6],
    blurb: 'Couches and the 2am nap zone.',
    bullets: ['Nap zone after 2am', 'Board games + a guitar', 'Sunrise view'],
  },
  {
    id: 'fuel',
    name: 'Fuel bar',
    color: '#B5B0A7',
    pin: [7, 2.6, -1.4],
    view: [10.5, 4.2, 2.8, 7, 0.8, -1.4],
    blurb: 'Coffee, snacks and every meal.',
    bullets: ['Five meals + midnight pizza', 'Dietary options', 'Unlimited coffee (pace yourself)'],
  },
]

/** Quick practical notes. TODO: confirm with the venue. */
export const VENUE_NOTES: string[] = [
  'The 504 King streetcar stops outside.',
  'Open all 24 hours. Bring a blanket if you’re staying.',
  'Elevator and accessible washrooms (TBC). Tell us what you need.',
  'Bring a laptop, charger, headphones and an instrument if you have one.',
]

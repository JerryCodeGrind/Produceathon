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
    color: '#FF5B3A',
    pin: [2.6, 3.6, -3.6],
    view: [3.5, 4.2, 4.5, 2.6, 1.2, -3.4],
    blurb: 'Kickoff, workshops and the Sunday listening party all happen here.',
    bullets: ['Big screen + PA', 'DJ table for the cypher', 'Front-row beanbags'],
  },
  {
    id: 'pods',
    name: 'Producer pods',
    color: '#3EE0B5',
    pin: [-3.6, 2.4, 1.6],
    view: [-3.2, 5.2, 8.2, -3.6, 0.4, 1.4],
    blurb: 'Long tables, power everywhere, and enough room to spread out a controller.',
    bullets: ['Outlets at every seat', 'Loaner MIDI keyboards', 'Headphones on, world off'],
  },
  {
    id: 'booths',
    name: 'Vocal booths',
    color: '#FF8AD8',
    pin: [-6.2, 3.4, -3.4],
    view: [-2.6, 3.4, 1.2, -6.2, 1.2, -3.6],
    blurb: 'Quiet(ish) pods with mics for vocals, raps and instrument takes. Book a slot.',
    bullets: ['Condenser mics + pop filters', '20-minute booking slots', '"ON AIR" means shh'],
  },
  {
    id: 'lounge',
    name: 'Lounge',
    color: '#FFD23F',
    pin: [4.4, 2.2, 2.8],
    view: [8.2, 4.4, 8.6, 4.4, 0.4, 2.6],
    blurb: 'Couches, plants and the lo-fi nap zone. Recharge, then go back in.',
    bullets: ['Nap zone after 2am', 'Board games + a guitar', 'Sunrise view'],
  },
  {
    id: 'fuel',
    name: 'Fuel bar',
    color: '#6CC6FF',
    pin: [7, 2.6, -1.4],
    view: [10.5, 4.2, 2.8, 7, 0.8, -1.4],
    blurb: 'Coffee, snacks and every meal for the full 24 hours.',
    bullets: ['Five meals + midnight pizza', 'Dietary options', 'Unlimited coffee (pace yourself)'],
  },
]

export const VENUE_INFO = [
  {
    title: 'Getting there',
    body: 'King St W at Portland, in the King Portland Centre. The 504 King streetcar stops right outside. TODO: confirm directions with the venue.',
  },
  {
    title: 'Overnight',
    body: 'Doors stay open the whole 24 hours. There is a nap zone, but bring a blanket or sleeping bag if you plan to crash.',
  },
  {
    title: 'Accessibility',
    body: 'Elevator access to the event floor and accessible washrooms (TBC). Tell us what you need on your application and we will make it work.',
  },
  {
    title: 'Bring',
    body: 'Laptop, charger, headphones, an instrument if you have one, water bottle, hoodie. We cover food and good vibes.',
  },
]

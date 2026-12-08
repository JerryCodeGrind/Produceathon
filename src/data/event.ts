/**
 * ─────────────────────────────────────────────────────────────
 *  EVENT CONFIG: edit this file first.
 *  Everything marked TODO is a placeholder.
 * ─────────────────────────────────────────────────────────────
 */
export const EVENT = {
  name: 'Produceathon',
  edition: '2027',
  tagline: 'Bring a beat. Leave with a song.',
  blurb: 'A 24-hour music hackathon in Toronto',

  // TODO: real dates. The countdown and the pass both read from this.
  startsAt: '2027-03-20T10:00:00-04:00',
  endsAt: '2027-03-21T14:30:00-04:00',
  dateLabel: 'Mar 20 – 21, 2027', // TODO

  city: 'Toronto',
  venue: {
    name: 'Shopify Toronto',
    address: '620 King St W, Toronto, ON',
    confirmed: false, // flip to true once it's locked in
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=620+King+St+W+Toronto+ON',
  },

  // TODO: point this at your real application form (Google Form, Tally, Luma…)
  applyUrl: 'https://forms.gle/your-form-id',
  // TODO: real contact
  contactEmail: 'hello@example.com',
  instagram: 'https://instagram.com/',
  discord: 'https://discord.com/',

  stats: [
    { value: '24', label: 'hours' },
    { value: '100', label: 'music makers' },
    { value: '1', label: 'mystery sample pack' },
    { value: '∞', label: 'songs' },
  ],
} as const

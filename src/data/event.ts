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

  // TODO: real dates. dateLabel is what the hero, footer and pass show.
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

  // TODO: real contact. The footer only shows Instagram and Discord once they're filled in.
  contactEmail: 'hello@example.com',
  instagram: '', // e.g. 'https://instagram.com/produceathon'
  discord: '', // e.g. 'https://discord.gg/…'
}

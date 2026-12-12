import 'dotenv/config'
import { pool } from './db'
import { migrate } from './migrate'
const d = (days: number, h: number) => {
  const t = new Date()
  t.setUTCDate(t.getUTCDate() + days)
  t.setUTCHours(h, 30, 0, 0)
  return t.toISOString()
}
const E: [string, string, string, string, string, number, number, string][] = [
  [
    'NSH-1001',
    'Neon Skyline Live',
    'Music',
    'Riverfront Arena, Ahmedabad',
    d(6, 13),
    1499,
    300,
    'Three stages, one night. Headliners from the indie electronic scene with a full light show.',
  ],
  [
    'JZZ-2002',
    'Late Night Jazz Sessions',
    'Music',
    'The Blue Room, Mumbai',
    d(9, 14),
    799,
    80,
    'An intimate seated set with a live quartet and guest vocalists.',
  ],
  [
    'FST-3003',
    'Monsoon Sound Festival',
    'Festival',
    'Open Air Grounds, Pune',
    d(21, 6),
    2999,
    1500,
    'Two days of music, food stalls and art installations on open grounds.',
  ],
  [
    'CRK-4004',
    'City Cup Cricket Final',
    'Sport',
    'Central Stadium, Delhi',
    d(14, 9),
    1999,
    5000,
    'The final of the city cup, with gates opening two hours before the first ball.',
  ],
  [
    'STD-5005',
    'Stand-up Saturday',
    'Comedy',
    'Laugh Factory Hall, Bengaluru',
    d(4, 15),
    599,
    120,
    'Five comedians, one evening, no repeats.',
  ],
  [
    'THR-6006',
    'The Last Train: A Play',
    'Theatre',
    'Heritage Theatre, Kolkata',
    d(11, 13),
    899,
    250,
    'A new two-act drama about the final night of a railway station.',
  ],
  [
    'FND-7007',
    'Street Food Night Market',
    'Food & Drinks',
    'Old Town Square, Hyderabad',
    d(7, 12),
    299,
    600,
    'Forty stalls, live acoustic sets and a tasting trail.',
  ],
  [
    'SYM-8008',
    'Symphony Under the Stars',
    'Music',
    'Garden Amphitheatre, Chennai',
    d(30, 13),
    1299,
    400,
    'A full orchestra performs film and classical favourites outdoors.',
  ],
  [
    'CMD-9009',
    'Improv Night: Anything Goes',
    'Comedy',
    'Studio 9, Mumbai',
    d(2, 14),
    449,
    60,
    'Audience-driven improv. Almost sold out in the front rows.',
  ],
  [
    'TEN-1010',
    'Open Tennis Showcase',
    'Sport',
    'Lakeside Courts, Jaipur',
    d(18, 4),
    1099,
    700,
    'Exhibition matches featuring national-level players.',
  ],
]
await migrate()
let n = 0
for (const [code, name, cat, venue, dt, price, seats, desc] of E) {
  const r = await pool.query(
    'INSERT INTO events(event_code,name,category,venue,date_time,ticket_price,total_seats,available_seats,description) VALUES($1,$2,$3,$4,$5,$6,$7,$7,$8) ON CONFLICT (event_code) DO NOTHING',
    [code, name, cat, venue, dt, price, seats, desc],
  )
  n += r.rowCount ?? 0
}
console.log(`Seeded ${n} new events (${E.length - n} already existed)`)
await pool.end()

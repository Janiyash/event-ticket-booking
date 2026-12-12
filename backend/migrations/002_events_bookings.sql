CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_code TEXT NOT NULL,
  name TEXT NOT NULL,
  venue TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  date_time TIMESTAMPTZ NOT NULL,
  ticket_price NUMERIC(10,2) NOT NULL CHECK (ticket_price >= 0),
  total_seats INTEGER NOT NULL CHECK (total_seats >= 0),
  available_seats INTEGER NOT NULL CHECK (available_seats >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT seats_within_total CHECK (available_seats <= total_seats)
);
CREATE UNIQUE INDEX IF NOT EXISTS events_code_key ON events (event_code);
CREATE INDEX IF NOT EXISTS events_date_idx ON events (date_time);
CREATE INDEX IF NOT EXISTS events_category_idx ON events (lower(category));
CREATE TABLE IF NOT EXISTS bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE RESTRICT,
  tickets INTEGER NOT NULL CHECK (tickets > 0),
  total_price NUMERIC(12,2) NOT NULL CHECK (total_price >= 0),
  booking_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  status TEXT NOT NULL DEFAULT 'CONFIRMED' CHECK (status IN ('CONFIRMED','CANCELLED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS bookings_user_idx ON bookings (user_id, booking_date DESC);
CREATE INDEX IF NOT EXISTS bookings_event_idx ON bookings (event_id);

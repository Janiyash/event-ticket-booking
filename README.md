# Stubhouse — Event Ticket Booking System

A full-stack event ticket booking app built for the Incubyte TDD kata. Visitors browse upcoming
events, search and filter them, create an account and book tickets. Users can review and cancel
their bookings before an event starts. Administrators manage events and seat inventory.

## Features

- Profile menu and account settings: change your name, email (password required) or password.
- Register and log in (JWT). Passwords are hashed with bcrypt. Nobody can self-register as admin.
- Browse upcoming events, search by text/venue/category, filter by date range and price range, sort, paginate.
- Book 1+ tickets. The Book button is disabled for sold-out or already-started events.
- Booking records store user, event, ticket count, total price (price at booking time × tickets), booking time and status.
- My Bookings with Cancel (owner only, before the event starts, once only; seats are returned). Bookings can be filtered into upcoming, past and cancelled.
- Admin: create, edit and delete events, and add seats. The create/edit form shows a live preview of the event card. The admin list has search, status filters and summary figures.
- Readable event links such as `/events/cmd-9009/improv-night-anything-goes` (old UUID links redirect to them).
- **Overselling is impossible**, including under concurrent requests (see "How booking stays correct").

## Tech stack

| Layer | Choice |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4, React Router, TanStack Query, React Hook Form + Zod, Framer Motion, Lucide |
| Backend | Node.js, TypeScript, Express, Zod validation, JWT, bcryptjs, Helmet, CORS |
| Database | PostgreSQL 16 through `pg`, plain SQL migrations in `backend/migrations` |
| Tests | Vitest, Supertest (real PostgreSQL), React Testing Library |

## Architecture

```
backend/
  migrations/     SQL schema (users, events, bookings)
  src/routes/     HTTP only: parse the request, call a service, send the response
  src/services/   business rules and SQL (events.ts, bookings.ts)
  src/auth.ts     register/login, JWT middleware (requireAuth, requireAdmin, optionalAuth)
  src/http.ts     HttpError, request validation helper, async wrapper
  test/           integration tests against a real test database
frontend/
  src/pages/      Home, Events, EventDetail, Auth, Bookings, Admin
  src/components/ Layout, Hero, EventCard, TicketRow, Poster, States (loading/empty/error)
  src/services/   typed API client      src/context/ auth state
  src/tests/      React Testing Library tests
```

### Database schema

- **users**: id (uuid), name, email (unique, case-insensitive index), password_hash, role (`USER`|`ADMIN`), timestamps.
- **events**: id, event_code (unique), name, venue, category, description, image_url, date_time (timestamptz),
  ticket_price numeric(10,2), total_seats, available_seats, timestamps. CHECK constraints keep
  `0 <= available_seats <= total_seats` and `ticket_price >= 0`.
- **bookings**: id, user_id → users, event_id → events (both `ON DELETE RESTRICT`), tickets (> 0),
  total_price numeric(12,2), booking_date, status (`CONFIRMED`|`CANCELLED`), timestamps.

Money is stored as `numeric`, never floating point. Events that have bookings cannot be deleted
(409), so booking history is never destroyed.

### How booking stays correct

`bookTickets` runs in one transaction. A single `UPDATE events SET available_seats = available_seats - n
WHERE id = $1 AND available_seats >= n AND date_time > now()` reserves seats atomically; concurrent
buyers queue on that row lock, so availability can never go below zero. The booking row is inserted in
the same transaction, so a failure leaves nothing behind. Cancellation locks the booking row, so two
simultaneous cancels restore the seats only once. Tests fire 15 parallel requests at 5 seats and
assert exactly 5 succeed.

## Setup

**Prerequisites:** Node.js 20+, PostgreSQL 14+.

```bash
# 1. Databases
createdb ebs && createdb ebs_test        # or use psql

# 2. Backend
cd backend
cp .env.example .env                     # then edit DATABASE_URL and set a long random JWT_SECRET
npm install
npm run migrate                          # applies SQL migrations
npm run seed:events                      # optional: 10 demo events
npm start                                # http://localhost:4000

# 3. Frontend (new terminal)
cd frontend
npm install
npm run dev                              # http://localhost:5173 (proxies /api to :4000)
```

### Windows notes

- You do **not** need Visual Studio or Python. The backend uses only pure-JavaScript packages (`pg`, `bcryptjs`).
- Database, option A (Docker Desktop): `docker compose up -d` in the project root. This creates the `ebs` and
  `ebs_test` databases with user `postgres` / password `postgres`, so the default `DATABASE_URL` works.
- Database, option B (installer): install PostgreSQL from postgresql.org, then in PowerShell run
  `psql -U postgres -c "CREATE DATABASE ebs;"` and `psql -U postgres -c "CREATE DATABASE ebs_test;"`.
  Put your own postgres password in `DATABASE_URL` in `backend/.env`. The backend tests use `ebs_test` with
  `postgres:postgres` (see `backend/vitest.config.ts`).
- Keep the project outside `Downloads`/OneDrive (e.g. `C:\dev\event-booking-system`) and close editors that have
  the folder open before deleting `node_modules`, otherwise Windows may report `EPERM`.

If your `postgres` password is different, point the tests at your own test database before running
them (PowerShell). The tests wipe this database, so never use your main one.

```powershell
$env:TEST_DATABASE_URL = "postgresql://postgres:YOUR_PASSWORD@localhost:5432/ebs_test"
```

### Create the initial administrator

Admins are never created through the public API. Put the credentials in `backend/.env` and run the
seed script (it creates the admin, or promotes the account if the email already exists):

```bash
ADMIN_EMAIL=you@example.com
ADMIN_PASSWORD=choose-a-strong-password   # 8+ characters
npm run seed:admin
```

### Environment variables (`backend/.env`)

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Signing secret, 16+ characters (required) |
| `CORS_ORIGIN` | Allowed frontend origin (default `http://localhost:5173`) |
| `PUBLIC_EVENT_READS` | `false` makes event listing/search/details require login (default: public) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Used only by `npm run seed:admin` |

## API

All responses are `{ "data": ... }` (lists add `meta: { page, pageSize, total }`). Errors are
`{ "error": { "message", "fields?" } }`. Status codes: 400 validation / event already started,
401 not logged in, 403 not allowed, 404 not found, 409 conflict (duplicate code, sold out, already cancelled).

| Method & path | Who | Notes |
|---|---|---|
| `POST /api/auth/register` | public | `{name,email,password}` → `{token,user}` |
| `POST /api/auth/login` | public | `{email,password}` → `{token,user}` |
| `GET /api/auth/me` | user | current user |
| `PATCH /api/auth/me` | user | `{name,email,currentPassword?}`; password needed to change email; duplicate → 409 |
| `PUT /api/auth/me/password` | user | `{currentPassword,newPassword}` → 204 |
| `GET /api/events` | public* | upcoming events, paginated |
| `GET /api/events/search` | public* | `q, venue, category, from, to, minPrice, maxPrice, sort, page, pageSize` |
| `GET /api/events/:id` | public* | one event, by UUID or by event code (case-insensitive) |
| `POST /api/events` | admin | create; duplicate `eventCode` → 409 |
| `PUT /api/events/:id` | admin | partial update; duplicate code → 409 |
| `DELETE /api/events/:id` | admin | 409 if the event has bookings |
| `POST /api/events/:id/add-seats` | admin | `{seats}` positive integer |
| `POST /api/events/:id/book` | user | `{tickets}` whole number ≥ 1 and ≤ seats available |
| `GET /api/bookings/me` | user | the caller's bookings with event details |
| `POST /api/bookings/:id/cancel` | owner | only before the event starts, only once |

\* The kata lists events under "Events (Protected)". Reads are public by default so visitors can
browse before signing up; set `PUBLIC_EVENT_READS=false` to require login. Create, update, delete,
add-seats and booking always require authentication.

## Tests

```bash
cd backend && npm test            # needs the ebs_test database
cd frontend && npm test
npm run test -- --coverage        # inside either folder, for coverage
```

### Actual results (from the last run; full output in `reports/`)

| Suite | Tests | Result | Coverage (statements / branches / functions / lines) |
|---|---|---|---|
| Backend (Vitest + Supertest, real PostgreSQL) | 65 | all passed | 94.7% / 85.1% / 96.9% / 96.1% |
| Frontend (Vitest + React Testing Library) | 48 | all passed | 82.2% / 82.5% / 76.5% / 83.0% |

Backend tests cover registration/login rules, password hashing, token handling, admin-only routes,
duplicate codes, search by every filter, quantity validation, past events, price calculation,
price snapshot after an admin price change, concurrent booking and concurrent cancellation,
ownership, double cancellation, adding seats, and looking up one event by id or event code. Reports: `reports/backend-test-report.txt`,
`reports/frontend-test-report.txt`.

## Screenshots

### Home

![Home](screenshots/1-home.png)

### Events with search and filters

![Events with search and filters](screenshots/2-events.png)

### Event detail and booking

![Event detail and booking](screenshots/3-event-detail.png)

### Log in

![Log in](screenshots/4-login.png)

### Register

![Register](screenshots/5-register.png)

### My bookings

![My bookings](screenshots/6-my-bookings.png)

### Admin: manage events

![Admin: manage events](screenshots/7-admin.png)

### Admin: new event

![Admin: new event](screenshots/8-event-form.png)

### Account settings

![Account settings](screenshots/10-account.png)

### Phone view

<img src="screenshots/9-mobile.png" alt="Events page on a phone" width="300">

Screenshots use demo data.

## My AI Usage

**Tool used:** Claude (Anthropic), through the claude.ai chat interface, in several sessions.

**How I used it**
- Analysed the assessment PDF and listed the endpoints, business rules and edge cases.
- Designed the visual direction and generated the React/Tailwind frontend (pages, components, animations).
- For the first version, wrote backend tests before the code. Later features and the redesign were
  mostly coded first and tested afterwards. The phone menu, the 10-ticket limit and account settings
  were again built against failing tests (see the `(red)` and `(green)` commits and the phone menu fix).
- Debugged failures. Examples: a sort bug where `ORDER BY ticket_price` resolved to a text-cast
  column alias and ordered prices as text (found by the sorting test), and an admin check that
  trusted the role stored in an old token (fixed by reading the role from the database).
- Wrote the frontend tests, formatted the code with Prettier and drafted this README.

**Commit co-author:** AI-assisted commits are marked `Co-authored-by: Claude <claude@example.com>`.
I did not use the example address from the brief because GitHub links it to an unrelated user.

**How I reviewed it:** every change was verified by running the test suites against a real
PostgreSQL database, type-checking with `tsc`, and a live end-to-end run of the API (register, list,
book, cancel, add seats). I checked the generated SQL for injection safety and transactional correctness.

**Decisions I made myself:** *(edit this list to match your own decisions)* the technology stack,
the visual direction, reads being public, Prisma replaced by `pg` because Prisma's engine downloads
were blocked in the build environment, and the 400-vs-409 status-code convention.

**Reflection:** *(write this in your own words before submitting)* AI sped up boilerplate and test
writing considerably, and the test-first loop caught real bugs. The risk is accepting plausible code
without understanding it, so I ran the tests, read the SQL and the concurrency logic, and can
explain every part in the interview.

AI chat history is in `prompts/`.

## Known limitations

- Prisma was not used (see above). Migrations are plain SQL run by `npm run migrate`.
- No Playwright end-to-end browser tests yet.
- Frontend coverage is about 82%; some screens and animations are only partly tested.
- Changing the password does not sign out other devices.
- The Privacy and Terms pages hold short summaries, not full legal text.
- The JWT is stored in `localStorage` (simple, but exposed to XSS); there are no refresh tokens and no login rate limiting.
- No live deployment.

# Stubhouse — Event Ticket Booking System

A full-stack event ticket booking app built for the Incubyte TDD kata. After creating an account,
users browse upcoming events, search and filter them, book tickets, and cancel bookings before an
event starts. Administrators manage events and seat inventory.

## Features

- Register and log in (JWT). Passwords are hashed with bcrypt. Nobody can self-register as admin.
- Profile menu and account settings: change your name, email (password required) or password.
- Browse upcoming events, search by text, venue or category, filter by date and price range, sort and paginate.
- Book one or more tickets, up to the seats available. The Book button is disabled for sold-out or started events.
- Booking records store the user, event, ticket count, total price (price at booking time × tickets), booking time and status.
- My Bookings, filtered into upcoming, past and cancelled. Only the owner can cancel, only before the event starts and only once; the seats are returned.
- Admin: create, edit and delete events, and add seats. The form shows a live preview of the event card; the list has search, status filters and summary figures.
- Readable event links such as `/events/cmd-9009/improv-night-anything-goes` (UUID links redirect to them).
- Overselling is prevented, including under concurrent requests (see "How booking stays correct").

## Tech stack

| Layer | Choice |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4, React Router, TanStack Query, React Hook Form + Zod, Framer Motion, Lucide and Phosphor icons |
| Backend | Node.js, TypeScript, Express, Zod validation, JWT, bcryptjs, Helmet, CORS |
| Database | PostgreSQL 16 through `pg`, plain SQL migrations in `backend/migrations` |
| Tests | Vitest, Supertest (real PostgreSQL), React Testing Library |

## Architecture

The React single-page app calls the REST API under `/api`. In development, Vite proxies those
requests to the backend on port 4000.

```
backend/
  migrations/      SQL schema (users, events, bookings)
  src/routes/      HTTP only: parse the request, call a service, send the response
  src/services/    business rules and SQL (events.ts, bookings.ts)
  src/auth.ts      register, login, profile, password, JWT middleware (requireAuth, requireAdmin)
  src/http.ts      HttpError, request validation helper, async wrapper
  test/            integration tests against a real test database
frontend/
  src/pages/       Home, Events, EventDetail, Auth, Bookings, Account, Admin, Legal, NotFound
  src/components/  layout, profile menu, event cards, Book button, loading/empty/error states
  src/services/    typed API client
  src/context/     sign-in state
  src/tests/       React Testing Library tests
reports/           test output
prompts/           AI chat history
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

**Prerequisites:** Node.js 20+ and PostgreSQL 14+ (or Docker Desktop).

```bash
git clone https://github.com/Janiyash/event-ticket-booking.git
cd event-ticket-booking
```

### 1. Create the databases

With Docker, this creates `ebs` and `ebs_test` with user `postgres` and password `postgres`:

```bash
docker compose up -d
```

With a local PostgreSQL installation instead:

```bash
psql -U postgres -c "CREATE DATABASE ebs;"
psql -U postgres -c "CREATE DATABASE ebs_test;"
```

### 2. Start the backend

```bash
cd backend
cp .env.example .env          # then edit DATABASE_URL and set a long random JWT_SECRET
npm install
npm run migrate               # applies the SQL migrations
npm run seed:events           # optional: 10 demo events
npm start                     # http://localhost:4000
```

### 3. Start the frontend (new terminal, from the project root)

```bash
cd frontend
npm install
npm run dev                   # http://localhost:5173
```

### 4. Create the administrator

Admins are never created through the public API. Set these two values in `backend/.env`:

```
ADMIN_EMAIL=you@example.com
ADMIN_PASSWORD=choose-a-strong-password
```

Then run this in `backend/`. It creates the admin, or promotes the account if the email already
exists, and sets its password (8 characters or more):

```bash
npm run seed:admin
```

### Environment variables (`backend/.env`)

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Signing secret, 16+ characters (required) |
| `PORT` | API port (default `4000`; the Vite proxy expects this) |
| `CORS_ORIGIN` | Allowed frontend origin (default `http://localhost:5173`) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Used only by `npm run seed:admin` |

## API

All responses are `{ "data": ... }` (lists add `meta: { page, pageSize, total }`). Errors are
`{ "error": { "message", "fields?" } }`. Status codes: 400 validation / event already started,
401 not logged in or session expired, 403 not allowed, 404 not found, 409 conflict (duplicate code, sold out, already cancelled).

| Method & path | Who | Notes |
|---|---|---|
| `POST /api/auth/register` | public | `{name,email,password}` → `{token,user}` |
| `POST /api/auth/login` | public | `{email,password}` → `{token,user}` |
| `GET /api/auth/me` | user | current user |
| `PATCH /api/auth/me` | user | `{name,email,currentPassword?}`; password needed to change email; duplicate → 409 |
| `PUT /api/auth/me/password` | user | `{currentPassword,newPassword}` → 204 |
| `GET /api/events` | user | upcoming events, paginated |
| `GET /api/events/search` | user | `q, venue, category, from, to, minPrice, maxPrice, sort, page, pageSize` |
| `GET /api/events/:id` | user | one event, by UUID or by event code (case-insensitive) |
| `POST /api/events` | admin | create; duplicate `eventCode` → 409 |
| `PUT /api/events/:id` | admin | partial update; duplicate code → 409 |
| `DELETE /api/events/:id` | admin | 409 if the event has bookings |
| `POST /api/events/:id/add-seats` | admin | `{seats}` positive integer |
| `POST /api/events/:id/book` | user | `{tickets}` whole number ≥ 1 and ≤ seats available |
| `GET /api/bookings/me` | user | the caller's bookings with event details |
| `POST /api/bookings/:id/cancel` | owner | only before the event starts, only once |

All event and booking endpoints require authentication. Create, update, delete and add-seats
also require the admin role. Admins can pass `includePast=true` to list past events.

## Tests

The backend tests use the `ebs_test` database and **wipe it**, so never point them at your main one.
They connect as `postgres` / `postgres` by default. If your password differs, set the connection
string first (PowerShell):

```powershell
$env:TEST_DATABASE_URL = "postgresql://postgres:YOUR_PASSWORD@localhost:5432/ebs_test"
```

On macOS or Linux, use `export TEST_DATABASE_URL="..."`. Then, from the project root:

```bash
npm --prefix backend test
npm --prefix frontend test
npm --prefix backend test -- --coverage      # same flag for frontend
```

### Actual results (from the last run; full output in `reports/`)

| Suite | Tests | Result | Coverage (statements / branches / functions / lines) |
|---|---|---|---|
| Backend (Vitest + Supertest, real PostgreSQL) | 67 | all passed | 94.5% / 85.3% / 96.9% / 96.0% |
| Frontend (Vitest + React Testing Library) | 54 | all passed | 84.5% / 84.3% / 78.6% / 85.5% |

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
  mostly coded first and tested afterwards. The phone menu, account settings, protected events, the ticket quantity rule and the Book button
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

**Reflection:** AI helped me build and test this app much faster, but I learned that I can't accept its work without checking it.
At one point a database file with account details reached GitHub, so I removed it from the Git history.
The AI also made mistakes: it added a phone menu button that showed up on desktop too, and it advised a 10-ticket limit that the assessment never asked for, which a later audit caught.
Running tests that failed first and then passed helped me see whether a change really did what it was meant to do.
Next time, I will compare each suggestion with the requirements before I apply it.

AI chat history is in `prompts/`.

## Known limitations

- No ORM: the backend uses `pg` with plain SQL migrations, because Prisma's engine downloads were blocked in the build environment.
- No Playwright end-to-end browser tests yet.
- Frontend coverage is about 84%; some screens and animations are only partly tested.
- Changing the password does not sign out other devices.
- The Privacy and Terms pages hold short summaries, not full legal text.
- The JWT is stored in `localStorage` (simple, but exposed to XSS); there are no refresh tokens and no login rate limiting.
- No live deployment.
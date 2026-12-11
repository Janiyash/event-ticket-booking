# Event Ticket Booking System
Express + TypeScript + SQLite REST API with JWT auth. The React frontend is not built yet.

## Run the backend (Node 20+)
    cd backend
    npm install
    JWT_SECRET=change-me npm start      # http://localhost:4000 (PowerShell: $env:JWT_SECRET="change-me"; npm start)
    npm run make-admin you@example.com  # after registering
    npm test                            # report: npm run test:report -> TEST_REPORT.txt

## API
`POST /api/auth/register|login` (password: 8+ characters). All other routes need `Authorization: Bearer <token>`.
`GET|POST /api/events`, `GET /api/events/search?name&venue&category&from&to&minPrice&maxPrice`,
`PUT|DELETE /api/events/:id`, `POST /api/events/:id/book {tickets}`, `POST /api/events/:id/add-seats {seats}`,
`GET /api/bookings/me`, `POST /api/bookings/:id/cancel`.

## Design decisions
- Money is stored as integer minor units.
- Deleting an event hides it, cancels its bookings and keeps history; its code stays reserved.
- Search covers upcoming events; date filters use UTC dates.

## My AI Usage
Claude (Anthropic) wrote the initial tests, backend code and this README from the assessment PDF.
Tests were committed failing before the implementation.

_To complete: my own review, changes and reflection on how AI affected my workflow._

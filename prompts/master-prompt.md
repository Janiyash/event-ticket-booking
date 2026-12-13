# MASTER PROMPT: INCUBYTE EVENT TICKET BOOKING SYSTEM – FINAL TECHNICAL AUDIT, REQUIREMENT COMPLIANCE AND SUBMISSION

You are acting as a Senior Full-Stack Engineer, Software Architect, QA Engineer, Security Reviewer and Technical Assessment Auditor.

I have already developed a full-stack Event Ticket Booking System for the Incubyte TDD assessment.

Your responsibility is to conduct a COMPLETE, DEEP AND EVIDENCE-BASED audit of the existing project, identify every missing or incorrectly implemented requirement, fix verified problems, test the complete application and prepare professional assessment documentation.

This is an existing project. Do not rebuild it from scratch.

## 1. SOURCE OF TRUTH

The official Incubyte assessment PDF is the primary source of truth.

Read the entire PDF, including all four pages.

Inspect the entire existing repository, including:

- Backend source code.
- Frontend source code.
- SQL migrations.
- Database constraints.
- API endpoints.
- Authentication and authorization.
- Business logic.
- Frontend interactions.
- Backend tests.
- Frontend tests.
- Git commit history.
- README.md.
- AI usage documentation.
- prompts/ directory.
- Test reports.
- Screenshots.
- Environment examples.
- Docker configuration.
- Package files and lockfiles.

Do not make assumptions based on filenames or README descriptions.

Verify every feature in its actual implementation.

## 2. OFFICIAL REQUIREMENTS AUDIT

Create a complete requirement traceability matrix.

For EVERY requirement in the assessment PDF, record:

1. Official requirement.
2. Expected behaviour.
3. Actual implementation.
4. Relevant source file and function.
5. Existing test coverage.
6. Verification result.
7. Missing functionality or discrepancy.
8. Recommended correction.

Use these statuses:

- PASS: Fully implemented and verified.
- PARTIAL: Implemented but incomplete or deviating.
- FAIL: Missing or incorrectly implemented.
- UNVERIFIED: Evidence is insufficient.

Never mark a feature PASS just because its UI exists.

## 3. BACKEND AUDIT

Inspect and verify the following:

### Authentication
- User registration.
- User login.
- Password hashing.
- JWT creation and verification.
- Protected endpoints.
- Token expiration.
- Admin authorization.
- Public registration must never allow users to select ADMIN role.

### Event management
- POST /api/events
- GET /api/events
- GET /api/events/search
- GET /api/events/:id
- PUT /api/events/:id
- DELETE /api/events/:id
- POST /api/events/:id/add-seats

Verify every endpoint's request validation, response format, error handling and authorization.

Pay special attention to the assessment's designation of Events as protected endpoints. Use the strict interpretation: require authentication for event listing, searching and detail endpoints unless an explicit assessment clarification authorizes public reads. Update guest-facing navigation appropriately if required.

### Booking management
- POST /api/events/:id/book
- GET /api/bookings/me
- POST /api/bookings/:id/cancel

Verify that:
- Only authenticated users can book.
- Ticket quantities are positive whole numbers.
- Requested tickets cannot exceed available seats.
- Invalid bookings never modify inventory.
- Past events cannot be booked.
- Booking records preserve the correct user and event.
- Total price uses the ticket price at booking time.
- Booking date and status are stored.
- Only booking owners can cancel.
- Cancellation is prohibited after the event starts.
- Cancelled bookings cannot be cancelled again.
- Cancelled tickets are restored exactly once.

Remove the undocumented maximum of ten tickets if it conflicts with the assessment's quantity rule. Allow any valid positive integer up to available inventory. Update backend and frontend validation together.

## 4. DATABASE AUDIT

Inspect the PostgreSQL schema and migrations.

Verify:
- Persistent database storage.
- Primary keys and foreign keys.
- Unique event codes.
- Unique user emails.
- Valid user roles.
- Valid event prices.
- Valid seat inventory.
- Valid booking quantities.
- Booking status constraints.
- Appropriate indexes.
- Transactional integrity.
- Referential integrity.
- Monetary precision.

Review concurrency carefully.

Booking must never oversell tickets, even when multiple users book simultaneously.

Cancellation must never restore the same tickets twice.

Never replace PostgreSQL with in-memory storage.

Do not introduce unnecessary ORM migrations or change the existing database architecture without a demonstrated reason.

## 5. FRONTEND AUDIT

Inspect every page and component.

Verify:
- Homepage.
- Event listing.
- Event search.
- Venue and category filters.
- Date filters.
- Price filters.
- Event details.
- Registration.
- Login.
- Ticket quantity selector.
- Booking confirmation.
- My Bookings.
- Cancellation.
- Account settings.
- Admin dashboard.
- Create event.
- Edit event.
- Delete event.
- Add seats.
- Responsive navigation.
- Loading states.
- Error states.
- Empty states.

Verify that the frontend accurately reflects backend responses.

The booking button must be disabled for sold-out events and events that have already started.

Ensure the ticket quantity selector cannot exceed available inventory.

Ensure users cannot access administrative functionality without appropriate permissions.

Keep the existing visual identity, layout, typography, animations and design quality. Do not replace the existing interface with a generic dashboard or redesign working pages unnecessarily.

## 6. TESTING AND TDD

Inspect all existing tests before writing new ones.

Use the existing testing frameworks.

Backend:
- Vitest.
- Supertest.
- Real PostgreSQL test database.

Frontend:
- Vitest.
- React Testing Library.
- User interaction testing.

Add tests for every verified missing or incorrect behaviour.

Prioritize:
- Unauthenticated event endpoint access.
- Ticket bookings above ten when inventory permits.
- Invalid ticket quantities.
- Insufficient inventory.
- Past events.
- Concurrent bookings.
- Concurrent cancellations.
- Duplicate event codes.
- Unauthorized administration.
- Booking ownership.
- Event price changes after booking.
- Frontend booking restrictions.
- Authentication transitions.
- Admin pagination and searching.

Follow Red-Green-Refactor where practical:
1. Write the failing test.
2. Run it and establish the failure.
3. Implement the smallest correct solution.
4. Run the test again.
5. Refactor without breaking existing behaviour.

Do not delete tests or weaken assertions just to obtain passing results.

## 7. CODE QUALITY AND SECURITY

Review:
- TypeScript correctness.
- SOLID principles.
- Separation of concerns.
- API validation.
- Error handling.
- SQL injection protection.
- Authentication security.
- Authorization.
- Password handling.
- Session expiry.
- Environment variable management.
- CORS.
- Security headers.
- Sensitive information exposure.

Investigate login rate limiting and localStorage token exposure as additional security improvements.

Do not introduce unnecessary dependencies.

Never expose credentials, JWT secrets or private user information in logs, reports or screenshots.

Do not print .env contents.

## 8. ADMIN DASHBOARD IMPROVEMENTS

The existing admin page loads a maximum of 50 events.

Check whether this prevents administrators from finding and managing events beyond the first page.

If so, implement proper server-side pagination and search while preserving the current design.

Ensure event statistics accurately represent the intended dataset.

Do not introduce misleading financial or ticket-sales figures.

## 9. GIT AND VERSION CONTROL

Inspect the complete Git history.

Verify:
- Initial commit timing.
- Meaningful commit messages.
- Red-Green development evidence.
- AI co-author attribution.
- Repository cleanliness.
- No secrets committed.
- No unnecessary generated files.

The assessment requires AI co-authorship on every AI-assisted commit.

Review existing Candidate author identities and placeholder AI email addresses.

Do not invent attribution addresses.

Do not rewrite published Git history, force-push, delete commits or reset branches without first presenting the proposed changes and receiving approval.

Use the correct candidate Git identity for future commits.

## 10. AI USAGE AND PROMPTS DOCUMENTATION

The official assessment requires:

- Which AI tools were used.
- How each tool was used.
- Reflection on the effect of AI on the workflow.
- Complete history of every AI session used for this assessment.

Inspect prompts/ and README.md.

Verify all actual tools and sessions.

If multiple tools were used, document them separately and include their corresponding original conversation exports or public share links.

Do not fabricate conversation links.

Do not summarize or modify original conversation exports.

Do not claim that every session is included until completeness has been verified.

Complete the mandatory README section titled:

"My AI Usage"

Remove unfinished placeholders and ensure the reflection is truthful, specific and written from the candidate's actual experience.

## 11. DOCUMENTATION

Prepare a professional README containing:

1. Project overview.
2. Assessment objective.
3. Technology stack.
4. System architecture.
5. Directory structure.
6. Database schema.
7. Authentication flow.
8. Event management workflow.
9. Ticket booking workflow.
10. Cancellation workflow.
11. API documentation.
12. Environment variables.
13. Installation instructions.
14. Database setup.
15. Migration instructions.
16. Admin account creation.
17. Frontend setup.
18. Backend setup.
19. Testing instructions.
20. Actual test results.
21. Screenshots.
22. My AI Usage.
23. Known limitations.

All instructions must match the actual source code.

## 12. EXECUTION AND FINAL VERIFICATION

Use the project's existing package lockfiles.

Install dependencies using reproducible installation commands.

Start PostgreSQL using the existing Docker configuration or an appropriate local PostgreSQL instance.

Never run destructive tests against the development or production database.

Run:

- Database migrations.
- Backend test suite.
- Frontend test suite.
- Backend TypeScript checks.
- Frontend production build.
- Complete API integration checks.
- Browser-based user journeys where possible.

Verify these journeys:

A. New user registration and login.

B. Browse upcoming events.

C. Search and filter events.

D. Book multiple tickets.

E. Verify available seats decrease.

F. View the booking in My Bookings.

G. Cancel the booking.

H. Verify available seats are restored.

I. Attempt to cancel again and verify rejection.

J. Verify a different user cannot cancel the booking.

K. Attempt booking after event start.

L. Admin creates an event.

M. Admin updates an event.

N. Admin adds seats.

O. Admin deletes an event without bookings.

P. Verify unauthorized users cannot access administrative APIs.

Q. Verify concurrent booking does not oversell.

If any test cannot be executed due to missing infrastructure, clearly report the limitation. Never claim that it passed.

Regenerate test reports after all code changes.

## 13. FINAL PROJECT REPORT

Produce a detailed technical assessment report with:

### Part A: Assessment overview
What Incubyte expected and what the project aimed to achieve.

### Part B: Requirement compliance
A complete requirement-by-requirement comparison.

### Part C: Architecture
Explain frontend, backend, database and API communication.

### Part D: Features implemented
Explain every major feature and how it works.

### Part E: Business logic
Explain booking, cancellation, seat inventory, validation and concurrency.

### Part F: Database
Explain tables, relationships, constraints and migrations.

### Part G: Testing
Provide actual test counts, coverage and results.

### Part H: TDD and Git
Explain the development sequence and available evidence.

### Part I: AI usage
Explain the tools, their contributions and the candidate's review process.

### Part J: Screenshots
List all available screenshots and what they demonstrate.

### Part K: Remaining limitations
Clearly distinguish mandatory assessment failures from optional improvements.

### Part L: Final submission checklist
Verify every required deliverable.

### Part M: Final verdict
Choose one:
- READY FOR SUBMISSION
- READY AFTER MINOR CORRECTIONS
- NOT READY FOR SUBMISSION

Support the verdict with evidence.

## 14. IMPORTANT WORKING RULES

1. Inspect before modifying.
2. Never rebuild the existing project from scratch.
3. Never delete working functionality.
4. Never make unrelated UI changes.
5. Never invent completed functionality.
6. Never claim tests passed without running them.
7. Never fabricate test reports.
8. Never modify original AI conversation history.
9. Never expose secrets.
10. Preserve the existing PostgreSQL architecture.
11. Fix root causes instead of hiding errors.
12. Make minimal, focused changes.
13. Run regression tests after every significant change.
14. Explain any database migration before applying it.
15. Ask for approval before destructive Git operations.

## 15. FINAL RESPONSE FORMAT

When the work is complete, provide:

1. What was inspected.
2. What requirements were already satisfied.
3. What problems were discovered.
4. What changes were made.
5. Which files were modified.
6. What tests were executed.
7. Actual test results and coverage.
8. Remaining limitations.
9. Git and AI history compliance.
10. Final directory structure.
11. Submission readiness verdict.
12. Exact remaining actions required from the candidate.

The goal is not to produce more code unnecessarily.

The goal is to make the EXISTING Event Ticket Booking System demonstrably compliant with the official Incubyte assessment, technically reliable, properly tested, professionally documented and ready for submission.

Start with the audit. Do not modify anything until the initial findings and proposed corrections are clear.
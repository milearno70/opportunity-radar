# Opportunity Radar — implementation status

This report describes only the uploaded project and the changes made during this work session. It is not a production-readiness certification.

## Existing architecture inspected

- Vanilla HTML/CSS/JavaScript frontend.
- Node.js 22-compatible Express API.
- PostgreSQL schema and SQL migration.
- JWT bearer authentication with bcrypt password hashing.
- Deterministic matching service, RSS ingestion, moderation and application routes.
- Docker Compose app + PostgreSQL deployment definition.

## Changes made

- Replaced the initial matching calculation with a versioned deterministic scoring implementation that returns matched skills, missing skills, match level, reasons and a separate eligibility result.
- Added conservative mandatory eligibility evaluation. Missing profile facts produce `potentially_eligible`; failed mandatory requirements produce `not_eligible`; no declared eligibility criteria do not produce a false positive.
- Required every item in `required_skills` to be present in the user's profile.
- Added age and citizenship profile columns in migration `002_profile_eligibility.sql` and exposed them through profile update/read APIs.
- Reused the shared eligibility engine in `POST /api/opportunities/:id/eligibility-check`.
- Restricted public opportunity discovery to verified opportunities and hid non-verified detail pages from unrelated users.
- Restricted saving opportunities to verified, non-expired listings.
- Added a stricter login rate limit.
- Changed migration startup to apply numbered SQL migrations in order.
- Added an application-container health check to Docker Compose.
- Expanded matching tests from 2 to 7 cases.

## Verification performed

- `node --test`: 7 passed, 0 failed.
- `npm run check`: passed.
- `node --check` for the changed route, migration and ingestion modules: passed.

## Not verified in this environment

- `npm install` did not complete before the execution timeout; dependencies were not installed in this environment.
- Docker and Docker Compose are not installed in the execution environment. The containers could not be built or started.
- PostgreSQL is not installed/available here. Migrations, persistence and SQL integration were not executed.
- Browser-based UI and end-to-end workflows were not run.

## Major remaining requirements

The uploaded codebase does not yet implement email verification, password reset, refresh-token rotation, full onboarding/profile fields, AI provider integration, skill-gap learning recommendations, Opportunity Unlock roadmaps, CV upload/parsing/analysis, application documents/history, calendar, notification delivery and preferences, weekly digests, broad source connectors beyond the allowlisted RSS reader, source health/retry controls, complete admin CRUD and account suspension, full AZ/EN/RU localization, accessibility/E2E suites, backup/restore automation, and complete production operations documentation.

The existing sample opportunities are illustrative and pending moderation. They must not be represented as live verified offers.


## Authentication and account persistence fix (17 December 2026)

- Registration stores accounts in PostgreSQL using bcrypt password hashes; registration also returns an authentication token.
- Login now trims and lowercases email addresses consistently with registration.
- The configured `ADMIN_EMAIL` / `ADMIN_PASSWORD` bootstrap account is now created or updated by the startup seed process, including when the email already exists as a student account.
- The configured admin password is bcrypt-hashed; the seed process rejects passwords shorter than 12 characters.
- The PostgreSQL Docker volume remains persistent across normal container rebuilds/restarts. Do not run `docker compose down -v` unless you intend to delete the database volume.
- The example admin password is for local development only. Replace it in the private `.env` file before exposing the service to a network. The seed process refreshes the configured admin password from `.env` on each app container start.

# Opportunity Radar Azerbaijan

Full-stack student-opportunity discovery platform. The project includes a responsive vanilla-JS frontend, Node.js/Express REST API, PostgreSQL schema and migrations, JWT authentication, role-based authorization, profile-based opportunity matching, eligibility checks, saved opportunities, an application tracker, source management, RSS ingestion and admin moderation.

> **Data integrity note:** the initial opportunity rows are illustrative examples inserted with `pending` status. They are not live offers and are not presented as verified. A moderator must inspect the original source and approve a real listing before it appears as verified. Matching scores are transparent rule-based recommendations, not a guarantee of eligibility or acceptance.

## Requirements

- Docker Desktop + Docker Compose (recommended), or Node.js 20+ and PostgreSQL 16+
- Git (optional)

## Start with Docker

1. Copy the environment template:

   ```bash
   cp .env.example .env
   ```

   On Windows PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

2. Edit `.env`. Set a unique `JWT_SECRET` (at least 32 characters), a strong `POSTGRES_PASSWORD`, and a strong `ADMIN_PASSWORD` (at least 12 characters). Do not commit `.env`.
3. Start the application:

   ```bash
   docker compose up --build -d
   ```
4. Open http://localhost:3000. Health endpoint: http://localhost:3000/api/health.
5. Sign in with `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env` **only if the admin user was created during the first seed**. If the database already existed before setting these values, create/update the admin as described below.

Stop: `docker compose down`. Keep data: PostgreSQL volume remains. Full reset (deletes all DB data): `docker compose down -v`.

## Run without Docker

1. Install PostgreSQL 16 and create a database/user.
2. Copy `.env.example` to `.env`; set `DATABASE_URL` to your local database URL and set secrets.
3. Run:

   ```bash
   npm install
   npm run db:migrate
   npm run db:seed
   npm start
   ```

4. Open http://localhost:3000.

## Create or reset an administrator

With local Node:

```bash
npm run admin:create -- "Platform Admin" admin@example.com "Use-A-Long-Unique-Password!"
```

With Docker:

```bash
docker compose exec app node backend/scripts/create-admin.js "Platform Admin" admin@example.com "Use-A-Long-Unique-Password!"
```

The command explicitly assigns the `admin` role. Do not use a shared/default password.

## Publication rules

Only moderator-approved listings are public (set `SHOW_UNVERIFIED=true` to also show ingested pending ones). A new installation is therefore empty until an admin approves listings in the Admin page. `ADMIN_PASSWORD` is empty in `.env.example`: set your own.

## Main API

All endpoints are prefixed with `/api`. Authenticated routes use `Authorization: Bearer <token>`.

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| GET | `/health` | Database health | Public |
| POST | `/auth/register` | Student registration | Public |
| POST | `/auth/login` | Login | Public |
| GET / PUT | `/auth/me` | Read/update profile | Signed in |
| GET | `/opportunities` | Search/filter opportunities | Public |
| GET | `/opportunities/:id` | Opportunity details | Public, except rejected/expired |
| POST | `/opportunities` | Submit a listing for review | Organization/moderator/admin |
| POST / DELETE | `/opportunities/:id/save` | Save/unsave | Signed in |
| GET | `/opportunities/me/saved` | Saved listings | Signed in |
| GET | `/opportunities/me/matches` | Personalized match scores + skill gaps | Signed in |
| POST | `/opportunities/:id/eligibility-check` | Rule-based eligibility pre-check | Signed in |
| GET / POST | `/applications` | Application tracker | Signed in |
| PATCH / DELETE | `/applications/:id` | Update/remove tracker item | Owner |
| GET | `/admin/overview` | Admin metrics | Moderator/admin |
| GET | `/admin/queue` | Pending moderation queue | Moderator/admin |
| POST | `/admin/opportunities/:id/review` | Approve/reject | Moderator/admin |
| GET / POST / PATCH | `/admin/sources` | Manage sources | Moderator/admin |
| POST | `/admin/ingestion/run` | Run configured RSS ingestion | Moderator/admin |
| GET | `/admin/ingestion/logs` | Ingestion history | Moderator/admin |
| GET | `/admin/users` | List users | Moderator/admin |
| PATCH | `/admin/users/:id/role` | Change account role | Admin only |

## Source ingestion

The ingestion service supports RSS feeds. To prevent arbitrary URL fetching, ingestion is restricted to an explicit HTTPS host allowlist in `backend/src/services/ingestion.js`. Add and review a domain in `allowedHosts` before enabling its feed. Register a feed through the admin API with `source_type: "rss"`; then run `POST /api/admin/ingestion/run`. The scheduler runs every six hours by default (`INGESTION_CRON`). Unsupported or non-RSS sources should be registered as `manual` and entered through the moderation workflow. The ingestor creates **pending** listings only; it never auto-verifies them.

## Matching and eligibility

The current matching engine is deterministic and explainable (`backend/src/services/matching.js`). It uses profile skills, interests, field of study, country and opportunity keywords. It returns matched skills, missing skills, reasons and a method identifier. This avoids requiring a paid AI key and makes the platform usable immediately. It is not a trained ML model. A future optional LLM explanation/extraction layer can be added separately; generated output must never make final eligibility or moderation decisions.

## Security and production checklist

- Replace every example secret; keep `.env` private.
- Use HTTPS behind a reverse proxy in production; set `CLIENT_ORIGIN` to the exact deployed origin. The current browser stores the short-lived bearer token in local storage for this student-project implementation; before a public production launch, migrate to secure HttpOnly cookies with CSRF protection and a reviewed session lifecycle.
- Add email verification, password reset, account lockout, audit retention policy and backups before public launch.
- Review RSS source terms, rate limits and copyright; keep original source URLs and attribution.
- Add automated integration tests, monitoring, structured logs and database backup/restore tests.
- Restrict admin accounts, rotate secrets and review moderation logs.
- The included seed data is demo-only. Do not present it as current opportunities without verification.

## Project structure

```text
backend/
  migrations/001_initial.sql
  scripts/create-admin.js
  src/
    db/                 PostgreSQL pool, migration and seed
    middleware/         Authentication and role checks
    routes/              Auth, opportunities, applications, admin APIs
    services/            Matching and RSS ingestion
src/                      Frontend JavaScript and CSS
index.html                 Main responsive UI
docker-compose.yml         App + PostgreSQL
Dockerfile
.env.example
```

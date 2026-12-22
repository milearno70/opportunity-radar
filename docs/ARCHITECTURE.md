# Architecture and implementation boundaries

## Request flow

Browser -> Express static frontend + `/api/*` -> route validation -> authentication/role middleware -> service layer -> PostgreSQL.

## Roles

- `student`: profile, matching, saved listings, eligibility pre-check and personal application tracker.
- `organization`: submit opportunity records; submissions remain pending.
- `moderator`: review pending listings and manage sources/ingestion.
- `admin`: moderator permissions plus user-role management.

## Trust boundaries

- Public directory may show `pending` records with an explicit pending label; rejected and expired records are hidden.
- Only moderator/admin can change moderation status.
- RSS ingestion is allowlisted and always creates pending records.
- Matching is a recommendation score. Eligibility check is a preliminary rule check. Neither is an acceptance decision.
- Passwords are bcrypt hashes. JWT tokens expire; use HTTPS in production.

## Database entities

`users`, `sources`, `opportunities`, `saved_opportunities`, `applications`, `moderation_logs`, `ingestion_logs`.

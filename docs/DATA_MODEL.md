# Data model reference

- **users**: identity, bcrypt password hash, role and student profile fields. Role is restricted to student, organization, moderator and admin.
- **sources**: official/manual or RSS source metadata, active flag, last sync state and error.
- **opportunities**: source-linked listing, category, dates, URL, requirements, skills and moderation state. External RSS records are deduplicated by `(source_id, external_id)`.
- **saved_opportunities**: user/listing many-to-many relation.
- **applications**: per-user application lifecycle and private notes.
- **moderation_logs**: append-only record of approve/reject actions.
- **ingestion_logs**: per-source RSS run summary.

The initial SQL migration is `backend/migrations/001_initial.sql`.

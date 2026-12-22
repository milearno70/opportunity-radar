-- Extend profile data used by mandatory eligibility checks.
ALTER TABLE users ADD COLUMN IF NOT EXISTS age SMALLINT CHECK (age IS NULL OR age BETWEEN 13 AND 100);
ALTER TABLE users ADD COLUMN IF NOT EXISTS citizenship VARCHAR(100);
CREATE INDEX IF NOT EXISTS idx_users_role_created ON users(role, created_at DESC);

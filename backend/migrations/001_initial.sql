CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE IF NOT EXISTS users (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(), name VARCHAR(120) NOT NULL,
 email VARCHAR(255) NOT NULL UNIQUE, password_hash TEXT NOT NULL,
 role VARCHAR(20) NOT NULL DEFAULT 'student' CHECK (role IN ('student','organization','moderator','admin')),
 education_level VARCHAR(80), field_of_study VARCHAR(160), university VARCHAR(180), country VARCHAR(100) DEFAULT 'Azerbaijan',
 skills TEXT[] NOT NULL DEFAULT '{}', interests TEXT[] NOT NULL DEFAULT '{}', languages TEXT[] NOT NULL DEFAULT '{}',
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS sources (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(), name VARCHAR(180) NOT NULL, url TEXT NOT NULL,
 source_type VARCHAR(20) NOT NULL DEFAULT 'rss' CHECK (source_type IN ('rss','manual','api')),
 active BOOLEAN NOT NULL DEFAULT TRUE, last_synced_at TIMESTAMPTZ, last_status VARCHAR(30) DEFAULT 'never', last_error TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), UNIQUE(url)
);
CREATE TABLE IF NOT EXISTS opportunities (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(), title VARCHAR(240) NOT NULL, organization VARCHAR(180) NOT NULL,
 category VARCHAR(40) NOT NULL CHECK (category IN ('internship','scholarship','exchange','hackathon','volunteer','training','grant','job')),
 description TEXT NOT NULL, benefits TEXT, country VARCHAR(100) DEFAULT 'Azerbaijan', format VARCHAR(30) DEFAULT 'Hybrid',
 deadline DATE, start_date DATE, application_url TEXT, source_id UUID REFERENCES sources(id) ON DELETE SET NULL,
 source_url TEXT, requirements JSONB NOT NULL DEFAULT '{}'::jsonb, skills TEXT[] NOT NULL DEFAULT '{}',
 eligibility JSONB NOT NULL DEFAULT '{}'::jsonb, status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','verified','rejected','expired')),
 verification_note TEXT, reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL, reviewed_at TIMESTAMPTZ,
 submitted_by UUID REFERENCES users(id) ON DELETE SET NULL, external_id TEXT, is_featured BOOLEAN NOT NULL DEFAULT FALSE,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 UNIQUE(source_id, external_id)
);
CREATE INDEX IF NOT EXISTS idx_opportunities_status_deadline ON opportunities(status, deadline);
CREATE INDEX IF NOT EXISTS idx_opportunities_category ON opportunities(category);
CREATE INDEX IF NOT EXISTS idx_opportunities_search ON opportunities USING GIN (to_tsvector('simple', title || ' ' || organization || ' ' || description));
CREATE TABLE IF NOT EXISTS saved_opportunities (user_id UUID REFERENCES users(id) ON DELETE CASCADE, opportunity_id UUID REFERENCES opportunities(id) ON DELETE CASCADE, created_at TIMESTAMPTZ DEFAULT NOW(), PRIMARY KEY(user_id, opportunity_id));
CREATE TABLE IF NOT EXISTS applications (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(), user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 opportunity_id UUID NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
 status VARCHAR(30) NOT NULL DEFAULT 'interested' CHECK (status IN ('interested','preparing','applied','interview','accepted','rejected','withdrawn')),
 notes TEXT, applied_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 UNIQUE(user_id, opportunity_id)
);
CREATE TABLE IF NOT EXISTS moderation_logs (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(), opportunity_id UUID NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
 moderator_id UUID REFERENCES users(id) ON DELETE SET NULL, action VARCHAR(20) NOT NULL,
 note TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS ingestion_logs (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(), source_id UUID REFERENCES sources(id) ON DELETE SET NULL,
 status VARCHAR(20) NOT NULL, items_found INTEGER NOT NULL DEFAULT 0, items_created INTEGER NOT NULL DEFAULT 0,
 message TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

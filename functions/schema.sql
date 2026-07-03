-- D1 schema for incubation application submissions
-- Apply: npx wrangler d1 execute oe-incubation --remote --file=functions/schema.sql

CREATE TABLE IF NOT EXISTS submissions (
  id TEXT PRIMARY KEY,              -- public reference ID, e.g. OE-K3X9F2A7
  created_at TEXT NOT NULL,         -- ISO 8601 UTC
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  lane TEXT NOT NULL,
  summary TEXT NOT NULL,
  payload TEXT NOT NULL,            -- full submission as JSON
  status TEXT NOT NULL DEFAULT 'received',  -- received | notification_failed | spam
  turnstile TEXT NOT NULL DEFAULT 'verified', -- verified | unverified (secret not configured)
  ip_hash TEXT,                     -- salted SHA-256 of client IP (rate limiting, not identification)
  user_agent TEXT
);

CREATE INDEX IF NOT EXISTS idx_submissions_created ON submissions (created_at);
CREATE INDEX IF NOT EXISTS idx_submissions_ip ON submissions (ip_hash, created_at);

-- AgencyOS auth schema (PostgreSQL)
-- The old Prisma migration ledger is not used by this application.
DROP TABLE IF EXISTS "_prisma_migrations";

CREATE TABLE IF NOT EXISTS "User" (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS "User_email_key" ON "User" (email);

CREATE TABLE IF NOT EXISTS "RefreshSession" (
  id TEXT PRIMARY KEY,
  "tokenHash" TEXT NOT NULL UNIQUE,
  "userId" TEXT NOT NULL REFERENCES "User" (id) ON DELETE CASCADE,
  "expiresAt" TIMESTAMPTZ NOT NULL,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "RefreshSession_userId_idx" ON "RefreshSession" ("userId");
CREATE INDEX IF NOT EXISTS "RefreshSession_expiresAt_idx" ON "RefreshSession" ("expiresAt");

-- ===== Step 1: Agencies and members =====
CREATE TABLE IF NOT EXISTS "Agency" (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name VARCHAR(160) NOT NULL,
  slug VARCHAR(100) UNIQUE,
  "logoUrl" TEXT,
  website TEXT,
  timezone VARCHAR(80) NOT NULL DEFAULT 'UTC',
  settings JSONB NOT NULL DEFAULT '{}',
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "archivedAt" TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS "AgencyMember" (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "agencyId" TEXT NOT NULL REFERENCES "Agency" (id),
  "userId" TEXT NOT NULL REFERENCES "User" (id),
  role TEXT NOT NULL CHECK (role IN ('OWNER','ADMIN','EDITOR','APPROVER','VIEWER')),
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','INVITED','SUSPENDED','LEFT')),
  "joinedAt" TIMESTAMPTZ DEFAULT NOW(),
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE ("agencyId", "userId")
);

CREATE INDEX IF NOT EXISTS "AgencyMember_userId_status_idx" ON "AgencyMember" ("userId", status);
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

-- ===== Step 2: Clients =====
CREATE TABLE IF NOT EXISTS "Client" (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "agencyId" TEXT NOT NULL REFERENCES "Agency" (id),
  name VARCHAR(180) NOT NULL,
  industry VARCHAR(120),
  website TEXT,
  description TEXT,
  "brandVoice" TEXT,
  services JSONB NOT NULL DEFAULT '[]',
  "targetAudience" TEXT,
  "brandSettings" JSONB NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','ARCHIVED')),
  "createdByUserId" TEXT NOT NULL,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "archivedAt" TIMESTAMPTZ,
  UNIQUE (id, "agencyId"),
  FOREIGN KEY ("agencyId", "createdByUserId") REFERENCES "AgencyMember" ("agencyId", "userId")
);

CREATE INDEX IF NOT EXISTS "Client_agencyId_status_idx" ON "Client" ("agencyId", status);
CREATE INDEX IF NOT EXISTS "Client_agencyId_createdAt_idx" ON "Client" ("agencyId", "createdAt");  



-- ===== Step 2b: Client location and statuses =====
ALTER TABLE "Client" ADD COLUMN IF NOT EXISTS location VARCHAR(120);
ALTER TABLE "Client" DROP CONSTRAINT IF EXISTS "Client_status_check";
ALTER TABLE "Client" ADD CONSTRAINT "Client_status_check"
  CHECK (status IN ('ACTIVE','ONBOARDING','PAUSED','ARCHIVED'));


  -- ===== Step 3: Documents =====
CREATE TABLE IF NOT EXISTS "Document" (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "agencyId" TEXT NOT NULL,
  "clientId" TEXT NOT NULL,
  "uploadedByUserId" TEXT NOT NULL,
  "fileName" VARCHAR(255) NOT NULL,
  "mimeType" VARCHAR(120) NOT NULL,
  "fileSizeBytes" BIGINT NOT NULL CHECK ("fileSizeBytes" >= 0),
  "storageProvider" VARCHAR(40) NOT NULL,
  "storageKey" TEXT NOT NULL UNIQUE,
  checksum VARCHAR(128),
  category VARCHAR(80),
  status TEXT NOT NULL DEFAULT 'UPLOADED'
    CHECK (status IN ('UPLOADED','QUEUED','PROCESSING','READY','FAILED','DELETING','DELETED')),
  "errorCode" TEXT,
  "errorMessage" TEXT,
  "pageCount" INTEGER,
  "lastIndexedAt" TIMESTAMPTZ,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (id, "clientId", "agencyId"),
  FOREIGN KEY ("clientId", "agencyId") REFERENCES "Client" (id, "agencyId"),
  FOREIGN KEY ("agencyId", "uploadedByUserId") REFERENCES "AgencyMember" ("agencyId", "userId")
);

CREATE INDEX IF NOT EXISTS "Document_agency_client_status_idx" ON "Document" ("agencyId", "clientId", status);
CREATE INDEX IF NOT EXISTS "Document_client_createdAt_idx" ON "Document" ("clientId", "createdAt");


-- ===== Step 4C: Document chunks + pgvector =====
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS "DocumentChunk" (
  id               TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "agencyId"       TEXT NOT NULL,
  "clientId"       TEXT NOT NULL,
  "documentId"     TEXT NOT NULL,
  "chunkIndex"     INTEGER NOT NULL CHECK ("chunkIndex" >= 0),
  content          TEXT NOT NULL,
  "tokenCount"     INTEGER,
  embedding        vector(768),
  "embeddingModel" VARCHAR(80),
  "createdAt"      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE ("documentId", "chunkIndex"),
  FOREIGN KEY ("documentId", "clientId", "agencyId")
    REFERENCES "Document" (id, "clientId", "agencyId") ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS "DocumentChunk_agency_client_idx"
  ON "DocumentChunk" ("agencyId", "clientId");

CREATE INDEX IF NOT EXISTS "DocumentChunk_embedding_idx"
  ON "DocumentChunk" USING hnsw (embedding vector_cosine_ops);  


-- ===== Step 5B: Content drafts =====
CREATE TABLE IF NOT EXISTS "ContentDraft" (
  id                TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "agencyId"        TEXT NOT NULL,
  "clientId"        TEXT NOT NULL,
  "createdByUserId" TEXT NOT NULL,
  title             VARCHAR(200) NOT NULL,
  "contentType"     VARCHAR(30) NOT NULL DEFAULT 'OTHER'
                    CHECK ("contentType" IN ('BLOG_POST','SOCIAL_POST','EMAIL','AD_COPY','SEO_BRIEF','OTHER')),
  prompt            TEXT NOT NULL,
  body              TEXT NOT NULL CHECK (char_length(body) <= 100000),
  status            VARCHAR(30) NOT NULL DEFAULT 'DRAFT'
                    CHECK (status IN ('DRAFT','PENDING_APPROVAL','APPROVED','REJECTED','ARCHIVED')),
  sources           JSONB NOT NULL DEFAULT '[]'::jsonb,
  model             VARCHAR(80),
  "inputTokens"     INTEGER,
  "outputTokens"    INTEGER,
  version           INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  "createdAt"       TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt"       TIMESTAMPTZ NOT NULL DEFAULT now(),
  "archivedAt"      TIMESTAMPTZ,
  UNIQUE (id, "agencyId"),
  FOREIGN KEY ("clientId", "agencyId") REFERENCES "Client" (id, "agencyId"),
  FOREIGN KEY ("agencyId", "createdByUserId") REFERENCES "AgencyMember" ("agencyId", "userId")
);

CREATE INDEX IF NOT EXISTS "ContentDraft_agency_client_idx"
  ON "ContentDraft" ("agencyId", "clientId", "createdAt" DESC);

CREATE INDEX IF NOT EXISTS "ContentDraft_agency_status_idx"
  ON "ContentDraft" ("agencyId", status);

-- ===== Step 5E: studio ke liye ContentDraft =====
ALTER TABLE "ContentDraft" ADD COLUMN IF NOT EXISTS meta JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE "ContentDraft" DROP CONSTRAINT IF EXISTS "ContentDraft_contentType_check";
ALTER TABLE "ContentDraft" ADD CONSTRAINT "ContentDraft_contentType_check" CHECK ("contentType" IN (
  'BLOG_POST','BLOG_OUTLINE','META_TAGS','SOCIAL_POST','WEBSITE_COPY','PRODUCT_DESCRIPTION',
  'CONTENT_BRIEF','EMAIL','AD_COPY','SEO_BRIEF','OTHER'
));




-- ===== Step 6A: Approvals =====
CREATE TABLE IF NOT EXISTS "Approval" (
  id                  TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "agencyId"          TEXT NOT NULL,
  "clientId"          TEXT NOT NULL,
  "draftId"           TEXT NOT NULL,
  "submittedByUserId" TEXT NOT NULL,
  status              VARCHAR(30) NOT NULL DEFAULT 'PENDING'
                      CHECK (status IN ('PENDING','APPROVED','CHANGES_REQUESTED','REJECTED','CANCELLED')),
  -- Bhejte waqt ki copy: reviewer yahi dekhta hai
  title               VARCHAR(200) NOT NULL,
  "contentType"       VARCHAR(30) NOT NULL,
  body                TEXT NOT NULL CHECK (char_length(body) <= 100000),
  meta                JSONB NOT NULL DEFAULT '{}'::jsonb,
  "draftVersion"      INTEGER NOT NULL CHECK ("draftVersion" >= 1),
  "decidedByUserId"   TEXT,
  "decidedAt"         TIMESTAMPTZ,
  "decisionComment"   TEXT CHECK ("decisionComment" IS NULL OR char_length("decisionComment") <= 2000),
  "selfApproved"      BOOLEAN NOT NULL DEFAULT false,
  "createdAt"         TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt"         TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (id, "agencyId"),
  -- PENDING hai to faisla nahi hua; faisla hua hai to PENDING nahi
  CHECK ((status = 'PENDING') = ("decidedAt" IS NULL)),
  -- selfApproved sirf tab jab sach mein bhejne wale ne hi approve kiya
  CHECK (NOT "selfApproved" OR (status = 'APPROVED' AND "decidedByUserId" = "submittedByUserId")),
  FOREIGN KEY ("draftId", "agencyId") REFERENCES "ContentDraft" (id, "agencyId"),
  FOREIGN KEY ("clientId", "agencyId") REFERENCES "Client" (id, "agencyId"),
  FOREIGN KEY ("agencyId", "submittedByUserId") REFERENCES "AgencyMember" ("agencyId", "userId"),
  FOREIGN KEY ("agencyId", "decidedByUserId") REFERENCES "AgencyMember" ("agencyId", "userId")
);

-- Ek draft ka ek hi round PENDING ho sakta hai
CREATE UNIQUE INDEX IF NOT EXISTS "Approval_one_pending_per_draft"
  ON "Approval" ("draftId") WHERE status = 'PENDING';

CREATE INDEX IF NOT EXISTS "Approval_agency_status_idx"
  ON "Approval" ("agencyId", status, "createdAt" DESC);

CREATE INDEX IF NOT EXISTS "Approval_agency_client_idx"
  ON "Approval" ("agencyId", "clientId");

CREATE INDEX IF NOT EXISTS "Approval_draft_idx"
  ON "Approval" ("draftId");

-- Itihaas: sirf nayi rows jodte hain, purani kabhi badalte ya hatate nahi
CREATE TABLE IF NOT EXISTS "ApprovalEvent" (
  id            TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "agencyId"    TEXT NOT NULL,
  "approvalId"  TEXT NOT NULL,
  "actorUserId" TEXT NOT NULL,
  action        VARCHAR(30) NOT NULL
                CHECK (action IN ('SUBMITTED','APPROVED','CHANGES_REQUESTED','REJECTED','CANCELLED','COMMENTED')),
  comment       TEXT CHECK (comment IS NULL OR char_length(comment) <= 2000),
  "createdAt"   TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY ("approvalId", "agencyId") REFERENCES "Approval" (id, "agencyId"),
  FOREIGN KEY ("agencyId", "actorUserId") REFERENCES "AgencyMember" ("agencyId", "userId")
);

CREATE INDEX IF NOT EXISTS "ApprovalEvent_approval_idx"
  ON "ApprovalEvent" ("approvalId", "createdAt");



  -- ===== Step 8A: AI Agents =====
CREATE TABLE IF NOT EXISTS "Agent" (
  id                TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "agencyId"        TEXT NOT NULL REFERENCES "Agency" (id),
  name              VARCHAR(120) NOT NULL,
  description       VARCHAR(500) NOT NULL DEFAULT '',
  "templateKey"     VARCHAR(60),
  "systemPrompt"    TEXT NOT NULL CHECK (char_length("systemPrompt") BETWEEN 10 AND 8000),
  tools             JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(tools) = 'array'),
  model             VARCHAR(80),
  temperature       NUMERIC(3,2) NOT NULL DEFAULT 0.7 CHECK (temperature >= 0 AND temperature <= 2),
  status            VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
                    CHECK (status IN ('ACTIVE','PAUSED','ARCHIVED')),
  "createdByUserId" TEXT NOT NULL,
  "createdAt"       TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt"       TIMESTAMPTZ NOT NULL DEFAULT now(),
  "archivedAt"      TIMESTAMPTZ,
  UNIQUE (id, "agencyId"),
  FOREIGN KEY ("agencyId", "createdByUserId") REFERENCES "AgencyMember" ("agencyId", "userId")
);

-- Ek agency mein ek naam do active agents ka nahi
CREATE UNIQUE INDEX IF NOT EXISTS "Agent_agency_name_unique"
  ON "Agent" ("agencyId", lower(name)) WHERE "archivedAt" IS NULL;

CREATE INDEX IF NOT EXISTS "Agent_agency_status_idx"
  ON "Agent" ("agencyId", status);

CREATE TABLE IF NOT EXISTS "AgentRun" (
  id                   TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "agencyId"           TEXT NOT NULL,
  "agentId"            TEXT NOT NULL,
  "clientId"           TEXT NOT NULL,
  "triggeredByUserId"  TEXT NOT NULL,
  task                 TEXT NOT NULL CHECK (char_length(task) BETWEEN 3 AND 4000),
  status               VARCHAR(20) NOT NULL DEFAULT 'QUEUED'
                       CHECK (status IN ('QUEUED','RUNNING','SUCCEEDED','FAILED','CANCELLED')),
  output               TEXT CHECK (output IS NULL OR char_length(output) <= 100000),
  "draftId"            TEXT,
  error                VARCHAR(1000),
  model                VARCHAR(80),
  "inputTokens"        INTEGER NOT NULL DEFAULT 0,
  "outputTokens"       INTEGER NOT NULL DEFAULT 0,
  "stepCount"          INTEGER NOT NULL DEFAULT 0,
  "createdAt"          TIMESTAMPTZ NOT NULL DEFAULT now(),
  "startedAt"          TIMESTAMPTZ,
  "finishedAt"         TIMESTAMPTZ,
  UNIQUE (id, "agencyId"),
  FOREIGN KEY ("agentId", "agencyId") REFERENCES "Agent" (id, "agencyId"),
  FOREIGN KEY ("clientId", "agencyId") REFERENCES "Client" (id, "agencyId"),
  FOREIGN KEY ("agencyId", "triggeredByUserId") REFERENCES "AgencyMember" ("agencyId", "userId"),
  FOREIGN KEY ("draftId", "agencyId") REFERENCES "ContentDraft" (id, "agencyId")
);

CREATE INDEX IF NOT EXISTS "AgentRun_agency_created_idx"
  ON "AgentRun" ("agencyId", "createdAt" DESC);

CREATE INDEX IF NOT EXISTS "AgentRun_agent_idx"
  ON "AgentRun" ("agencyId", "agentId", "createdAt" DESC);

CREATE INDEX IF NOT EXISTS "AgentRun_agency_status_idx"
  ON "AgentRun" ("agencyId", status);

-- Har run ka step-by-step log (append-only, app level)
CREATE TABLE IF NOT EXISTS "AgentRunStep" (
  id             TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "agencyId"     TEXT NOT NULL,
  "runId"        TEXT NOT NULL,
  "stepIndex"    INTEGER NOT NULL CHECK ("stepIndex" >= 0),
  type           VARCHAR(20) NOT NULL CHECK (type IN ('MODEL','TOOL','ERROR')),
  "toolName"     VARCHAR(60),
  args           JSONB,
  content        TEXT CHECK (content IS NULL OR char_length(content) <= 20000),
  "inputTokens"  INTEGER NOT NULL DEFAULT 0,
  "outputTokens" INTEGER NOT NULL DEFAULT 0,
  "createdAt"    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE ("runId", "stepIndex"),
  FOREIGN KEY ("runId", "agencyId") REFERENCES "AgentRun" (id, "agencyId") ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS "AgentRunStep_run_idx"
  ON "AgentRunStep" ("agencyId", "runId", "stepIndex");
-- ===== Step 9: temporary role grants =====
ALTER TABLE "AgencyMember" ADD COLUMN IF NOT EXISTS "tempRole" TEXT
  CHECK ("tempRole" IN ('ADMIN','EDITOR','APPROVER','VIEWER'));
ALTER TABLE "AgencyMember" ADD COLUMN IF NOT EXISTS "tempRoleExpiresAt" TIMESTAMPTZ;
ALTER TABLE "AgencyMember" ADD COLUMN IF NOT EXISTS "tempRoleGrantedByUserId" TEXT;
ALTER TABLE "AgencyMember" ADD COLUMN IF NOT EXISTS "tempRoleGrantedAt" TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS "MemberRoleGrant" (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "agencyId" TEXT NOT NULL REFERENCES "Agency" (id),
  "userId" TEXT NOT NULL REFERENCES "User" (id),
  "grantedByUserId" TEXT NOT NULL REFERENCES "User" (id),
  role TEXT NOT NULL CHECK (role IN ('ADMIN','EDITOR','APPROVER','VIEWER')),
  action TEXT NOT NULL CHECK (action IN ('GRANTED','REVOKED')),
  "expiresAt" TIMESTAMPTZ,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "MemberRoleGrant_agency_user_idx"
  ON "MemberRoleGrant" ("agencyId", "userId", "createdAt");

-- ===== Step 11A: fact-check =====
ALTER TABLE "ContentDraft" ADD COLUMN IF NOT EXISTS "factCheck" JSONB;

-- ===== Step 11C: approval ke saath fact-check ki copy =====
ALTER TABLE "Approval" ADD COLUMN IF NOT EXISTS "factCheck" JSONB;

-- ===== Step 12A: password reset =====
CREATE TABLE IF NOT EXISTS "PasswordResetToken" (
  id          TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "userId"    TEXT NOT NULL REFERENCES "User" (id) ON DELETE CASCADE,
  "tokenHash" TEXT NOT NULL UNIQUE,
  "expiresAt" TIMESTAMPTZ NOT NULL,
  "usedAt"    TIMESTAMPTZ,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "PasswordResetToken_user_idx" ON "PasswordResetToken" ("userId");

-- ===== Step 12B: email se team invite =====
CREATE TABLE IF NOT EXISTS "AgencyInvite" (
  id                TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "agencyId"        TEXT NOT NULL REFERENCES "Agency" (id) ON DELETE CASCADE,
  email             VARCHAR(254) NOT NULL,
  role              VARCHAR(20) NOT NULL CHECK (role IN ('ADMIN', 'EDITOR', 'APPROVER', 'VIEWER')),
  "tokenHash"       TEXT NOT NULL UNIQUE,
  "invitedByUserId" TEXT NOT NULL REFERENCES "User" (id),
  "expiresAt"       TIMESTAMPTZ NOT NULL,
  "acceptedAt"      TIMESTAMPTZ,
  "revokedAt"       TIMESTAMPTZ,
  "createdAt"       TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- Ek email ka ek agency mein ek hi khula invite
CREATE UNIQUE INDEX IF NOT EXISTS "AgencyInvite_one_open"
  ON "AgencyInvite" ("agencyId", email) WHERE "acceptedAt" IS NULL AND "revokedAt" IS NULL;

-- ===== Step 13A: client review link (bina login approval) =====
-- Client team member nahi hota, isliye uski action mein actorUserId khali rehta hai
ALTER TABLE "ApprovalEvent" ALTER COLUMN "actorUserId" DROP NOT NULL;
ALTER TABLE "ApprovalEvent" ADD COLUMN IF NOT EXISTS "actorLabel" TEXT;

ALTER TABLE "ApprovalEvent" DROP CONSTRAINT IF EXISTS "ApprovalEvent_action_check";
ALTER TABLE "ApprovalEvent" ADD CONSTRAINT "ApprovalEvent_action_check"
  CHECK (action IN ('SUBMITTED','APPROVED','CHANGES_REQUESTED','REJECTED','CANCELLED','COMMENTED',
                    'SENT_TO_CLIENT','CLIENT_APPROVED','CLIENT_CHANGES_REQUESTED'));

ALTER TABLE "ApprovalEvent" DROP CONSTRAINT IF EXISTS "ApprovalEvent_actor_check";
ALTER TABLE "ApprovalEvent" ADD CONSTRAINT "ApprovalEvent_actor_check"
  CHECK ("actorUserId" IS NOT NULL OR action IN ('CLIENT_APPROVED','CLIENT_CHANGES_REQUESTED'));

CREATE TABLE IF NOT EXISTS "ClientReviewLink" (
  id                TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "agencyId"        TEXT NOT NULL,
  "approvalId"      TEXT NOT NULL,
  "tokenHash"       TEXT NOT NULL UNIQUE,
  "createdByUserId" TEXT NOT NULL,
  "expiresAt"       TIMESTAMPTZ NOT NULL,
  decision          VARCHAR(20) CHECK (decision IN ('APPROVED','CHANGES_REQUESTED')),
  "decisionComment" TEXT CHECK ("decisionComment" IS NULL OR char_length("decisionComment") <= 2000),
  "decidedAt"       TIMESTAMPTZ,
  "revokedAt"       TIMESTAMPTZ,
  "createdAt"       TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((decision IS NULL) = ("decidedAt" IS NULL)),
  FOREIGN KEY ("approvalId", "agencyId") REFERENCES "Approval" (id, "agencyId"),
  FOREIGN KEY ("agencyId", "createdByUserId") REFERENCES "AgencyMember" ("agencyId", "userId")
);
-- Ek approval ka ek hi khula link
CREATE UNIQUE INDEX IF NOT EXISTS "ClientReviewLink_one_open"
  ON "ClientReviewLink" ("approvalId") WHERE "decidedAt" IS NULL AND "revokedAt" IS NULL;
CREATE INDEX IF NOT EXISTS "ClientReviewLink_approval_idx"
  ON "ClientReviewLink" ("approvalId", "createdAt" DESC);

-- ===== Step 13D: notification read state =====
CREATE TABLE IF NOT EXISTS "NotificationRead" (
  "userId"          TEXT NOT NULL REFERENCES "User" (id) ON DELETE CASCADE,
  "agencyId"        TEXT NOT NULL REFERENCES "Agency" (id) ON DELETE CASCADE,
  "notificationKey" TEXT NOT NULL,
  "readAt"          TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY ("userId", "agencyId", "notificationKey")
);

-- Integrations (Slack, Email alerts). Secret (webhook) encrypted rehta hai.
CREATE TABLE IF NOT EXISTS "Integration" (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "agencyId" TEXT NOT NULL REFERENCES "Agency"(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('SLACK', 'EMAIL')),
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  "secretEncrypted" TEXT,
  events TEXT[] NOT NULL DEFAULT ARRAY['APPROVAL_SUBMITTED','APPROVAL_DECIDED','CLIENT_DECIDED'],
  "lastStatus" TEXT,
  "lastError" TEXT,
  "lastSentAt" TIMESTAMPTZ,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE ("agencyId", type)
);

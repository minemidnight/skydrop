-- Expand dropzone submission metadata and auditing
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'SUBMISSION_CREATED';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'SUBMISSION_STATUS_CHANGED';

ALTER TABLE "DropzoneSubmission" ADD COLUMN "submitterUserId" TEXT;
ALTER TABLE "DropzoneSubmission" ADD COLUMN "submitterIp" TEXT;
ALTER TABLE "DropzoneSubmission" ADD COLUMN "metadata" JSONB;

CREATE INDEX IF NOT EXISTS "DropzoneSubmission_submitterEmail_idx"
  ON "DropzoneSubmission" ("submitterEmail");
CREATE INDEX IF NOT EXISTS "DropzoneSubmission_submitterIp_idx"
  ON "DropzoneSubmission" ("submitterIp");

ALTER TABLE "DropzoneSubmission"
  ADD CONSTRAINT "DropzoneSubmission_submitterUserId_fkey"
  FOREIGN KEY ("submitterUserId")
  REFERENCES "User"("id")
  ON DELETE SET NULL
  ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "DropzoneSubmissionEvent" (
  "id" TEXT PRIMARY KEY,
  "submissionId" TEXT NOT NULL,
  "previousStatus" "SubmissionStatus",
  "nextStatus" "SubmissionStatus" NOT NULL,
  "actorId" TEXT,
  "actorEmail" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "DropzoneSubmissionEvent_submissionId_fkey"
    FOREIGN KEY ("submissionId")
    REFERENCES "DropzoneSubmission"("id")
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT "DropzoneSubmissionEvent_actorId_fkey"
    FOREIGN KEY ("actorId")
    REFERENCES "User"("id")
    ON DELETE SET NULL
    ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "DropzoneSubmissionEvent_submissionId_idx"
  ON "DropzoneSubmissionEvent" ("submissionId");
CREATE INDEX IF NOT EXISTS "DropzoneSubmissionEvent_nextStatus_idx"
  ON "DropzoneSubmissionEvent" ("nextStatus");
CREATE INDEX IF NOT EXISTS "DropzoneSubmissionEvent_createdAt_idx"
  ON "DropzoneSubmissionEvent" ("createdAt");

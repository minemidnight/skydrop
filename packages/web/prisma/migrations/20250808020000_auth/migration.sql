-- CreateTable User
CREATE TABLE IF NOT EXISTS "public"."User" (
  "id" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "User_email_key" UNIQUE ("email")
);

-- CreateTable MagicLinkToken
CREATE TABLE IF NOT EXISTS "public"."MagicLinkToken" (
  "id" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "token" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "usedAt" TIMESTAMP(3),
  CONSTRAINT "MagicLinkToken_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "MagicLinkToken_token_key" UNIQUE ("token")
);

-- Index
CREATE INDEX IF NOT EXISTS "MagicLinkToken_email_idx" ON "public"."MagicLinkToken"("email");

-- Alter Session: add optional userId and FK
ALTER TABLE "public"."Session" ADD COLUMN IF NOT EXISTS "userId" TEXT;
ALTER TABLE "public"."Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Alter SavedDropzone: add userId, make sessionId nullable
ALTER TABLE "public"."SavedDropzone" ALTER COLUMN "sessionId" DROP NOT NULL;
ALTER TABLE "public"."SavedDropzone" ADD COLUMN IF NOT EXISTS "userId" TEXT;

-- Add new unique (userId, dropzoneId)
CREATE UNIQUE INDEX IF NOT EXISTS "SavedDropzone_userId_dropzoneId_key" ON "public"."SavedDropzone"("userId", "dropzoneId");

-- Add FK to User
ALTER TABLE "public"."SavedDropzone" ADD CONSTRAINT "SavedDropzone_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;



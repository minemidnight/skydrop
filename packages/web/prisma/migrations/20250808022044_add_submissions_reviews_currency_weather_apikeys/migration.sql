-- CreateEnum
CREATE TYPE "public"."SubmissionStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "public"."DropzoneSubmission" (
    "id" TEXT NOT NULL,
    "dropzoneId" TEXT,
    "payload" JSONB NOT NULL,
    "submitterName" TEXT,
    "submitterEmail" TEXT,
    "message" TEXT,
    "status" "public"."SubmissionStatus" NOT NULL DEFAULT 'PENDING',
    "decisionNote" TEXT,
    "decidedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DropzoneSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Review" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "dropzoneId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "title" TEXT,
    "content" TEXT,
    "isAnonymous" BOOLEAN NOT NULL DEFAULT false,
    "isApproved" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Review_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."CurrencyRate" (
    "id" TEXT NOT NULL,
    "fromCode" TEXT NOT NULL,
    "toCode" TEXT NOT NULL,
    "rate" DOUBLE PRECISION NOT NULL,
    "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CurrencyRate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."WeatherData" (
    "id" TEXT NOT NULL,
    "dropzoneId" TEXT NOT NULL,
    "month" INTEGER NOT NULL,
    "avgTempCelsius" DOUBLE PRECISION,
    "avgWindSpeedKmh" DOUBLE PRECISION,
    "rainyDaysPct" DOUBLE PRECISION,
    "cloudCoverPct" DOUBLE PRECISION,
    "visibility" TEXT,
    "jumpablePhrase" TEXT,
    "jumpableDaysPct" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WeatherData_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ApiKey" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "keyValue" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "dailyLimit" INTEGER,
    "usageCount" INTEGER NOT NULL DEFAULT 0,
    "lastUsed" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ApiKey_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Review_dropzoneId_idx" ON "public"."Review"("dropzoneId");

-- CreateIndex
CREATE INDEX "Review_isApproved_idx" ON "public"."Review"("isApproved");

-- CreateIndex
CREATE UNIQUE INDEX "Review_userId_dropzoneId_key" ON "public"."Review"("userId", "dropzoneId");

-- CreateIndex
CREATE INDEX "CurrencyRate_fetchedAt_idx" ON "public"."CurrencyRate"("fetchedAt");

-- CreateIndex
CREATE UNIQUE INDEX "CurrencyRate_fromCode_toCode_key" ON "public"."CurrencyRate"("fromCode", "toCode");

-- CreateIndex
CREATE INDEX "WeatherData_dropzoneId_idx" ON "public"."WeatherData"("dropzoneId");

-- CreateIndex
CREATE UNIQUE INDEX "WeatherData_dropzoneId_month_key" ON "public"."WeatherData"("dropzoneId", "month");

-- CreateIndex
CREATE INDEX "ApiKey_provider_idx" ON "public"."ApiKey"("provider");

-- CreateIndex
CREATE UNIQUE INDEX "ApiKey_name_key" ON "public"."ApiKey"("name");

-- AddForeignKey
ALTER TABLE "public"."DropzoneSubmission" ADD CONSTRAINT "DropzoneSubmission_dropzoneId_fkey" FOREIGN KEY ("dropzoneId") REFERENCES "public"."Dropzone"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Review" ADD CONSTRAINT "Review_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Review" ADD CONSTRAINT "Review_dropzoneId_fkey" FOREIGN KEY ("dropzoneId") REFERENCES "public"."Dropzone"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WeatherData" ADD CONSTRAINT "WeatherData_dropzoneId_fkey" FOREIGN KEY ("dropzoneId") REFERENCES "public"."Dropzone"("id") ON DELETE CASCADE ON UPDATE CASCADE;

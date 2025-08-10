-- CreateTable
CREATE TABLE "public"."PartnerApiKey" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "keyHash" TEXT NOT NULL,
    "keyPrefix" TEXT NOT NULL,
    "partnerId" TEXT,
    "partnerEmail" TEXT,
    "rateLimitPerMinute" INTEGER NOT NULL DEFAULT 60,
    "rateLimitPerHour" INTEGER NOT NULL DEFAULT 1000,
    "rateLimitPerDay" INTEGER NOT NULL DEFAULT 10000,
    "totalRequests" INTEGER NOT NULL DEFAULT 0,
    "lastUsedAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "allowedEndpoints" JSONB,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "expiresAt" TIMESTAMP(3),

    CONSTRAINT "PartnerApiKey_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ApiKeyUsageLog" (
    "id" TEXT NOT NULL,
    "apiKeyId" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "method" TEXT NOT NULL,
    "userAgent" TEXT,
    "ipAddress" TEXT,
    "responseCode" INTEGER NOT NULL,
    "responseTime" INTEGER,
    "requestSize" INTEGER,
    "responseSize" INTEGER,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ApiKeyUsageLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ApiKeyRateLimit" (
    "id" TEXT NOT NULL,
    "apiKeyId" TEXT NOT NULL,
    "window" TEXT NOT NULL,
    "windowKey" TEXT NOT NULL,
    "requests" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ApiKeyRateLimit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PartnerApiKey_keyHash_key" ON "public"."PartnerApiKey"("keyHash");

-- CreateIndex
CREATE INDEX "PartnerApiKey_keyHash_idx" ON "public"."PartnerApiKey"("keyHash");

-- CreateIndex
CREATE INDEX "PartnerApiKey_isActive_idx" ON "public"."PartnerApiKey"("isActive");

-- CreateIndex
CREATE INDEX "PartnerApiKey_partnerId_idx" ON "public"."PartnerApiKey"("partnerId");

-- CreateIndex
CREATE INDEX "ApiKeyUsageLog_apiKeyId_idx" ON "public"."ApiKeyUsageLog"("apiKeyId");

-- CreateIndex
CREATE INDEX "ApiKeyUsageLog_createdAt_idx" ON "public"."ApiKeyUsageLog"("createdAt");

-- CreateIndex
CREATE INDEX "ApiKeyUsageLog_endpoint_idx" ON "public"."ApiKeyUsageLog"("endpoint");

-- CreateIndex
CREATE INDEX "ApiKeyRateLimit_apiKeyId_idx" ON "public"."ApiKeyRateLimit"("apiKeyId");

-- CreateIndex
CREATE INDEX "ApiKeyRateLimit_windowKey_idx" ON "public"."ApiKeyRateLimit"("windowKey");

-- CreateIndex
CREATE UNIQUE INDEX "ApiKeyRateLimit_apiKeyId_window_windowKey_key" ON "public"."ApiKeyRateLimit"("apiKeyId", "window", "windowKey");

-- AddForeignKey
ALTER TABLE "public"."ApiKeyUsageLog" ADD CONSTRAINT "ApiKeyUsageLog_apiKeyId_fkey" FOREIGN KEY ("apiKeyId") REFERENCES "public"."PartnerApiKey"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE "public"."Dropzone" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "region" TEXT,
    "city" TEXT,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "priceTandem" INTEGER,
    "priceAff" INTEGER,
    "website" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "description" TEXT,
    "altitudeMeters" INTEGER,
    "aircraft" JSONB,
    "facilities" JSONB,
    "isYearRound" BOOLEAN NOT NULL DEFAULT true,
    "indoorTunnel" BOOLEAN NOT NULL DEFAULT false,
    "hasAff" BOOLEAN NOT NULL DEFAULT true,
    "rating" DOUBLE PRECISION,
    "openingMonths" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Dropzone_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Session" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."SavedDropzone" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "dropzoneId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SavedDropzone_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SavedDropzone_sessionId_dropzoneId_key" ON "public"."SavedDropzone"("sessionId", "dropzoneId");

-- AddForeignKey
ALTER TABLE "public"."SavedDropzone" ADD CONSTRAINT "SavedDropzone_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "public"."Session"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."SavedDropzone" ADD CONSTRAINT "SavedDropzone_dropzoneId_fkey" FOREIGN KEY ("dropzoneId") REFERENCES "public"."Dropzone"("id") ON DELETE CASCADE ON UPDATE CASCADE;

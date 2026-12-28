-- CreateEnum
CREATE TYPE "MediaUploadPurpose" AS ENUM ('PRODUCT_IMAGE', 'READY_GIFT_COVER');

-- CreateEnum
CREATE TYPE "MediaUploadStatus" AS ENUM ('PENDING', 'READY', 'FAILED', 'DELETED');

-- CreateTable
CREATE TABLE "media_uploads" (
    "id" UUID NOT NULL,
    "product_id" UUID,
    "store_id" UUID,
    "purpose" "MediaUploadPurpose" NOT NULL,
    "status" "MediaUploadStatus" NOT NULL DEFAULT 'PENDING',
    "requested_by_id" UUID NOT NULL,
    "requested_by_actor_type" "ActorType" NOT NULL,
    "provider" VARCHAR(50) NOT NULL DEFAULT 'cloudinary',
    "storage_key" TEXT NOT NULL,
    "file_name" TEXT NOT NULL,
    "content_type" VARCHAR(100) NOT NULL,
    "declared_size_bytes" INTEGER NOT NULL,
    "actual_size_bytes" INTEGER,
    "asset_url" TEXT,
    "width" INTEGER,
    "height" INTEGER,
    "format" VARCHAR(32),
    "alt_text" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "failure_reason" TEXT,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "completed_at" TIMESTAMP(3),
    "deleted_at" TIMESTAMP(3),
    "last_webhook_event_key" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "media_uploads_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "media_uploads_storage_key_key" ON "media_uploads"("storage_key");

-- CreateIndex
CREATE INDEX "media_uploads_product_id_status_idx" ON "media_uploads"("product_id", "status");

-- CreateIndex
CREATE INDEX "media_uploads_store_id_status_idx" ON "media_uploads"("store_id", "status");

-- CreateIndex
CREATE INDEX "media_uploads_requested_by_id_requested_by_actor_type_idx" ON "media_uploads"("requested_by_id", "requested_by_actor_type");

-- CreateIndex
CREATE INDEX "media_uploads_status_expires_at_idx" ON "media_uploads"("status", "expires_at");

-- AddForeignKey
ALTER TABLE "media_uploads" ADD CONSTRAINT "media_uploads_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media_uploads" ADD CONSTRAINT "media_uploads_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "stores"("id") ON DELETE SET NULL ON UPDATE CASCADE;

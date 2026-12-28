-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "scheduled_delivery_date" DATE NOT NULL DEFAULT CURRENT_DATE;

-- CreateTable
CREATE TABLE "order_settings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "daily_order_limit" INTEGER NOT NULL DEFAULT 5,
    "updated_by_admin_id" UUID,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "order_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "orders_scheduled_delivery_date_status_idx" ON "orders"("scheduled_delivery_date", "status");

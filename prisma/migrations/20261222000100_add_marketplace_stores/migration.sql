-- Existing gift data remains available for historical orders.
ALTER TYPE "CartItemType" ADD VALUE 'PRODUCT';

CREATE TABLE "stores" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "contact" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "owner_user_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "stores_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "stores_owner_user_id_idx" ON "stores"("owner_user_id");
ALTER TABLE "stores" ADD CONSTRAINT "stores_owner_user_id_fkey"
  FOREIGN KEY ("owner_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "products" ADD COLUMN "store_id" UUID;
-- Preserve existing products under an unclaimed store for administrative reassignment.
INSERT INTO "stores" ("id", "name", "is_active", "updated_at")
SELECT '00000000-0000-4000-8000-000000000001', 'Loja inicial', true, CURRENT_TIMESTAMP
WHERE EXISTS (SELECT 1 FROM "products");
UPDATE "products" SET "store_id" = '00000000-0000-4000-8000-000000000001';
ALTER TABLE "products" ALTER COLUMN "store_id" SET NOT NULL;
CREATE INDEX "products_store_id_idx" ON "products"("store_id");
ALTER TABLE "products" ADD CONSTRAINT "products_store_id_fkey"
  FOREIGN KEY ("store_id") REFERENCES "stores"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "cart_items" ADD COLUMN "product_id" UUID;
ALTER TABLE "cart_items" ADD CONSTRAINT "cart_items_product_id_fkey"
  FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "supplier_offers" (
    "product_id" UUID NOT NULL,
    "supplier_id" UUID NOT NULL,
    "supplier_sku" TEXT NOT NULL,
    "cost_amount" INTEGER NOT NULL,
    "currency" VARCHAR(3) NOT NULL,
    "handling_days" INTEGER NOT NULL,
    "shipping_min_days" INTEGER NOT NULL,
    "shipping_max_days" INTEGER NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "supplier_offers_pkey" PRIMARY KEY ("product_id")
);
CREATE INDEX "supplier_offers_supplier_id_idx" ON "supplier_offers"("supplier_id");
ALTER TABLE "supplier_offers" ADD CONSTRAINT "supplier_offers_product_id_fkey"
  FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "supplier_offers" ADD CONSTRAINT "supplier_offers_supplier_id_fkey"
  FOREIGN KEY ("supplier_id") REFERENCES "stores"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TYPE "FulfillmentStatus" AS ENUM ('PENDING', 'SUBMITTED', 'SHIPPED', 'DELIVERED', 'CANCELLED');
CREATE TABLE "supplier_fulfillments" (
    "id" UUID NOT NULL,
    "component_id" UUID NOT NULL,
    "supplier_id" UUID NOT NULL,
    "supplier_sku" TEXT NOT NULL,
    "unit_cost_amount" INTEGER NOT NULL,
    "currency" VARCHAR(3) NOT NULL,
    "quantity" INTEGER NOT NULL,
    "status" "FulfillmentStatus" NOT NULL DEFAULT 'PENDING',
    "supplier_order_ref" TEXT,
    "tracking_code" TEXT,
    "tracking_url" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "supplier_fulfillments_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "supplier_fulfillments_component_id_key" ON "supplier_fulfillments"("component_id");
CREATE INDEX "supplier_fulfillments_supplier_id_idx" ON "supplier_fulfillments"("supplier_id");
ALTER TABLE "supplier_fulfillments" ADD CONSTRAINT "supplier_fulfillments_component_id_fkey"
  FOREIGN KEY ("component_id") REFERENCES "order_item_components"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "supplier_fulfillments" ADD CONSTRAINT "supplier_fulfillments_supplier_id_fkey"
  FOREIGN KEY ("supplier_id") REFERENCES "stores"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

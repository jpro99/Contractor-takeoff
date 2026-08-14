-- Run in Supabase SQL Editor if `prisma migrate deploy` cannot reach the DB from your machine.
-- Safe to re-run (IF NOT EXISTS / exception handlers).

CREATE TYPE "RoomSource" AS ENUM ('MANUAL', 'FIELD_SCAN', 'PLAN_TAKEOFF');

ALTER TABLE "rooms" ADD COLUMN IF NOT EXISTS "source" "RoomSource" NOT NULL DEFAULT 'MANUAL';
ALTER TABLE "rooms" ADD COLUMN IF NOT EXISTS "sort_index" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "rooms" ADD COLUMN IF NOT EXISTS "room_type_key" TEXT;
ALTER TABLE "rooms" ADD COLUMN IF NOT EXISTS "quantity_multiplier" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "rooms" ADD COLUMN IF NOT EXISTS "ceiling_height_ft" DOUBLE PRECISION;
ALTER TABLE "rooms" ADD COLUMN IF NOT EXISTS "wall_paint_sf" DOUBLE PRECISION;
ALTER TABLE "rooms" ADD COLUMN IF NOT EXISTS "ceiling_paint_sf" DOUBLE PRECISION;
ALTER TABLE "rooms" ADD COLUMN IF NOT EXISTS "walls_json" JSONB;
ALTER TABLE "rooms" ADD COLUMN IF NOT EXISTS "scan_payload_json" JSONB;
ALTER TABLE "rooms" ADD COLUMN IF NOT EXISTS "confirmed_at" TIMESTAMP(3);

CREATE TABLE IF NOT EXISTS "bid_rate_cards" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT 'Default field rates',
    "is_default" BOOLEAN NOT NULL DEFAULT true,
    "flooring_material_per_sf" DOUBLE PRECISION NOT NULL DEFAULT 3.5,
    "flooring_labor_per_sf" DOUBLE PRECISION NOT NULL DEFAULT 2.0,
    "flooring_waste_pct" DOUBLE PRECISION NOT NULL DEFAULT 10,
    "paint_wall_material_per_sf" DOUBLE PRECISION NOT NULL DEFAULT 0.45,
    "paint_wall_labor_per_sf" DOUBLE PRECISION NOT NULL DEFAULT 0.85,
    "paint_ceiling_material_per_sf" DOUBLE PRECISION NOT NULL DEFAULT 0.4,
    "paint_ceiling_labor_per_sf" DOUBLE PRECISION NOT NULL DEFAULT 0.75,
    "paint_waste_pct" DOUBLE PRECISION NOT NULL DEFAULT 8,
    "flooring_hours_per_100_sf" DOUBLE PRECISION NOT NULL DEFAULT 4,
    "paint_hours_per_100_sf" DOUBLE PRECISION NOT NULL DEFAULT 3.5,
    "labor_hourly_burden" DOUBLE PRECISION NOT NULL DEFAULT 65,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "bid_rate_cards_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "bid_rate_cards_organization_id_idx" ON "bid_rate_cards"("organization_id");

DO $$ BEGIN
  ALTER TABLE "bid_rate_cards" ADD CONSTRAINT "bid_rate_cards_organization_id_fkey"
    FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

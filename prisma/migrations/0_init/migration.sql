-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "OrgRole" AS ENUM ('OWNER', 'ADMIN', 'ESTIMATOR', 'PROJECT_MANAGER', 'SALES', 'FIELD_VERIFIER', 'REVIEWER');

-- CreateEnum
CREATE TYPE "ProjectStatus" AS ENUM ('DRAFT', 'ACTIVE', 'BIDDING', 'WON', 'LOST', 'COMPLETE', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "PlanDiscipline" AS ENUM ('ARCHITECTURAL', 'FINISH', 'FLOORING', 'REFLECTED_CEILING', 'ELEVATION', 'DETAIL', 'ALTERNATE', 'MEP', 'STRUCTURAL', 'OTHER');

-- CreateEnum
CREATE TYPE "ScaleSource" AS ENUM ('PRINTED_NOTATION', 'USER_TWO_POINT', 'USER_DIMENSION', 'USER_KNOWN_DISTANCE', 'USER_LIBRARY', 'OCR_CANDIDATE');

-- CreateEnum
CREATE TYPE "TakeoffType" AS ENUM ('LINE', 'POLYLINE', 'RECTANGLE', 'POLYGON', 'COUNT', 'POINT', 'MARKUP', 'OPENING');

-- CreateEnum
CREATE TYPE "ProductUom" AS ENUM ('SF', 'SY', 'LF', 'EA', 'ROLL', 'BOX', 'BUNDLE', 'HOUR', 'LOT');

-- CreateEnum
CREATE TYPE "EstimateState" AS ENUM ('DRAFT', 'REVIEW', 'APPROVED', 'SENT', 'WON', 'LOST');

-- CreateEnum
CREATE TYPE "TaskStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'DONE', 'CANCELLED');

-- CreateEnum
CREATE TYPE "AuditAction" AS ENUM ('QUANTITY_CHANGE', 'CALIBRATION_CHANGE', 'AI_ACCEPT', 'AI_REJECT', 'EXPORT', 'APPROVAL', 'SHEET_REVERSION', 'OTHER');

-- CreateEnum
CREATE TYPE "AiJobStatus" AS ENUM ('PENDING', 'RUNNING', 'SUCCEEDED', 'FAILED', 'CANCELLED');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "avatar_url" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organizations" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "logo_key" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "organizations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organization_members" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "role" "OrgRole" NOT NULL DEFAULT 'ESTIMATOR',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "organization_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "projects" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "client_name" TEXT,
    "job_number" TEXT,
    "status" "ProjectStatus" NOT NULL DEFAULT 'DRAFT',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "projects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_addresses" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "line1" TEXT NOT NULL,
    "line2" TEXT,
    "city" TEXT,
    "state" TEXT,
    "postal_code" TEXT,
    "country" TEXT DEFAULT 'US',

    CONSTRAINT "project_addresses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "plan_sets" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "edition" INTEGER NOT NULL DEFAULT 1,
    "revision_label" TEXT,
    "source_object_key" TEXT NOT NULL,
    "source_file_name" TEXT NOT NULL,
    "page_count" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "plan_sets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "plan_sheets" (
    "id" TEXT NOT NULL,
    "plan_set_id" TEXT NOT NULL,
    "page_index" INTEGER NOT NULL,
    "name" TEXT,
    "width_pt" DOUBLE PRECISION,
    "height_pt" DOUBLE PRECISION,
    "rotation" INTEGER NOT NULL DEFAULT 0,
    "discipline" "PlanDiscipline" NOT NULL DEFAULT 'ARCHITECTURAL',
    "thumbnail_object_key" TEXT,
    "ocr_title_block" JSONB,
    "ocr_scale_notes" JSONB,
    "is_calibrated" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "plan_sheets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sheet_versions" (
    "id" TEXT NOT NULL,
    "plan_sheet_id" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "label" TEXT,
    "data_snapshot" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sheet_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scale_detections" (
    "id" TEXT NOT NULL,
    "plan_sheet_id" TEXT NOT NULL,
    "raw_text" TEXT,
    "confidence" DOUBLE PRECISION NOT NULL,
    "candidate_json" JSONB,
    "source" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "scale_detections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "calibrations" (
    "id" TEXT NOT NULL,
    "plan_sheet_id" TEXT NOT NULL,
    "created_by_id" TEXT NOT NULL,
    "transform_json" JSONB NOT NULL,
    "real_unit" TEXT NOT NULL,
    "method" "ScaleSource" NOT NULL,
    "confidence" DOUBLE PRECISION,
    "warnings" TEXT[],
    "ocr_discrepancy" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "audit_trail" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "calibrations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sheet_ocr_blocks" (
    "id" TEXT NOT NULL,
    "plan_sheet_id" TEXT NOT NULL,
    "bounds_json" JSONB NOT NULL,
    "text" TEXT NOT NULL,
    "type" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sheet_ocr_blocks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "takeoff_layers" (
    "id" TEXT NOT NULL,
    "plan_sheet_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "color" TEXT,
    "sort_index" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "takeoff_layers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "takeoff_objects" (
    "id" TEXT NOT NULL,
    "layer_id" TEXT NOT NULL,
    "type" "TakeoffType" NOT NULL,
    "label" TEXT,
    "category" TEXT,
    "trade" TEXT,
    "color" TEXT,
    "measurement_type" TEXT,
    "notes" TEXT,
    "properties_json" JSONB,
    "is_ai_draft" BOOLEAN NOT NULL DEFAULT false,
    "ai_confidence" DOUBLE PRECISION,
    "room_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "takeoff_objects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "takeoff_vertices" (
    "id" TEXT NOT NULL,
    "takeoff_object_id" TEXT NOT NULL,
    "order_index" INTEGER NOT NULL,
    "x_doc" DOUBLE PRECISION NOT NULL,
    "y_doc" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "takeoff_vertices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rooms" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "plan_sheet_id" TEXT,
    "name" TEXT,
    "floor" TEXT,
    "phase" TEXT,
    "alternate" TEXT,
    "gross_area_sqft" DOUBLE PRECISION,
    "net_area_sqft" DOUBLE PRECISION,
    "wall_linear_ft" DOUBLE PRECISION,
    "perimeter_ft" DOUBLE PRECISION,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rooms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "room_openings" (
    "id" TEXT NOT NULL,
    "room_id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "width" DOUBLE PRECISION,
    "height" DOUBLE PRECISION,
    "count" INTEGER NOT NULL DEFAULT 1,
    "label" TEXT,

    CONSTRAINT "room_openings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_categories" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "product_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "products" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "category_id" TEXT,
    "sku" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "uom" "ProductUom" NOT NULL,
    "default_waste_factor" DOUBLE PRECISION,
    "roll_width_ft" DOUBLE PRECISION,
    "carton_coverage_sf" DOUBLE PRECISION,
    "metadata" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pricing_books" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "valid_from" TIMESTAMP(3),
    "valid_to" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pricing_books_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pricing_rules" (
    "id" TEXT NOT NULL,
    "pricing_book_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "rule_json" JSONB NOT NULL,
    "product_kind" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pricing_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "labor_rate_tables" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "pricing_book_id" TEXT,
    "name" TEXT NOT NULL,
    "rates_json" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "labor_rate_tables_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "waste_rule_tables" (
    "id" TEXT NOT NULL,
    "pricing_book_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "rules_json" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "waste_rule_tables_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "estimate_scenarios" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "pricing_book_id" TEXT,
    "name" TEXT NOT NULL,
    "state" "EstimateState" NOT NULL DEFAULT 'DRAFT',
    "pricing_config" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "estimate_scenarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "estimate_line_items" (
    "id" TEXT NOT NULL,
    "scenario_id" TEXT NOT NULL,
    "product_id" TEXT,
    "room_id" TEXT,
    "takeoff_object_id" TEXT,
    "labor_table_id" TEXT,
    "quantity_json" JSONB,
    "unit_price" DOUBLE PRECISION,
    "line_total" DOUBLE PRECISION,
    "sort_index" INTEGER NOT NULL DEFAULT 0,
    "label" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "estimate_line_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "proposals" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "scenario_id" TEXT,
    "title" TEXT NOT NULL,
    "output_object_key" TEXT,
    "branding" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "proposals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "work_orders" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "output_object_key" TEXT,
    "payload" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "work_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "installer_packets" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "output_object_key" TEXT,
    "payload" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "installer_packets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "comments" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "author_id" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "target_json" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "comments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tasks" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "status" "TaskStatus" NOT NULL DEFAULT 'OPEN',
    "created_by_id" TEXT,
    "assignee_id" TEXT,
    "due_at" TIMESTAMP(3),
    "target_json" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_events" (
    "id" TEXT NOT NULL,
    "user_id" TEXT,
    "action" "AuditAction" NOT NULL,
    "entity" TEXT,
    "entity_id" TEXT,
    "payload" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_jobs" (
    "id" TEXT NOT NULL,
    "plan_sheet_id" TEXT,
    "type" TEXT NOT NULL,
    "status" "AiJobStatus" NOT NULL DEFAULT 'PENDING',
    "provider" TEXT,
    "input_json" JSONB,
    "output_json" JSONB,
    "error" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "completed_at" TIMESTAMP(3),

    CONSTRAINT "ai_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_suggestions" (
    "id" TEXT NOT NULL,
    "job_id" TEXT NOT NULL,
    "class" TEXT NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL,
    "geometry_json" JSONB NOT NULL,
    "state" TEXT NOT NULL DEFAULT 'pending',
    "user_feedback" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_suggestions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exports" (
    "id" TEXT NOT NULL,
    "user_id" TEXT,
    "kind" TEXT NOT NULL,
    "object_key" TEXT NOT NULL,
    "meta_json" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "exports_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "organizations_slug_key" ON "organizations"("slug");

-- CreateIndex
CREATE INDEX "organization_members_organization_id_idx" ON "organization_members"("organization_id");

-- CreateIndex
CREATE UNIQUE INDEX "organization_members_user_id_organization_id_key" ON "organization_members"("user_id", "organization_id");

-- CreateIndex
CREATE INDEX "projects_organization_id_idx" ON "projects"("organization_id");

-- CreateIndex
CREATE UNIQUE INDEX "project_addresses_project_id_key" ON "project_addresses"("project_id");

-- CreateIndex
CREATE INDEX "plan_sets_project_id_idx" ON "plan_sets"("project_id");

-- CreateIndex
CREATE INDEX "plan_sheets_plan_set_id_idx" ON "plan_sheets"("plan_set_id");

-- CreateIndex
CREATE UNIQUE INDEX "plan_sheets_plan_set_id_page_index_key" ON "plan_sheets"("plan_set_id", "page_index");

-- CreateIndex
CREATE UNIQUE INDEX "sheet_versions_plan_sheet_id_version_key" ON "sheet_versions"("plan_sheet_id", "version");

-- CreateIndex
CREATE INDEX "scale_detections_plan_sheet_id_idx" ON "scale_detections"("plan_sheet_id");

-- CreateIndex
CREATE INDEX "calibrations_plan_sheet_id_idx" ON "calibrations"("plan_sheet_id");

-- CreateIndex
CREATE INDEX "sheet_ocr_blocks_plan_sheet_id_idx" ON "sheet_ocr_blocks"("plan_sheet_id");

-- CreateIndex
CREATE INDEX "takeoff_layers_plan_sheet_id_idx" ON "takeoff_layers"("plan_sheet_id");

-- CreateIndex
CREATE INDEX "takeoff_objects_layer_id_idx" ON "takeoff_objects"("layer_id");

-- CreateIndex
CREATE INDEX "takeoff_objects_room_id_idx" ON "takeoff_objects"("room_id");

-- CreateIndex
CREATE INDEX "takeoff_vertices_takeoff_object_id_order_index_idx" ON "takeoff_vertices"("takeoff_object_id", "order_index");

-- CreateIndex
CREATE INDEX "rooms_project_id_idx" ON "rooms"("project_id");

-- CreateIndex
CREATE INDEX "room_openings_room_id_idx" ON "room_openings"("room_id");

-- CreateIndex
CREATE UNIQUE INDEX "product_categories_slug_key" ON "product_categories"("slug");

-- CreateIndex
CREATE INDEX "products_organization_id_idx" ON "products"("organization_id");

-- CreateIndex
CREATE UNIQUE INDEX "products_organization_id_sku_key" ON "products"("organization_id", "sku");

-- CreateIndex
CREATE INDEX "pricing_books_organization_id_idx" ON "pricing_books"("organization_id");

-- CreateIndex
CREATE INDEX "pricing_rules_pricing_book_id_idx" ON "pricing_rules"("pricing_book_id");

-- CreateIndex
CREATE INDEX "labor_rate_tables_organization_id_idx" ON "labor_rate_tables"("organization_id");

-- CreateIndex
CREATE INDEX "waste_rule_tables_pricing_book_id_idx" ON "waste_rule_tables"("pricing_book_id");

-- CreateIndex
CREATE INDEX "estimate_scenarios_project_id_idx" ON "estimate_scenarios"("project_id");

-- CreateIndex
CREATE INDEX "estimate_line_items_scenario_id_idx" ON "estimate_line_items"("scenario_id");

-- CreateIndex
CREATE INDEX "proposals_project_id_idx" ON "proposals"("project_id");

-- CreateIndex
CREATE INDEX "proposals_scenario_id_idx" ON "proposals"("scenario_id");

-- CreateIndex
CREATE INDEX "work_orders_project_id_idx" ON "work_orders"("project_id");

-- CreateIndex
CREATE INDEX "installer_packets_project_id_idx" ON "installer_packets"("project_id");

-- CreateIndex
CREATE INDEX "comments_project_id_idx" ON "comments"("project_id");

-- CreateIndex
CREATE INDEX "tasks_project_id_idx" ON "tasks"("project_id");

-- CreateIndex
CREATE INDEX "tasks_assignee_id_idx" ON "tasks"("assignee_id");

-- CreateIndex
CREATE INDEX "audit_events_user_id_created_at_idx" ON "audit_events"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_events_entity_entity_id_idx" ON "audit_events"("entity", "entity_id");

-- CreateIndex
CREATE INDEX "ai_jobs_status_created_at_idx" ON "ai_jobs"("status", "created_at");

-- CreateIndex
CREATE INDEX "ai_jobs_plan_sheet_id_idx" ON "ai_jobs"("plan_sheet_id");

-- CreateIndex
CREATE INDEX "ai_suggestions_job_id_state_idx" ON "ai_suggestions"("job_id", "state");

-- CreateIndex
CREATE INDEX "exports_user_id_idx" ON "exports"("user_id");

-- AddForeignKey
ALTER TABLE "organization_members" ADD CONSTRAINT "organization_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_members" ADD CONSTRAINT "organization_members_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "projects" ADD CONSTRAINT "projects_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_addresses" ADD CONSTRAINT "project_addresses_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plan_sets" ADD CONSTRAINT "plan_sets_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plan_sheets" ADD CONSTRAINT "plan_sheets_plan_set_id_fkey" FOREIGN KEY ("plan_set_id") REFERENCES "plan_sets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sheet_versions" ADD CONSTRAINT "sheet_versions_plan_sheet_id_fkey" FOREIGN KEY ("plan_sheet_id") REFERENCES "plan_sheets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scale_detections" ADD CONSTRAINT "scale_detections_plan_sheet_id_fkey" FOREIGN KEY ("plan_sheet_id") REFERENCES "plan_sheets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "calibrations" ADD CONSTRAINT "calibrations_plan_sheet_id_fkey" FOREIGN KEY ("plan_sheet_id") REFERENCES "plan_sheets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "calibrations" ADD CONSTRAINT "calibrations_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sheet_ocr_blocks" ADD CONSTRAINT "sheet_ocr_blocks_plan_sheet_id_fkey" FOREIGN KEY ("plan_sheet_id") REFERENCES "plan_sheets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "takeoff_layers" ADD CONSTRAINT "takeoff_layers_plan_sheet_id_fkey" FOREIGN KEY ("plan_sheet_id") REFERENCES "plan_sheets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "takeoff_objects" ADD CONSTRAINT "takeoff_objects_layer_id_fkey" FOREIGN KEY ("layer_id") REFERENCES "takeoff_layers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "takeoff_objects" ADD CONSTRAINT "takeoff_objects_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "takeoff_vertices" ADD CONSTRAINT "takeoff_vertices_takeoff_object_id_fkey" FOREIGN KEY ("takeoff_object_id") REFERENCES "takeoff_objects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rooms" ADD CONSTRAINT "rooms_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rooms" ADD CONSTRAINT "rooms_plan_sheet_id_fkey" FOREIGN KEY ("plan_sheet_id") REFERENCES "plan_sheets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "room_openings" ADD CONSTRAINT "room_openings_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "product_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pricing_books" ADD CONSTRAINT "pricing_books_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pricing_rules" ADD CONSTRAINT "pricing_rules_pricing_book_id_fkey" FOREIGN KEY ("pricing_book_id") REFERENCES "pricing_books"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "labor_rate_tables" ADD CONSTRAINT "labor_rate_tables_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "labor_rate_tables" ADD CONSTRAINT "labor_rate_tables_pricing_book_id_fkey" FOREIGN KEY ("pricing_book_id") REFERENCES "pricing_books"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "waste_rule_tables" ADD CONSTRAINT "waste_rule_tables_pricing_book_id_fkey" FOREIGN KEY ("pricing_book_id") REFERENCES "pricing_books"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "estimate_scenarios" ADD CONSTRAINT "estimate_scenarios_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "estimate_scenarios" ADD CONSTRAINT "estimate_scenarios_pricing_book_id_fkey" FOREIGN KEY ("pricing_book_id") REFERENCES "pricing_books"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "estimate_line_items" ADD CONSTRAINT "estimate_line_items_scenario_id_fkey" FOREIGN KEY ("scenario_id") REFERENCES "estimate_scenarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "estimate_line_items" ADD CONSTRAINT "estimate_line_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "estimate_line_items" ADD CONSTRAINT "estimate_line_items_labor_table_id_fkey" FOREIGN KEY ("labor_table_id") REFERENCES "labor_rate_tables"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "estimate_line_items" ADD CONSTRAINT "estimate_line_items_takeoff_object_id_fkey" FOREIGN KEY ("takeoff_object_id") REFERENCES "takeoff_objects"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "estimate_line_items" ADD CONSTRAINT "estimate_line_items_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "proposals" ADD CONSTRAINT "proposals_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "proposals" ADD CONSTRAINT "proposals_scenario_id_fkey" FOREIGN KEY ("scenario_id") REFERENCES "estimate_scenarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_orders" ADD CONSTRAINT "work_orders_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "installer_packets" ADD CONSTRAINT "installer_packets_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comments" ADD CONSTRAINT "comments_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comments" ADD CONSTRAINT "comments_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_assignee_id_fkey" FOREIGN KEY ("assignee_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_jobs" ADD CONSTRAINT "ai_jobs_plan_sheet_id_fkey" FOREIGN KEY ("plan_sheet_id") REFERENCES "plan_sheets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_suggestions" ADD CONSTRAINT "ai_suggestions_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "ai_jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exports" ADD CONSTRAINT "exports_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

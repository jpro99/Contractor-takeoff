import { config } from "dotenv";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { OrgRole, ProductUom, ProjectStatus } from "@prisma/client";

const root = process.cwd();
config({ path: resolve(root, ".env") });
if (existsSync(resolve(root, ".env.local"))) {
  config({ path: resolve(root, ".env.local"), override: true });
}

// Pooled 6543 (DATABASE_URL) for writes; fall back to DIRECT_URL (5432) if you only set that
const connectionString = process.env.DATABASE_URL ?? process.env.DIRECT_URL;
if (!connectionString) {
  throw new Error("Set DATABASE_URL (port 6543) or DIRECT_URL (port 5432) in .env.local — see docs/SUPABASE-PRISMA-URLS.md");
}

const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const db = new PrismaClient({ adapter });

const SEED_USER_ID = "00000000-0000-0000-0000-000000000001";

async function main() {
  const user = await db.user.upsert({
    where: { id: SEED_USER_ID },
    create: {
      id: SEED_USER_ID,
      email: "dev@takeoff.local",
      name: "Local Estimator",
    },
    update: { email: "dev@takeoff.local", name: "Local Estimator" },
  });
  const org = await db.organization.upsert({
    where: { slug: "demo-gc" },
    create: { name: "Demo General Contractors", slug: "demo-gc" },
    update: {},
  });
  await db.organizationMember.upsert({
    where: { userId_organizationId: { userId: user.id, organizationId: org.id } },
    create: { userId: user.id, organizationId: org.id, role: OrgRole.OWNER },
    update: { role: OrgRole.OWNER },
  });
  const project = await db.project.upsert({
    where: { id: "prj-seed-001" },
    create: {
      id: "prj-seed-001",
      organizationId: org.id,
      name: "Seeded bid — small retail shell",
      clientName: "Example Owner LLC",
      jobNumber: "BID-1001",
      status: ProjectStatus.ACTIVE,
    },
    update: {},
  });
  await db.projectAddress.upsert({
    where: { projectId: project.id },
    create: { projectId: project.id, line1: "100 Main St", city: "Portland", state: "OR", country: "US" },
    update: { line1: "100 Main St" },
  });

  const book = await db.pricingBook.upsert({
    where: { id: "book-seed-001" },
    create: { id: "book-seed-001", organizationId: org.id, name: "2026 default book", isDefault: true },
    update: { isDefault: true },
  });

  const floor = await db.productCategory.upsert({
    where: { slug: "carpet" },
    create: { slug: "carpet", name: "Carpet" },
    update: {},
  });

  await db.product.upsert({
    where: { organizationId_sku: { organizationId: org.id, sku: "CARP-24" } },
    create: {
      organizationId: org.id,
      categoryId: floor.id,
      sku: "CARP-24",
      name: 'Cut pile carpet 24oz',
      uom: ProductUom.SF,
      defaultWasteFactor: 0.1,
    },
    update: {},
  });

  const paintCat = await db.productCategory.upsert({
    where: { slug: "paint" },
    create: { slug: "paint", name: "Paint" },
    update: {},
  });
  await db.product.upsert({
    where: { organizationId_sku: { organizationId: org.id, sku: "PAINT-INT" } },
    create: {
      organizationId: org.id,
      categoryId: paintCat.id,
      sku: "PAINT-INT",
      name: "Interior wall paint",
      uom: ProductUom.SF,
      defaultWasteFactor: 0.08,
    },
    update: {},
  });

  await db.bidRateCard.upsert({
    where: { id: "rates-seed-001" },
    create: {
      id: "rates-seed-001",
      organizationId: org.id,
      name: "Default field rates",
      isDefault: true,
    },
    update: { isDefault: true },
  });

  const existingWaste = await db.wasteRuleTable.findFirst({ where: { pricingBookId: book.id, name: "Standard carpet waste" } });
  if (!existingWaste) {
    await db.wasteRuleTable.create({
      data: { pricingBookId: book.id, name: "Standard carpet waste", rulesJson: { type: "percent", value: 10 } as object },
    });
  }

  console.log("Seeded user id (use as DEV_BYPASS_USER_ID):", user.id);
  console.log("Organization:", org.name, org.id);
  console.log("Project:", project.name, project.id);
  console.log("Default pricing book:", book.id);
}

main()
  .then(async () => {
    await db.$disconnect();
    await pool.end();
  })
  .catch(async (e) => {
    console.error(e);
    await db.$disconnect();
    await pool.end();
    process.exit(1);
  });

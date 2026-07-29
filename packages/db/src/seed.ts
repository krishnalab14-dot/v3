import "dotenv/config";

import bcrypt from "bcrypt";
import { and, eq } from "drizzle-orm";

import { db, pool } from "./client.js";
import { tenants, users } from "./schema.js";

async function main() {
  const tenantName = process.env.SEED_TENANT_NAME ?? "Demo Diagnostics";
  const tenantCode = process.env.SEED_TENANT_CODE ?? "DEMO";
  const adminName = process.env.SEED_SUPER_ADMIN_NAME ?? "System Administrator";
  const adminEmail = process.env.SEED_SUPER_ADMIN_EMAIL ?? "admin@demo.local";
  const adminPassword = process.env.SEED_SUPER_ADMIN_PASSWORD ?? "ChangeMe123!";

  const passwordHash = await bcrypt.hash(adminPassword, 12);

  const existingTenant = await db.query.tenants.findFirst({
    where: eq(tenants.code, tenantCode)
  });

  const [tenant] =
    existingTenant
      ? [existingTenant]
      : await db
          .insert(tenants)
          .values({
            name: tenantName,
            code: tenantCode,
            status: "ACTIVE"
          })
          .returning();

  if (!tenant) {
    throw new Error("Unable to create or load tenant seed record");
  }

  const existingUser = await db.query.users.findFirst({
    where: and(eq(users.tenantId, tenant.id), eq(users.email, adminEmail))
  });

  if (!existingUser) {
    await db.insert(users).values({
      tenantId: tenant.id,
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: "SUPER_ADMIN",
      status: "ACTIVE"
    });
  }

  console.info(`Seeded tenant ${tenant.code} and super admin ${adminEmail}`);
  await pool.end();
}

main().catch(async (error) => {
  console.error("Seed failed", error);
  await pool.end();
  process.exit(1);
});

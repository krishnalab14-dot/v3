import bcrypt from 'bcryptjs'
import { getDb, tenants, users } from './index'

async function main() {
  const db = getDb()

  // Create default tenant
  const [tenant] = db
    .insert(tenants)
    .values({
      name: 'Default Lab',
      code: 'DEFAULT',
    })
    .returning()
    .all()

  console.log(`✓ Created tenant: ${tenant.name} (${tenant.code})`)

  // Hash password using bcryptjs
  const passwordHash = await bcrypt.hash('admin123', 10)

  // Create SUPER_ADMIN user
  const [admin] = db
    .insert(users)
    .values({
      tenantId: tenant.id,
      name: 'Super Admin',
      email: 'admin@lims.local',
      passwordHash,
      role: 'SUPER_ADMIN',
    })
    .returning()
    .all()

  console.log(`✓ Created user: ${admin.name} (${admin.email})`)
  console.log('')
  console.log('── Seed complete ──')
  console.log(`Tenant:  ${tenant.code}`)
  console.log(`Admin:   admin@lims.local`)
}

main().catch((err) => {
  console.error('Seed failed:', err)
  process.exit(1)
})

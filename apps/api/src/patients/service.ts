import { getDb } from '@v3/db'

function raw() {
  return getDb().$client
}

/**
 * Generate the next SID (Specimen ID) atomically.
 * Format: {deptCode}{year2}-{seq6}  e.g. CL26-000001
 */
export function generateSid(tenantId: number, departmentCode: string): string {
  const db = raw()

  const year = new Date().getFullYear().toString().slice(-2)
  const prefix = departmentCode.toUpperCase()

  const existing = db
    .prepare(
      `SELECT last_sequence FROM sid_sequences 
       WHERE tenant_id = ? AND department_code = ? AND year = ?`
    )
    .get(tenantId, prefix, year) as { last_sequence: number } | undefined

  let nextSeq: number
  if (existing) {
    db.prepare(
      `UPDATE sid_sequences SET last_sequence = last_sequence + 1, updated_at = datetime('now')
       WHERE tenant_id = ? AND department_code = ? AND year = ?`
    ).run(tenantId, prefix, year)
    nextSeq = existing.last_sequence + 1
  } else {
    db.prepare(
      `INSERT INTO sid_sequences (tenant_id, department_code, prefix, year, last_sequence)
       VALUES (?, ?, ?, ?, 1)`
    ).run(tenantId, prefix, prefix, year)
    nextSeq = 1
  }

  return `${prefix}${year}-${String(nextSeq).padStart(6, '0')}`
}

/**
 * Generate the next patient display ID (P-000001)
 */
export function generatePatientId(tenantId: number): string {
  const db = raw()
  const result = db
    .prepare(
      `SELECT COALESCE(
        CAST(SUBSTR(MAX(patient_id), 3) AS INTEGER), 0
      ) as max_id FROM patients WHERE tenant_id = ?`
    )
    .get(tenantId) as { max_id: number }

  const nextId = result.max_id + 1
  return `P-${String(nextId).padStart(6, '0')}`
}

/**
 * Generate the next visit number
 */
export function generateVisitNo(tenantId: number): string {
  const db = raw()
  const result = db
    .prepare(
      `SELECT COALESCE(
        CAST(SUBSTR(MAX(visit_no), 3) AS INTEGER), 0
      ) as max_id FROM visits WHERE tenant_id = ?`
    )
    .get(tenantId) as { max_id: number }

  const nextId = result.max_id + 1
  return `V-${String(nextId).padStart(6, '0')}`
}

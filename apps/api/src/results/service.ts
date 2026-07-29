import { getDb, referenceRanges, eq, and } from '@v3/db'

type Flag = 'NORMAL' | 'ABNORMAL' | 'HIGH' | 'LOW' | 'CRITICAL_HIGH' | 'CRITICAL_LOW' | 'PENDING'

/**
 * Compute the flag for a parameter value based on reference ranges.
 * Matches by gender and age from the patient data.
 */
export function computeFlag(
  parameterId: number,
  value: string,
  dataType: string,
  patientGender?: string | null,
  patientAge?: number | null,
): Flag {
  if (dataType !== 'NUMERIC' || !value) {
    return 'PENDING'
  }

  const numValue = parseFloat(value)
  if (isNaN(numValue)) return 'PENDING'

  const db = getDb()

  // Find matching reference range
  const ranges = db.select().from(referenceRanges)
    .where(and(
      eq(referenceRanges.parameterId, parameterId),
      eq(referenceRanges.isActive, true),
    ))
    .all() as Array<{
      id: number
      gender: string
      ageFrom: number | null
      ageTo: number | null
      low: string | null
      high: string | null
      criticalLow: string | null
      criticalHigh: string | null
    }>

  // Find best matching range
  const matched = ranges.find((r) => {
    if (r.gender !== 'ALL' && r.gender !== patientGender) return false
    if (r.ageFrom != null && patientAge != null && patientAge < r.ageFrom) return false
    if (r.ageTo != null && patientAge != null && patientAge > r.ageTo) return false
    return true
  })

  if (!matched) return 'PENDING'

  // Check critical ranges first
  if (matched.criticalLow) {
    const cl = parseFloat(matched.criticalLow)
    if (!isNaN(cl) && numValue < cl) return 'CRITICAL_LOW'
  }
  if (matched.criticalHigh) {
    const ch = parseFloat(matched.criticalHigh)
    if (!isNaN(ch) && numValue > ch) return 'CRITICAL_HIGH'
  }

  // Check normal ranges
  if (matched.low && matched.high) {
    const low = parseFloat(matched.low)
    const high = parseFloat(matched.high)
    if (!isNaN(low) && !isNaN(high)) {
      if (numValue < low) return 'LOW'
      if (numValue > high) return 'HIGH'
      return 'NORMAL'
    }
  }

  return 'PENDING'
}

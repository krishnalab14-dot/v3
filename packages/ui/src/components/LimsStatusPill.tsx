import { LimsBadge } from './LimsBadge'

const statusConfig: Record<string, { color: 'warning' | 'info' | 'purple' | 'success' | 'danger' | 'primary'; label: string }> = {
  PENDING_COLLECTION: { color: 'warning', label: 'Pending Collection' },
  COLLECTED: { color: 'info', label: 'Collected' },
  RECEIVED: { color: 'purple', label: 'Received' },
  ACCEPTED: { color: 'success', label: 'Accepted' },
  REJECTED: { color: 'danger', label: 'Rejected' },
  RECOLLECTION_REQUESTED: { color: 'primary', label: 'Recollection Requested' },
  PENDING: { color: 'warning', label: 'Pending' },
  IN_PROGRESS: { color: 'info', label: 'In Progress' },
  ENTERED: { color: 'purple', label: 'Entered' },
  VERIFIED: { color: 'primary', label: 'Verified' },
  APPROVED: { color: 'success', label: 'Approved' },
  AMENDED: { color: 'warning', label: 'Amended' },
  CANCELLED: { color: 'danger', label: 'Cancelled' },
  DRAFT: { color: 'warning', label: 'Draft' },
  PARTIAL: { color: 'info', label: 'Partial' },
  FINAL: { color: 'success', label: 'Final' },
  DISPATCHED: { color: 'success', label: 'Dispatched' },
  ACTIVE: { color: 'success', label: 'Active' },
  INACTIVE: { color: 'danger', label: 'Inactive' },
  LOCKED: { color: 'warning', label: 'Locked' },
  SUSPENDED: { color: 'warning', label: 'Suspended' },
}

export interface LimsStatusPillProps {
  status: string
  className?: string
}

export function LimsStatusPill({ status, className = '' }: LimsStatusPillProps) {
  const config = statusConfig[status] ?? { color: 'default' as const, label: status }
  return (
    <LimsBadge variant={config.color} size="sm" dot className={className}>
      {config.label}
    </LimsBadge>
  )
}

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  LimsPageHeader,
  LimsCard,
  LimsInput,
  LimsSelect,
  LimsTable,
  LimsBadge,
  type Column,
} from '@v3/ui'
import { trpc } from '../../lib/trpc'

const statusOptions = [
  { value: '', label: 'All Statuses' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'PAID', label: 'Paid' },
  { value: 'PARTIAL', label: 'Partial' },
  { value: 'OVERDUE', label: 'Overdue' },
  { value: 'REFUNDED', label: 'Refunded' },
]

const modeLabels: Record<string, string> = {
  CASH: 'Cash',
  CARD: 'Card',
  UPI: 'UPI',
  BANK_TRANSFER: 'Bank Transfer',
  CREDIT: 'Credit',
  INSURANCE: 'Insurance',
  CORPORATE: 'Corporate',
}

const statusVariants: Record<string, 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info'> = {
  PENDING: 'warning',
  PAID: 'success',
  PARTIAL: 'info',
  OVERDUE: 'danger',
  CANCELLED: 'default',
  REFUNDED: 'default',
}

export default function BillingWorklist() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const { data: invoices, isLoading } = trpc.billing.invoiceWorklist.useQuery({
    search: search || undefined,
    status: (statusFilter as 'PENDING' | 'PAID' | 'PARTIAL' | 'OVERDUE') || undefined,
  })

  const data = (invoices || []) as Array<Record<string, unknown>>

  const columns: Column<Record<string, unknown>>[] = [
    {
      key: 'invoiceNo',
      header: 'Invoice',
      render: (r) => (
        <span className="font-mono text-sm font-medium text-brand-700">{String(r.invoiceNo)}</span>
      ),
    },
    {
      key: 'sid',
      header: 'SID',
      render: (r) => <span className="font-mono text-xs text-gray-500">{String(r.sid)}</span>,
    },
    {
      key: 'patientName',
      header: 'Patient',
      render: (r) => (
        <div>
          <span className="text-gray-900">{String(r.patientName)}</span>
          <span className="text-xs text-gray-400 ml-2">{String(r.patientId)}</span>
        </div>
      ),
    },
    {
      key: 'totalAmount',
      header: 'Total',
      render: (r) => <span className="font-medium text-gray-900">₹{Number(r.totalAmount).toFixed(2)}</span>,
    },
    {
      key: 'paidAmount',
      header: 'Paid',
      render: (r) => (
        <span className={Number(r.paidAmount) > 0 ? 'text-emerald-600 font-medium' : 'text-gray-400'}>
          ₹{Number(r.paidAmount).toFixed(2)}
        </span>
      ),
    },
    {
      key: 'dueAmount',
      header: 'Due',
      render: (r) => {
        const due = Number(r.dueAmount)
        return (
          <span className={due > 0 ? 'text-red-600 font-medium' : 'text-gray-400'}>
            ₹{due.toFixed(2)}
          </span>
        )
      },
    },
    {
      key: 'billingMode',
      header: 'Mode',
      render: (r) => (
        <span className="text-xs text-gray-500">{modeLabels[String(r.billingMode)] || String(r.billingMode)}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <LimsBadge variant={statusVariants[String(r.status)] || 'default'}>
          {String(r.status)}
        </LimsBadge>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <LimsPageHeader
        title="Billing"
        subtitle="Invoices, payments, and dues tracking"
      />

      <LimsCard padding="md">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <LimsInput
              placeholder="Search by invoice number or patient name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              icon={
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              }
            />
          </div>
          <div className="w-full sm:w-48">
            <LimsSelect
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={statusOptions}
            />
          </div>
        </div>
      </LimsCard>

      <LimsTable
        columns={columns}
        data={data}
        keyExtractor={(r) => r.id as number}
        loading={isLoading}
        emptyMessage="No invoices found."
        onRowClick={(r) => navigate(`/billing/${r.id}`)}
        striped
      />
    </div>
  )
}

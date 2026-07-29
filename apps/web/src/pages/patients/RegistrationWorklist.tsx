import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  LimsPageHeader,
  LimsButton,
  LimsCard,
  LimsInput,
  LimsSelect,
  LimsTable,
  LimsStatusPill,
  type Column,
} from '@v3/ui'
import { trpc } from '../../lib/trpc'

const statusOptions = [
  { value: '', label: 'All Statuses' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'COLLECTED', label: 'Collected' },
  { value: 'RECEIVED', label: 'Received' },
  { value: 'PROCESSING', label: 'Processing' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

export default function RegistrationWorklist() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const { data: registrations, isLoading } = trpc.patients.worklist.useQuery({
    search: search || undefined,
    status: (statusFilter as 'PENDING' | 'COLLECTED' | 'RECEIVED' | 'PROCESSING' | 'COMPLETED' | 'CANCELLED') || undefined,
  })

  const data = (registrations || []) as Array<Record<string, unknown>>

  const columns: Column<Record<string, unknown>>[] = [
    {
      key: 'sid',
      header: 'SID',
      render: (r) => <span className="font-mono text-sm font-medium text-brand-700">{String(r.sid)}</span>,
    },
    {
      key: 'patientName',
      header: 'Patient',
      render: (r) => (
        <div>
          <span className="font-medium text-gray-900">{String(r.patientName)}</span>
          <span className="text-xs text-gray-400 ml-2">{String(r.patientId)}</span>
        </div>
      ),
    },
    {
      key: 'orderDate',
      header: 'Date',
      render: (r) => {
        const d = String(r.orderDate || '')
        return <span className="text-gray-500">{d.split('T')[0]}</span>
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <LimsStatusPill status={String(r.status)} />,
    },
    {
      key: 'paymentStatus',
      header: 'Payment',
      render: (r) => <LimsStatusPill status={String(r.paymentStatus)} />,
    },
    {
      key: 'netAmount',
      header: 'Amount',
      render: (r) => {
        const amt = r.netAmount as number
        return <span className="font-medium">₹{(amt || 0).toFixed(2)}</span>
      },
    },
  ]

  return (
    <div className="space-y-6">
      <LimsPageHeader
        title="Registrations"
        subtitle="View and manage patient registrations"
        actions={
          <LimsButton onClick={() => navigate('/registrations/new')}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            New Registration
          </LimsButton>
        }
      />

      <LimsCard padding="md">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <LimsInput
              placeholder="Search by SID or patient name..."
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
        emptyMessage="No registrations found."
        onRowClick={(r) => navigate(`/registrations/${r.sid}`)}
        striped
      />
    </div>
  )
}

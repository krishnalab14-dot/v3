import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  LimsPageHeader,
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
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'ENTERED', label: 'Entered' },
  { value: 'VERIFIED', label: 'Verified' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'AMENDED', label: 'Amended' },
]

export default function ResultWorklist() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const { data: results, isLoading } = trpc.results.worklist.useQuery({
    search: search || undefined,
    status: (statusFilter as 'PENDING' | 'IN_PROGRESS' | 'ENTERED' | 'VERIFIED' | 'APPROVED' | 'AMENDED') || undefined,
  })

  const data = (results || []) as Array<Record<string, unknown>>

  const columns: Column<Record<string, unknown>>[] = [
    {
      key: 'sid',
      header: 'SID',
      render: (r) => <span className="font-mono text-sm font-medium text-brand-700">{String(r.sid)}</span>,
    },
    {
      key: 'testName',
      header: 'Test',
      render: (r) => <span className="font-medium text-gray-900">{String(r.testName)}</span>,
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
    { key: 'department', header: 'Dept', className: 'text-gray-500' },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <LimsStatusPill status={String(r.status)} />,
    },
    {
      key: 'isAmended',
      header: '',
      render: (r) => r.isAmended ? <LimsStatusPill status="AMENDED" /> : null,
    },
  ]

  return (
    <div className="space-y-6">
      <LimsPageHeader
        title="Result Entry"
        subtitle="Enter, verify, and approve test results"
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
        emptyMessage="No results found."
        onRowClick={(r) => navigate(`/results/${r.orderTestId}`)}
        striped
      />
    </div>
  )
}

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  LimsPageHeader,
  LimsCard,
  LimsInput,
  LimsSelect,
  LimsTable,
  LimsStatusPill,
  LimsBadge,
  LimsButton,
  type Column,
} from '@v3/ui'
import { trpc } from '../../lib/trpc'

const statusOptions = [
  { value: '', label: 'All Statuses' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'PARTIAL', label: 'Partial' },
  { value: 'FINAL', label: 'Final' },
  { value: 'DISPATCHED', label: 'Dispatched' },
  { value: 'AMENDED', label: 'Amended' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

export default function ReportWorklist() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const { data: reports, isLoading } = trpc.reports.worklist.useQuery({
    search: search || undefined,
    status: (statusFilter as 'DRAFT' | 'FINAL' | 'DISPATCHED' | 'AMENDED') || undefined,
  })

  const data = (reports || []) as Array<Record<string, unknown>>

  const columns: Column<Record<string, unknown>>[] = [
    {
      key: 'reportNo',
      header: 'Report No.',
      render: (r) => (
        <span className="font-mono text-sm font-medium text-brand-700">
          {String(r.reportNo)}
        </span>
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
      key: 'status',
      header: 'Status',
      render: (r) => (
        <div className="flex items-center gap-2">
          <LimsStatusPill status={String(r.status)} />
          {!!r.isPartial && <LimsBadge variant="warning" size="sm">Partial</LimsBadge>}
          {!!r.isAmended && <LimsBadge variant="danger" size="sm">Amended</LimsBadge>}
        </div>
      ),
    },
    {
      key: 'generatedAt',
      header: 'Generated',
      render: (r) => (
        <span className="text-sm text-gray-500">
          {r.generatedAt ? String(r.generatedAt).split('T')[0] : '-'}
        </span>
      ),
    },
    {
      key: 'finalizedAt',
      header: 'Finalized',
      render: (r) => (
        <span className="text-sm text-gray-500">
          {r.finalizedAt ? String(r.finalizedAt).split('T')[0] : '-'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      render: (r) => (
        <LimsButton
          variant="ghost"
          size="sm"
          onClick={(e: React.MouseEvent) => {
            e.stopPropagation()
            navigate(`/reports/${r.id}`)
          }}
        >
          View
        </LimsButton>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <LimsPageHeader
        title="Diagnostic Reports"
        subtitle="Generate, finalize, and dispatch patient reports"
      />

      <LimsCard padding="md">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <LimsInput
              placeholder="Search by report number or patient name..."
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
        emptyMessage="No reports found. Generate a report from a completed registration."
        onRowClick={(r) => navigate(`/reports/${r.id}`)}
        striped
      />
    </div>
  )
}

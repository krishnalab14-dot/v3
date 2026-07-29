import { useState } from 'react'
import {
  LimsPageHeader,
  LimsButton,
  LimsCard,
  LimsInput,
  LimsSelect,
  LimsTable,
  LimsStatusPill,
  LimsBadge,
  type Column,
} from '@v3/ui'
import { trpc } from '../../lib/trpc'

const statusOptions = [
  { value: '', label: 'All Statuses' },
  { value: 'PENDING_COLLECTION', label: 'Pending Collection' },
  { value: 'COLLECTED', label: 'Collected' },
  { value: 'RECEIVED', label: 'Received' },
  { value: 'ACCEPTED', label: 'Accepted' },
  { value: 'REJECTED', label: 'Rejected' },
]

export default function CollectionWorklist() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('PENDING_COLLECTION')
  const [selectedIds, setSelectedIds] = useState<number[]>([])

  const { data: samples, isLoading } = trpc.samples.worklist.useQuery({
    status: (statusFilter as 'PENDING_COLLECTION' | 'COLLECTED' | 'RECEIVED' | 'ACCEPTED' | 'REJECTED') || undefined,
    search: search || undefined,
  })

  const bulkCollect = trpc.samples.bulkCollect.useMutation({
    onSuccess: () => { setSelectedIds([]) },
  })

  const data = (samples || []) as Array<Record<string, unknown>>

  const columns: Column<Record<string, unknown>>[] = [
    {
      key: 'select',
      header: '',
      render: (s) => {
        const id = s.id as number
        const canCollect = s.status === 'PENDING_COLLECTION'
        return (
          <input
            type="checkbox"
            checked={selectedIds.includes(id)}
            disabled={!canCollect}
            onChange={() => {
              setSelectedIds(prev =>
                prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id],
              )
            }}
            className="w-4 h-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
          />
        )
      },
      headerClassName: 'w-10',
    },
    {
      key: 'sid',
      header: 'SID',
      render: (s) => <span className="font-mono text-sm font-medium text-brand-700">{String(s.sid)}</span>,
    },
    {
      key: 'patientName',
      header: 'Patient',
      render: (s) => (
        <div>
          <span className="font-medium text-gray-900">{String(s.patientName)}</span>
          <span className="text-xs text-gray-400 ml-2">{String(s.patientId)}</span>
        </div>
      ),
    },
    {
      key: 'sampleTypeName',
      header: 'Sample Type',
      className: 'text-gray-500',
    },
    {
      key: 'barcode',
      header: 'Barcode',
      render: (s) => s.barcode
        ? <span className="font-mono text-xs text-gray-600">{String(s.barcode)}</span>
        : <span className="text-gray-300">—</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (s) => <LimsStatusPill status={String(s.status)} />,
    },
  ]

  return (
    <div className="space-y-6">
      <LimsPageHeader
        title="Sample Collection"
        subtitle="Collect, receive, and accession patient samples"
        actions={
          selectedIds.length > 0 ? (
            <div className="flex items-center gap-3">
              <LimsBadge variant="primary">{selectedIds.length} selected</LimsBadge>
              <LimsButton
                onClick={() => bulkCollect.mutate({ sampleIds: selectedIds })}
                loading={bulkCollect.isPending}
              >
                Collect Selected ({selectedIds.length})
              </LimsButton>
            </div>
          ) : undefined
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
        keyExtractor={(s) => s.id as number}
        loading={isLoading}
        emptyMessage="No samples found."
        striped
      />
    </div>
  )
}

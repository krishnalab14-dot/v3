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
  LimsBadge,
  type Column,
} from '@v3/ui'
import { trpc } from '../../lib/trpc'

const typeOptions = [
  { value: '', label: 'All Types' },
  { value: 'HOSPITAL', label: 'Hospital' },
  { value: 'DOCTOR', label: 'Doctor' },
  { value: 'LAB', label: 'Lab' },
  { value: 'CORPORATE', label: 'Corporate' },
  { value: 'INSURANCE', label: 'Insurance' },
]

const typeColors: Record<string, 'info' | 'success' | 'purple' | 'primary' | 'warning'> = {
  HOSPITAL: 'info',
  DOCTOR: 'success',
  LAB: 'purple',
  CORPORATE: 'primary',
  INSURANCE: 'warning',
}

export default function ReferralList() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')

  const { data: referrals, isLoading } = trpc.referrals.list.useQuery({
    search: search || undefined,
    type: (typeFilter as 'HOSPITAL' | 'DOCTOR' | 'LAB' | 'CORPORATE' | 'INSURANCE') || undefined,
  })

  const data = (referrals || []) as Array<Record<string, unknown>>

  const columns: Column<Record<string, unknown>>[] = [
    {
      key: 'code',
      header: 'Code',
      render: (item) => (
        <span className="font-mono text-xs text-gray-500">{String(item.code)}</span>
      ),
    },
    {
      key: 'name',
      header: 'Name',
      render: (item) => (
        <span className="font-medium text-gray-900">{String(item.name)}</span>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      render: (item) => (
        <LimsBadge variant={typeColors[String(item.type)] || 'default'} size="sm">
          {String(item.type)}
        </LimsBadge>
      ),
    },
    { key: 'city', header: 'City', className: 'text-gray-500' },
    { key: 'mobile', header: 'Mobile', className: 'text-gray-500' },
    {
      key: 'commissionPercent',
      header: 'Commission',
      render: (item) => {
        const c = item.commissionPercent as number | null
        return <span className="text-gray-500">{c != null ? `${c}%` : '—'}</span>
      },
    },
    {
      key: 'isActive',
      header: 'Status',
      render: (item) => (
        <LimsStatusPill status={item.isActive ? 'ACTIVE' : 'INACTIVE'} />
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <LimsPageHeader
        title="Referral Partners"
        subtitle="Manage hospitals, doctors, labs, corporate clients, and insurance payers"
        actions={
          <LimsButton onClick={() => navigate('/referrals/new')}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add Referral
          </LimsButton>
        }
      />

      <LimsCard padding="md">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <LimsInput
              placeholder="Search by name, code, or mobile..."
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
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              options={typeOptions}
            />
          </div>
        </div>
      </LimsCard>

      <LimsTable
        columns={columns}
        data={data}
        keyExtractor={(item) => item.id as number}
        loading={isLoading}
        emptyMessage="No referral partners found."
        onRowClick={(item) => navigate(`/referrals/${item.id}`)}
        striped
      />
    </div>
  )
}

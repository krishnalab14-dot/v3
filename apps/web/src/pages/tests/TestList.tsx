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

export default function TestList() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<number | undefined>()
  const [activeFilter, setActiveFilter] = useState<string>('active')

  const { data: tests, isLoading } = trpc.tests.list.useQuery({
    search: search || undefined,
    categoryId: categoryFilter,
    isActive: activeFilter === 'active' ? true : activeFilter === 'all' ? undefined : false,
  })

  const { data: categories } = trpc.tests.listCategories.useQuery()

  const testsData = (tests || []) as Array<Record<string, unknown>>

  const columns: Column<Record<string, unknown>>[] = [
    {
      key: 'code',
      header: 'Code',
      render: (item: Record<string, unknown>) => (
        <span className={`font-mono text-xs ${!item.isActive ? 'text-gray-400' : 'text-gray-700'}`}>
          {String(item.code)}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Test Name',
      render: (item: Record<string, unknown>) => (
        <span className={`font-medium ${!item.isActive ? 'text-gray-400' : 'text-gray-900'}`}>
          {String(item.name)}
        </span>
      ),
    },
    {
      key: 'categoryName',
      header: 'Category',
      className: 'text-gray-500',
    },
    {
      key: 'department',
      header: 'Department',
      className: 'text-gray-500',
    },
    {
      key: 'tatMinutes',
      header: 'TAT',
      render: (item: Record<string, unknown>) => (
        <span className="text-gray-500">{item.tatMinutes ? `${item.tatMinutes}m` : '—'}</span>
      ),
    },
    {
      key: 'price',
      header: 'Price',
      render: (item: Record<string, unknown>) => {
        const price = item.price as number | null
        return (
          <span className="text-gray-700 font-medium">
            {price != null ? `₹${price.toFixed(2)}` : '—'}
          </span>
        )
      },
    },
    {
      key: 'isActive',
      header: 'Status',
      render: (item: Record<string, unknown>) => (
        <LimsStatusPill status={item.isActive ? 'ACTIVE' : 'INACTIVE'} />
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <LimsPageHeader
        title="Test Master"
        subtitle="Manage lab tests, parameters, and reference ranges"
        actions={
          <LimsButton onClick={() => navigate('/tests/new')}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add Test
          </LimsButton>
        }
      />

      {/* Filters */}
      <LimsCard padding="md">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <LimsInput
              placeholder="Search tests by name or code..."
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
              value={activeFilter}
              onChange={(e) => setActiveFilter(e.target.value)}
              options={[
                { value: 'active', label: 'Active Only' },
                { value: 'all', label: 'All Tests' },
                { value: 'inactive', label: 'Inactive Only' },
              ]}
            />
          </div>
          <div className="w-full sm:w-48">
            <LimsSelect
              value={categoryFilter?.toString() || ''}
              onChange={(e) => setCategoryFilter(e.target.value ? Number(e.target.value) : undefined)}
              placeholder="All Categories"
              options={(categories || []).map((c: { id: number; name: string }) => ({
                value: c.id.toString(),
                label: c.name,
              }))}
            />
          </div>
        </div>
      </LimsCard>

      {/* Table */}
      <LimsTable
        columns={columns}
        data={testsData}
        keyExtractor={(item: Record<string, unknown>) => item.id as number}
        loading={isLoading}
        emptyMessage="No tests found. Click 'Add Test' to create one."
        onRowClick={(item: Record<string, unknown>) => navigate(`/tests/${item.id}`)}
        striped
      />
    </div>
  )
}

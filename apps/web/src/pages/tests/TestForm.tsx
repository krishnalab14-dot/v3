import { useState, useEffect, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  LimsPageHeader,
  LimsButton,
  LimsInput,
  LimsSelect,
  LimsGrid,
  LimsBadge,
  LimsDialog,
  LimsFormSection,
  LimsTable,
  LimsLoadingState,
  LimsEmptyState,
} from '@v3/ui'
import { trpc } from '../../lib/trpc'
import type { Column } from '@v3/ui'

interface Parameter {
  id?: number
  name: string
  code: string
  unitId?: number
  dataType: 'NUMERIC' | 'TEXT' | 'SELECT'
  options?: string
  sortOrder: number
  isActive?: boolean | number
}

interface ReferenceRange {
  id?: number
  parameterId?: number
  gender: 'M' | 'F' | 'ALL'
  ageFrom?: number
  ageTo?: number
  low?: string
  high?: string
  criticalLow?: string
  criticalHigh?: string
}

export default function TestForm() {
  const { id } = useParams()
  const isEdit = !!id
  const navigate = useNavigate()

  // Form state
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [categoryId, setCategoryId] = useState<number | undefined>()
  const [department, setDepartment] = useState('')
  const [sampleTypeId, setSampleTypeId] = useState<number | undefined>()
  const [methodologyId, setMethodologyId] = useState<number | undefined>()
  const [tatMinutes, setTatMinutes] = useState<number | undefined>()
  const [price, setPrice] = useState<number | undefined>()
  const [description, setDescription] = useState('')

  // Parameters
  const [parameters, setParameters] = useState<Parameter[]>([])
  const [paramDialogOpen, setParamDialogOpen] = useState(false)
  const [editingParam, setEditingParam] = useState<Parameter | null>(null)

  // Reference ranges
  const [rangeDialogOpen, setRangeDialogOpen] = useState(false)
  const [, setEditingRangeForParam] = useState<number | null>(null)
  const [ranges, setRanges] = useState<ReferenceRange[]>([])

  // Load data
  const { data: categories } = trpc.tests.listCategories.useQuery()
  const { data: sampleTypes } = trpc.tests.listSampleTypes.useQuery()
  const { data: methodologies } = trpc.tests.listMethodologies.useQuery()
  const { data: units } = trpc.tests.listUnits.useQuery()
  const { data: existingTest } = trpc.tests.getById.useQuery({ id: Number(id) }, { enabled: isEdit })
  const { data: existingParams } = trpc.tests.listParameters.useQuery(
    { testMasterId: Number(id) },
    { enabled: isEdit },
  )

  const createMutation = trpc.tests.create.useMutation({
    onSuccess: (data: { id: number }) => navigate(`/tests/${data.id}`),
  })
  const updateMutation = trpc.tests.update.useMutation({
    onSuccess: () => navigate('/tests'),
  })
  // Parameter mutations available for future server-side persistence

  // Populate form when editing
  useEffect(() => {
    if (existingTest) {
      setCode(existingTest.code)
      setName(existingTest.name)
      setCategoryId(existingTest.categoryId ?? undefined)
      setDepartment(existingTest.department ?? '')
      setSampleTypeId(existingTest.sampleTypeId ?? undefined)
      setMethodologyId(existingTest.methodologyId ?? undefined)
      setTatMinutes(existingTest.tatMinutes ?? undefined)
      setPrice(existingTest.price ?? undefined)
      setDescription(existingTest.description ?? '')
    }
  }, [existingTest])

  useEffect(() => {
    if (existingParams) setParameters(existingParams)
  }, [existingParams])

  // ─── Submit ──────────────────────────────────────────────────────────────────
  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (isEdit) {
      updateMutation.mutate({
        id: Number(id),
        data: { code, name, categoryId, department, sampleTypeId, methodologyId, tatMinutes, price, description },
      })
    } else {
      createMutation.mutate({ code, name, categoryId, department, sampleTypeId, methodologyId, tatMinutes, price, description })
    }
  }

  // ─── Parameter Dialog ────────────────────────────────────────────────────────
  function openNewParam() {
    setEditingParam({ name: '', code: '', dataType: 'TEXT', sortOrder: parameters.length })
    setParamDialogOpen(true)
  }

  function openEditParam(param: Parameter) {
    setEditingParam(param)
    setParamDialogOpen(true)
  }

  function saveParam() {
    if (!editingParam) return
    const trimmedName = editingParam.name.trim()
    if (!trimmedName) return

    if (editingParam.id) {
      setParameters(parameters.map((p) => (p.id === editingParam.id ? editingParam : p)))
    } else {
      setParameters([...parameters, { ...editingParam, name: trimmedName }])
    }
    setParamDialogOpen(false)
    setEditingParam(null)
  }

  // ─── Reference Ranges ────────────────────────────────────────────────────────
  function openRangesForParam(paramId: number) {
    setEditingRangeForParam(paramId)
    setRanges([])
    setRangeDialogOpen(true)
  }

  function addRange() {
    setRanges([...ranges, { gender: 'ALL', low: '', high: '' }])
  }

  function updateRange(idx: number, updates: Partial<ReferenceRange>) {
    setRanges(ranges.map((r, i) => (i === idx ? { ...r, ...updates } : r)))
  }

  function removeRange(idx: number) {
    setRanges(ranges.filter((_, i) => i !== idx))
  }

  const paramColumns: Column<Parameter>[] = [
    { key: 'sortOrder', header: '#', className: 'w-12 text-gray-400' },
    { key: 'name', header: 'Parameter', render: (p) => <span className="font-medium">{p.name}</span> },
    { key: 'code', header: 'Code', render: (p) => <span className="font-mono text-xs text-gray-500">{p.code}</span> },
    {
      key: 'dataType',
      header: 'Type',
      render: (p) => <LimsBadge variant={p.dataType === 'NUMERIC' ? 'info' : p.dataType === 'SELECT' ? 'purple' : 'default'} size="sm">{p.dataType}</LimsBadge>,
    },
    {
      key: 'actions',
      header: '',
      render: (p) => (
        <div className="flex gap-2 justify-end">
          <LimsButton variant="ghost" size="sm" onClick={() => openEditParam(p)}>Edit</LimsButton>
          <LimsButton variant="ghost" size="sm" onClick={() => openRangesForParam(p.id!)}>
            Ranges
          </LimsButton>
        </div>
      ),
    },
  ]

  return (
    <div className="max-w-4xl space-y-6">
      <LimsPageHeader
        title={isEdit ? 'Edit Test' : 'New Test'}
        subtitle={isEdit ? `Editing: ${existingTest?.name}` : 'Create a new lab test'}
        actions={
          <div className="flex gap-3">
            <LimsButton variant="secondary" onClick={() => navigate('/tests')}>Cancel</LimsButton>
            <LimsButton onClick={handleSubmit} loading={createMutation.isPending || updateMutation.isPending}>
              {isEdit ? 'Save Changes' : 'Create Test'}
            </LimsButton>
          </div>
        }
      />

      {isEdit && !existingTest ? (
        <LimsLoadingState text="Loading test..." />
      ) : (
        <>
          {/* Basic Info */}
          <LimsFormSection title="Basic Information" description="Core details for the lab test">
            <LimsGrid cols={2}>
              <LimsInput label="Test Code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g. CBC001" required />
              <LimsInput label="Test Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Complete Blood Count" required />
            </LimsGrid>
            <LimsGrid cols={2}>
              <LimsSelect
                label="Category"
                value={categoryId?.toString() || ''}
                onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : undefined)}
                placeholder="Select category"
                options={(categories || []).map((c: { id: number; name: string }) => ({ value: c.id.toString(), label: c.name }))}
              />
              <LimsInput label="Department" value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="e.g. Hematology" />
            </LimsGrid>
            <LimsGrid cols={3}>
              <LimsSelect
                label="Sample Type"
                value={sampleTypeId?.toString() || ''}
                onChange={(e) => setSampleTypeId(e.target.value ? Number(e.target.value) : undefined)}
                placeholder="Select"
                options={(sampleTypes || []).map((s: { id: number; name: string }) => ({ value: s.id.toString(), label: s.name }))}
              />
              <LimsSelect
                label="Methodology"
                value={methodologyId?.toString() || ''}
                onChange={(e) => setMethodologyId(e.target.value ? Number(e.target.value) : undefined)}
                placeholder="Select"
                options={(methodologies || []).map((m: { id: number; name: string }) => ({ value: m.id.toString(), label: m.name }))}
              />
              <LimsInput label="TAT (minutes)" type="number" value={tatMinutes ?? ''} onChange={(e) => setTatMinutes(e.target.value ? Number(e.target.value) : undefined)} />
            </LimsGrid>
            <LimsGrid cols={2}>
              <LimsInput label="Price (₹)" type="number" step="0.01" value={price ?? ''} onChange={(e) => setPrice(e.target.value ? Number(e.target.value) : undefined)} />
              <LimsInput label="Description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional notes" />
            </LimsGrid>
          </LimsFormSection>

          {/* Parameters */}
          <LimsFormSection
            title="Test Parameters"
            description="Define the parameters/results this test produces"
          >
            <LimsTable
              columns={paramColumns}
              data={parameters}
              keyExtractor={(p: Parameter) => p.id || `new-${parameters.indexOf(p)}`}
              emptyMessage="No parameters defined. Add parameters for this test."
            />
            <div className="pt-3">
              <LimsButton variant="secondary" size="sm" onClick={openNewParam}>
                + Add Parameter
              </LimsButton>
            </div>
          </LimsFormSection>
        </>
      )}

      {/* Parameter Dialog */}
      <LimsDialog
        open={paramDialogOpen}
        onClose={() => { setParamDialogOpen(false); setEditingParam(null) }}
        title={editingParam?.id ? 'Edit Parameter' : 'New Parameter'}
        size="md"
        footer={
          <>
            <LimsButton variant="secondary" onClick={() => { setParamDialogOpen(false); setEditingParam(null) }}>Cancel</LimsButton>
            <LimsButton onClick={saveParam}>Save Parameter</LimsButton>
          </>
        }
      >
        {editingParam && (
          <div className="space-y-4">
            <LimsGrid cols={2}>
              <LimsInput label="Parameter Name" value={editingParam.name} onChange={(e) => setEditingParam({ ...editingParam, name: e.target.value })} placeholder="e.g. Hemoglobin" required />
              <LimsInput label="Code" value={editingParam.code} onChange={(e) => setEditingParam({ ...editingParam, code: e.target.value })} placeholder="e.g. HGB" required />
            </LimsGrid>
            <LimsGrid cols={2}>
              <LimsSelect
                label="Data Type"
                value={editingParam.dataType}
                onChange={(e) => setEditingParam({ ...editingParam, dataType: e.target.value as 'NUMERIC' | 'TEXT' | 'SELECT' })}
                options={[
                  { value: 'NUMERIC', label: 'Numeric' },
                  { value: 'TEXT', label: 'Text' },
                  { value: 'SELECT', label: 'Select (Dropdown)' },
                ]}
              />
              <LimsSelect
                label="Unit"
                value={editingParam.unitId?.toString() || ''}
                onChange={(e) => setEditingParam({ ...editingParam, unitId: e.target.value ? Number(e.target.value) : undefined })}
                placeholder="Select unit"
                options={(units || []).map((u: { id: number; name: string }) => ({ value: u.id.toString(), label: u.name }))}
              />
            </LimsGrid>
            {editingParam.dataType === 'SELECT' && (
              <LimsInput
                label="Options (comma-separated)"
                value={editingParam.options || ''}
                onChange={(e) => setEditingParam({ ...editingParam, options: e.target.value })}
                placeholder="e.g. Positive,Negative,Borderline"
                helperText="Enter each option separated by commas"
              />
            )}
            <LimsInput
              label="Sort Order"
              type="number"
              value={editingParam.sortOrder}
              onChange={(e) => setEditingParam({ ...editingParam, sortOrder: Number(e.target.value) })}
            />
          </div>
        )}
      </LimsDialog>

      {/* Reference Range Dialog */}
      <LimsDialog
        open={rangeDialogOpen}
        onClose={() => setRangeDialogOpen(false)}
        title="Reference Ranges"
        size="lg"
        footer={
          <LimsButton variant="secondary" onClick={() => setRangeDialogOpen(false)}>Done</LimsButton>
        }
      >
        {ranges.length === 0 ? (
          <LimsEmptyState
            title="No ranges defined"
            description="Add reference ranges for different genders and age groups."
            action={<LimsButton size="sm" onClick={addRange}>Add Range</LimsButton>}
          />
        ) : (
          <div className="space-y-3">
            {ranges.map((range, idx) => (
              <div key={idx} className="flex flex-wrap gap-2 items-end p-3 bg-gray-50 rounded-lg">
                <LimsSelect
                  value={range.gender}
                  onChange={(e) => updateRange(idx, { gender: e.target.value as 'M' | 'F' | 'ALL' })}
                  options={[
                    { value: 'ALL', label: 'All' },
                    { value: 'M', label: 'Male' },
                    { value: 'F', label: 'Female' },
                  ]}
                />
                <div className="flex items-center gap-1 text-sm text-gray-500">
                  <input type="number" placeholder="Age from" className="w-16 px-2 py-1.5 border rounded text-sm" value={range.ageFrom ?? ''} onChange={(e) => updateRange(idx, { ageFrom: e.target.value ? Number(e.target.value) : undefined })} />
                  <span>-</span>
                  <input type="number" placeholder="Age to" className="w-16 px-2 py-1.5 border rounded text-sm" value={range.ageTo ?? ''} onChange={(e) => updateRange(idx, { ageTo: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                <LimsInput placeholder="Low" value={range.low ?? ''} onChange={(e) => updateRange(idx, { low: e.target.value })} />
                <LimsInput placeholder="High" value={range.high ?? ''} onChange={(e) => updateRange(idx, { high: e.target.value })} />
                <LimsInput placeholder="Critical Low" value={range.criticalLow ?? ''} onChange={(e) => updateRange(idx, { criticalLow: e.target.value })} />
                <LimsInput placeholder="Critical High" value={range.criticalHigh ?? ''} onChange={(e) => updateRange(idx, { criticalHigh: e.target.value })} />
                <LimsButton variant="ghost" size="sm" onClick={() => removeRange(idx)}>
                  <svg className="w-4 h-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </LimsButton>
              </div>
            ))}
            <LimsButton variant="secondary" size="sm" onClick={addRange}>+ Add Range</LimsButton>
          </div>
        )}
      </LimsDialog>
    </div>
  )
}

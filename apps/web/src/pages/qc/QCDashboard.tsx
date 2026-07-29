import { useState } from 'react'
import {
  LimsPageHeader,
  LimsCard,
  LimsButton,
  LimsBadge,
  LimsTable,
  LimsStatusPill,
  LimsDialog,
  LimsSelect,
  type Column,
} from '@v3/ui'
import { trpc } from '../../lib/trpc'

const levelColors: Record<string, 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info'> = {
  LEVEL_1: 'info',
  LEVEL_2: 'primary',
  LEVEL_3: 'warning',
  LOW: 'warning',
  NORMAL: 'success',
  HIGH: 'danger',
}

export default function QCDashboard() {
  const [runDialogOpen, setRunDialogOpen] = useState(false)
  const [newRun, setNewRun] = useState({ materialId: '', batchId: '', notes: '', param1Name: 'Control', param1Value: '' })
  const [resolveDialogOpen, setResolveDialogOpen] = useState(false)
  const [selectedFailureId, setSelectedFailureId] = useState<number | null>(null)
  const [correctiveAction, setCorrectiveAction] = useState('')

  const { data: materials } = trpc.qc.listMaterials.useQuery({ isActive: true })
  const { data: runs, isLoading: runsLoading } = trpc.qc.listRuns.useQuery({ limit: 50 })
  const { data: rules } = trpc.qc.listRules.useQuery()
  const createRun = trpc.qc.createRun.useMutation()
  const resolveFailure = trpc.qc.resolveFailure.useMutation()
  const utils = trpc.useUtils()

  const runsData = (runs || []) as Array<Record<string, unknown>>
  const materialsData = (materials || []) as Array<Record<string, unknown>>

  const runColumns: Column<Record<string, unknown>>[] = [
    {
      key: 'runNo',
      header: 'Run',
      render: (r) => <span className="font-mono font-medium text-brand-700">{String(r.runNo)}</span>,
    },
    { key: 'materialName', header: 'Material', className: 'text-gray-900' },
    {
      key: 'runDate', header: 'Date',
      render: (r) => <span className="text-sm text-gray-500">{String(r.runDate || '').split('T')[0]}</span>,
    },
    {
      key: 'status', header: 'Status',
      render: (r) => <LimsStatusPill status={String(r.status)} />,
    },
  ]

  const materialColumns: Column<Record<string, unknown>>[] = [
    {
      key: 'name', header: 'Material',
      render: (r) => (
        <div>
          <span className="font-medium text-gray-900">{String(r.name)}</span>
          <span className="text-xs text-gray-400 ml-2 font-mono">{String(r.code)}</span>
        </div>
      ),
    },
    { key: 'lotNo', header: 'Lot No', className: 'font-mono text-sm text-gray-500' },
    {
      key: 'level', header: 'Level',
      render: (r) => <LimsBadge variant={levelColors[String(r.level)] || 'default'} size="sm">{String(r.level)}</LimsBadge>,
    },
    {
      key: 'mean', header: 'Mean',
      render: (r) => <span className="text-gray-700">{r.mean !== null ? Number(r.mean).toFixed(2) : '-'}</span>,
    },
    {
      key: 'sd', header: 'SD',
      render: (r) => <span className="text-gray-700">{r.sd !== null ? Number(r.sd).toFixed(2) : '-'}</span>,
    },
    {
      key: 'expiryDate', header: 'Expiry',
      render: (r) => {
        const exp = String(r.expiryDate || '')
        const isExpired = exp && new Date(exp) < new Date()
        return <span className={isExpired ? 'text-red-600' : 'text-gray-500'}>{exp.split('T')[0]}</span>
      },
    },
  ]

  function handleCreateRun() {
    if (!newRun.materialId || !newRun.param1Value) return
    createRun.mutate({
      materialId: Number(newRun.materialId),
      batchId: newRun.batchId ? Number(newRun.batchId) : undefined,
      notes: newRun.notes || undefined,
      results: [
        { parameterName: newRun.param1Name, value: Number(newRun.param1Value) },
      ],
    }, {
      onSuccess: () => {
        utils.qc.listRuns.invalidate()
        utils.qc.leveyJenningsData.invalidate()
        setRunDialogOpen(false)
        setNewRun({ materialId: '', batchId: '', notes: '', param1Name: 'Control', param1Value: '' })
      },
    })
  }

  function handleResolve() {
    if (!selectedFailureId || !correctiveAction.trim()) return
    resolveFailure.mutate({
      failureId: selectedFailureId,
      correctiveAction,
    }, {
      onSuccess: () => {
        utils.qc.listRuns.invalidate()
        setResolveDialogOpen(false)
        setCorrectiveAction('')
        setSelectedFailureId(null)
      },
    })
  }

  return (
    <div className="space-y-6">
      <LimsPageHeader
        title="Quality Control"
        subtitle="Internal QC tracking, Westgard rules, and Levey-Jennings analysis"
        actions={
          <LimsButton variant="primary" onClick={() => setRunDialogOpen(true)}>
            Record QC Run
          </LimsButton>
        }
      />

      {/* QC Materials */}
      <LimsCard header={<h3 className="text-base font-semibold text-gray-900">QC Materials</h3>}>
        <LimsTable
          columns={materialColumns}
          data={materialsData}
          keyExtractor={(r) => r.id as number}
          loading={false}
          emptyMessage="No QC materials configured."
          striped
        />
      </LimsCard>

      {/* QC Runs */}
      <LimsCard header={<h3 className="text-base font-semibold text-gray-900">QC Runs</h3>}>
        <LimsTable
          columns={runColumns}
          data={runsData}
          keyExtractor={(r) => r.id as number}
          loading={runsLoading}
          emptyMessage="No QC runs recorded."
          striped
        />
      </LimsCard>

      {/* QC Rules */}
      <LimsCard header={<h3 className="text-base font-semibold text-gray-900">Active Westgard Rules</h3>}>
        {!rules || rules.length === 0 ? (
          <p className="text-sm text-gray-400">No rules configured. Default rules (1-2S, 1-3S) are applied automatically.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {(rules as Array<Record<string, unknown>>).map((rule) => (
              <div key={rule.id as number} className="px-3 py-2 bg-gray-50 rounded-lg text-sm">
                <span className="font-mono font-medium text-brand-700">{String(rule.ruleCode)}</span>
                <span className="text-gray-500 ml-2">{String(rule.name)}</span>
              </div>
            ))}
          </div>
        )}
      </LimsCard>

      {/* Record QC Run Dialog */}
      <LimsDialog
        open={runDialogOpen}
        onClose={() => setRunDialogOpen(false)}
        title="Record QC Run"
        size="md"
        footer={
          <>
            <LimsButton variant="secondary" onClick={() => setRunDialogOpen(false)}>Cancel</LimsButton>
            <LimsButton variant="primary" onClick={handleCreateRun} loading={createRun.isPending}
              disabled={!newRun.materialId || !newRun.param1Value}>
              Record Run
            </LimsButton>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">QC Material *</label>
            <LimsSelect
              value={newRun.materialId}
              onChange={(e) => setNewRun({ ...newRun, materialId: e.target.value })}
              options={[
                { value: '', label: 'Select material...' },
                ...materialsData.map((m) => ({ value: String(m.id), label: `${String(m.name)} (${String(m.code)})` })),
              ]}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Parameter Name</label>
              <input value={newRun.param1Name} onChange={(e) => setNewRun({ ...newRun, param1Name: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Value *</label>
              <input type="number" step="any" value={newRun.param1Value}
                onChange={(e) => setNewRun({ ...newRun, param1Value: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea value={newRun.notes} onChange={(e) => setNewRun({ ...newRun, notes: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg min-h-[60px]" />
          </div>
        </div>
      </LimsDialog>

      {/* Resolve Failure Dialog */}
      <LimsDialog
        open={resolveDialogOpen}
        onClose={() => setResolveDialogOpen(false)}
        title="Resolve QC Failure"
        size="md"
        footer={
          <>
            <LimsButton variant="secondary" onClick={() => setResolveDialogOpen(false)}>Cancel</LimsButton>
            <LimsButton variant="primary" onClick={handleResolve} loading={resolveFailure.isPending} disabled={!correctiveAction.trim()}>
              Resolve
            </LimsButton>
          </>
        }
      >
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Corrective Action Taken *</label>
          <textarea value={correctiveAction} onChange={(e) => setCorrectiveAction(e.target.value)}
            placeholder="Describe the corrective action taken..."
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg min-h-[100px]" />
        </div>
      </LimsDialog>
    </div>
  )
}

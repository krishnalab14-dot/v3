import { useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  LimsPageHeader,
  LimsButton,
  LimsCard,
  LimsBadge,
  LimsLoadingState,
  LimsEmptyState,
  LimsStatusPill,
  LimsDialog,
  LimsSelect,
} from '@v3/ui'
import { trpc } from '../../lib/trpc'

export default function ReportPreview() {
  const { id } = useParams()
  const [finalizeDialogOpen, setFinalizeDialogOpen] = useState(false)
  const [dispatchDialogOpen, setDispatchDialogOpen] = useState(false)
  const [amendDialogOpen, setAmendDialogOpen] = useState(false)
  const [dispatchMode, setDispatchMode] = useState('PRINT')
  const [recipient, setRecipient] = useState('')
  const [amendReason, setAmendReason] = useState('')
  const [finalizeNotes, setFinalizeNotes] = useState('')

  const { data: preview, isLoading } = trpc.reports.getById.useQuery(
    { id: Number(id) },
    { enabled: !!id },
  )
  const generateMut = trpc.reports.generate.useMutation()
  const finalizeMut = trpc.reports.finalize.useMutation()
  const dispatchMut = trpc.reports.dispatch.useMutation()
  const amendMut = trpc.reports.amend.useMutation()
  const utils = trpc.useUtils()

  const report = (preview?.report || {}) as Record<string, unknown>
  const order = (preview?.order || {}) as Record<string, unknown>
  const patient = (preview?.patient || {}) as Record<string, unknown>
  const visit = (preview?.visit || {}) as Record<string, unknown>
  const status = String(report.status || 'DRAFT')

  // Fetch full preview data when report is finalized/dispatched
  const { data: fullPreview } = trpc.reports.preview.useQuery(
    { reportId: Number(id) },
    { enabled: !!id && (status === 'FINAL' || status === 'DISPATCHED' || status === 'AMENDED') },
  )

  const testResults = (fullPreview?.testResults || []) as Array<Record<string, unknown>>

  function handleGenerate() {
    generateMut.mutate(
      { orderId: order.id as number },
      {
        onSuccess: () => {
          utils.reports.getById.invalidate()
        },
      },
    )
  }

  function handleFinalize() {
    finalizeMut.mutate(
      { reportId: Number(id), notes: finalizeNotes || undefined },
      {
        onSuccess: () => {
          utils.reports.getById.invalidate()
          utils.reports.preview.invalidate()
          setFinalizeDialogOpen(false)
          setFinalizeNotes('')
        },
      },
    )
  }

  function handleDispatch() {
    dispatchMut.mutate(
      {
        reportId: Number(id),
        dispatchMode: dispatchMode as 'PRINT' | 'EMAIL' | 'WHATSAPP' | 'SMS' | 'PORTAL' | 'API',
        recipient: recipient || undefined,
      },
      {
        onSuccess: () => {
          utils.reports.getById.invalidate()
          utils.reports.preview.invalidate()
          setDispatchDialogOpen(false)
          setRecipient('')
        },
      },
    )
  }

  function handleAmend() {
    if (!amendReason.trim()) return
    amendMut.mutate(
      { reportId: Number(id), reason: amendReason },
      {
        onSuccess: () => {
          utils.reports.getById.invalidate()
          setAmendDialogOpen(false)
          setAmendReason('')
        },
      },
    )
  }

  const isLoading_ = isLoading || generateMut.isPending

  return (
    <div className="max-w-5xl space-y-6">
      <LimsPageHeader
        title={String(report.reportNo || 'Report Preview')}
        subtitle={`Status: ${status.replace(/_/g, ' ')}`}
        actions={
          <div className="flex gap-2 flex-wrap">
            {status === 'DRAFT' && (
              <LimsButton onClick={handleGenerate} loading={generateMut.isPending}>
                Generate Report
              </LimsButton>
            )}
            {(status === 'DRAFT') && (
              <LimsButton variant="primary" onClick={() => setFinalizeDialogOpen(true)}>
                Finalize & Lock
              </LimsButton>
            )}
            {(status === 'FINAL') && (
              <LimsButton variant="primary" onClick={() => setDispatchDialogOpen(true)}>
                Dispatch
              </LimsButton>
            )}
            {(status === 'FINAL' || status === 'DISPATCHED') && (
              <LimsButton variant="secondary" onClick={() => setAmendDialogOpen(true)}>
                Amend
              </LimsButton>
            )}
          </div>
        }
      />

      {isLoading_ || !preview ? (
        <LimsLoadingState text="Loading report..." />
      ) : (
        <>
          {/* Patient & Order Info */}
          <LimsCard header={<h3 className="text-base font-semibold text-gray-900">Patient Information</h3>}>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide">Patient Name</p>
                <p className="text-sm font-medium text-gray-900">{String(patient.name || '-')}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide">Patient ID</p>
                <p className="text-sm font-mono text-gray-900">{String(patient.patientId || '-')}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide">Age / Gender</p>
                <p className="text-sm text-gray-900">
                  {patient.age ? `${String(patient.age)} yrs` : '-'} / {String(patient.gender || '-')}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide">Mobile</p>
                <p className="text-sm text-gray-900">{String(patient.mobile || '-')}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide">SID</p>
                <p className="text-sm font-mono text-gray-900">{String(order.sid || '-')}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide">Collection Date</p>
                <p className="text-sm text-gray-900">
                  {order.collectionDate ? String(order.collectionDate).split('T')[0] : '-'}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide">Report No.</p>
                <p className="text-sm font-mono text-brand-700 font-medium">{String(report.reportNo || '-')}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide">Referral</p>
                <p className="text-sm text-gray-900">{String(visit.referralName || 'Self')}</p>
              </div>
            </div>
          </LimsCard>

          {/* Test Results */}
          <LimsCard
            header={
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-gray-900">Test Results</h3>
                <LimsStatusPill status={status} />
              </div>
            }
          >
            {status === 'DRAFT' && !fullPreview ? (
              <div className="text-center py-8">
                <p className="text-gray-500">Click <strong>Generate Report</strong> to build from approved results.</p>
              </div>
            ) : testResults.length === 0 ? (
              <LimsEmptyState
                title="No results found"
                description="This order has no approved test results yet."
              />
            ) : (
              <div className="space-y-6">
                {testResults.map((test, idx) => (
                  <div key={idx}>
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <h4 className="text-sm font-semibold text-gray-900">{String(test.testName)}</h4>
                        <p className="text-xs text-gray-400">{String(test.testCode)}</p>
                      </div>
                      <LimsStatusPill status={String(test.status)} />
                    </div>
                    {Array.isArray(test.parameters) && test.parameters.length > 0 && (
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-gray-200">
                            <th className="text-left py-2 text-xs text-gray-400 font-medium">Parameter</th>
                            <th className="text-right py-2 text-xs text-gray-400 font-medium">Result</th>
                            <th className="text-center py-2 text-xs text-gray-400 font-medium">Flag</th>
                            <th className="text-center py-2 text-xs text-gray-400 font-medium">Ref. Range</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(test.parameters as Array<Record<string, unknown>>).map((param, pidx) => (
                            <tr key={pidx} className="border-b border-gray-50">
                              <td className="py-2">
                                <span className="text-gray-700">{String(param.parameterName)}</span>
                                <span className="text-xs text-gray-400 ml-1">
                                  {!!param.unitName ? `(${String(param.unitName)})` : ''}
                                </span>
                              </td>
                              <td className={`py-2 text-right font-medium ${
                                String(param.flag) === 'HIGH' || String(param.flag) === 'LOW'
                                  ? 'text-amber-700'
                                  : String(param.flag).startsWith('CRITICAL')
                                  ? 'text-red-700 font-bold'
                                  : 'text-gray-900'
                              }`}>
                                {String(param.value || '-')}
                              </td>
                              <td className="py-2 text-center">
                                {!!param.flag && String(param.flag) !== 'PENDING' && String(param.flag) !== 'NORMAL' && (
                                  <LimsBadge
                                    variant={
                                      String(param.flag) === 'HIGH' || String(param.flag) === 'LOW' ? 'warning'
                                      : String(param.flag).startsWith('CRITICAL') ? 'danger'
                                      : 'default'
                                    }
                                    size="sm"
                                  >
                                    {String(param.flag)}
                                  </LimsBadge>
                                )}
                              </td>
                              <td className="py-2 text-center text-gray-500 text-xs">                              {!!param.refLow && !!param.refHigh
                                  ? `${String(param.refLow)} – ${String(param.refHigh)}`
                                  : '-'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                ))}
              </div>
            )}
          </LimsCard>

          {/* Dispatch History */}
          {status !== 'DRAFT' && (
            <LimsCard header={<h3 className="text-base font-semibold text-gray-900">Dispatch Info</h3>}>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-wide">Generated</p>
                  <p className="text-gray-900">
                    {report.generatedAt ? String(report.generatedAt).split('T')[0] : '-'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-wide">Finalized</p>
                  <p className="text-gray-900">
                    {report.finalizedAt ? String(report.finalizedAt).split('T')[0] : '-'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-wide">Dispatched</p>
                  <p className="text-gray-900">
                    {report.dispatchedAt ? String(report.dispatchedAt).split('T')[0] : '-'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-wide">Amended</p>
                  <p className="text-gray-900">
                    {report.amendedAt ? String(report.amendedAt).split('T')[0] : '-'}
                  </p>
                </div>
              </div>
              {!!report.amendmentReason && (
                <div className="mt-3 p-3 bg-amber-50 rounded-lg text-sm text-amber-700">
                  <strong>Amendment reason:</strong> {String(report.amendmentReason)}
                </div>
              )}
            </LimsCard>
          )}
        </>
      )}

      {/* Finalize Dialog */}
      <LimsDialog
        open={finalizeDialogOpen}
        onClose={() => { setFinalizeDialogOpen(false); setFinalizeNotes('') }}
        title="Finalize Report"
        size="md"
        footer={
          <>
            <LimsButton variant="secondary" onClick={() => setFinalizeDialogOpen(false)}>Cancel</LimsButton>
            <LimsButton variant="primary" onClick={handleFinalize} loading={finalizeMut.isPending}>
              Finalize & Lock
            </LimsButton>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-blue-600 bg-blue-50 p-3 rounded-lg">
            Finalizing will create an immutable snapshot of the report. Once finalized, the report content cannot be changed — only amended with an audit trail.
          </p>
          {!!report.isPartial && (
            <p className="text-sm text-amber-600 bg-amber-50 p-3 rounded-lg">
              This is a <strong>partial report</strong>. Some tests for this order are still pending approval.
            </p>
          )}
          <textarea
            value={finalizeNotes}
            onChange={(e) => setFinalizeNotes(e.target.value)}
            placeholder="Optional notes to include in the report..."
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg min-h-[80px] resize-y"
          />
        </div>
      </LimsDialog>

      {/* Dispatch Dialog */}
      <LimsDialog
        open={dispatchDialogOpen}
        onClose={() => { setDispatchDialogOpen(false); setRecipient('') }}
        title="Dispatch Report"
        size="md"
        footer={
          <>
            <LimsButton variant="secondary" onClick={() => setDispatchDialogOpen(false)}>Cancel</LimsButton>
            <LimsButton variant="primary" onClick={handleDispatch} loading={dispatchMut.isPending}>
              Dispatch
            </LimsButton>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Dispatch Mode</label>
            <LimsSelect
              value={dispatchMode}
              onChange={(e) => setDispatchMode(e.target.value)}
              options={[
                { value: 'PRINT', label: 'Print' },
                { value: 'EMAIL', label: 'Email' },
                { value: 'WHATSAPP', label: 'WhatsApp' },
                { value: 'SMS', label: 'SMS' },
                { value: 'PORTAL', label: 'Patient Portal' },
                { value: 'API', label: 'API / Integration' },
              ]}
            />
          </div>
          {dispatchMode !== 'PRINT' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Recipient</label>
              <input
                type="text"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                placeholder={dispatchMode === 'EMAIL' ? 'email@example.com' : 'Phone number...'}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
              />
            </div>
          )}
          {dispatchMode === 'PRINT' && (
            <p className="text-sm text-gray-500">Marking as dispatched via print. The browser print dialog will be triggered.</p>
          )}
        </div>
      </LimsDialog>

      {/* Amend Dialog */}
      <LimsDialog
        open={amendDialogOpen}
        onClose={() => { setAmendDialogOpen(false); setAmendReason('') }}
        title="Amend Report"
        size="md"
        footer={
          <>
            <LimsButton variant="secondary" onClick={() => setAmendDialogOpen(false)}>Cancel</LimsButton>
            <LimsButton variant="primary" onClick={handleAmend} loading={amendMut.isPending} disabled={!amendReason.trim()}>
              Submit Amendment
            </LimsButton>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-amber-600 bg-amber-50 p-3 rounded-lg">
            Amendments are tracked in the audit trail. After amending, you will need to update results and generate a new report version.
          </p>
          <textarea
            value={amendReason}
            onChange={(e) => setAmendReason(e.target.value)}
            placeholder="Reason for amendment (required)..."
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg min-h-[80px] resize-y"
            required
          />
        </div>
      </LimsDialog>
    </div>
  )
}

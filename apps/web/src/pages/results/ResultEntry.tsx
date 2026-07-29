import { useState, useEffect } from 'react'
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
} from '@v3/ui'
import { trpc } from '../../lib/trpc'

const flagColors: Record<string, string> = {
  NORMAL: 'text-emerald-600 bg-emerald-50',
  HIGH: 'text-red-600 bg-red-50 font-bold',
  LOW: 'text-amber-600 bg-amber-50 font-bold',
  CRITICAL_HIGH: 'text-red-700 bg-red-100 font-bold animate-pulse',
  CRITICAL_LOW: 'text-red-700 bg-red-100 font-bold animate-pulse',
  ABNORMAL: 'text-amber-600 bg-amber-50',
  PENDING: 'text-gray-400',
}

export default function ResultEntry() {
  const { orderTestId } = useParams()
  const [values, setValues] = useState<Record<number, string>>({})
  const [amendDialogOpen, setAmendDialogOpen] = useState(false)
  const [amendReason, setAmendReason] = useState('')
  const [amendValues, setAmendValues] = useState<Record<number, string>>({})

  const { data, isLoading } = trpc.results.getByOrderTestId.useQuery(
    { orderTestId: Number(orderTestId) },
    { enabled: !!orderTestId },
  )
  const initMut = trpc.results.init.useMutation()
  const enterMut = trpc.results.enter.useMutation()
  const verifyMut = trpc.results.verify.useMutation()
  const approveMut = trpc.results.approve.useMutation()
  const amendMut = trpc.results.amend.useMutation()
  const utils = trpc.useUtils()

  const resultData = data || initMut.data
  const header = resultData?.header as Record<string, unknown> | undefined
  const parameters = (resultData?.parameters || []) as Array<Record<string, unknown>>
  const events = (resultData?.events || []) as Array<Record<string, unknown>>
  const status = String(header?.status || 'PENDING')

  // Initialize or load
  useEffect(() => {
    if (data === null && !initMut.isPending && !initMut.data) {
      initMut.mutate({ orderTestId: Number(orderTestId) })
    }
  }, [data, orderTestId])

  // Populate values when parameters load
  useEffect(() => {
    if (parameters.length > 0 && Object.keys(values).length === 0) {
      const initial: Record<number, string> = {}
      for (const p of parameters) {
        initial[p.id as number] = String(p.value || '')
      }
      setValues(initial)
    }
  }, [parameters])

  function handleEnter() {
    const params = Object.entries(values).map(([id, value]) => ({
      resultParamId: Number(id),
      value,
    }))
    enterMut.mutate(
      { resultHeaderId: header!.id as number, parameters: params },
      { onSuccess: () => utils.results.getByOrderTestId.invalidate() },
    )
  }

  function handleVerify() {
    verifyMut.mutate(
      { resultHeaderId: header!.id as number },
      { onSuccess: () => utils.results.getByOrderTestId.invalidate() },
    )
  }

  function handleApprove() {
    approveMut.mutate(
      { resultHeaderId: header!.id as number },
      { onSuccess: () => utils.results.getByOrderTestId.invalidate() },
    )
  }

  function handleAmend() {
    if (!amendReason.trim()) return
    const params = Object.entries(amendValues).map(([id, value]) => ({
      resultParamId: Number(id),
      value,
    }))
    amendMut.mutate(
      {
        resultHeaderId: header!.id as number,
        reason: amendReason,
        parameters: params,
      },
      {
        onSuccess: () => {
          utils.results.getByOrderTestId.invalidate()
          setAmendDialogOpen(false)
          setAmendReason('')
        },
      },
    )
  }

  const isLoading_ = isLoading || initMut.isPending

  return (
    <div className="max-w-4xl space-y-6">
      <LimsPageHeader
        title="Result Entry"
        subtitle={`Status: ${status.replace(/_/g, ' ')}`}
        actions={
          <div className="flex gap-2 flex-wrap">
            {(status === 'IN_PROGRESS' || status === 'ENTERED') && (
              <LimsButton onClick={handleEnter} loading={enterMut.isPending} disabled={!header}>
                {status === 'ENTERED' ? 'Re-enter Results' : 'Save Results'}
              </LimsButton>
            )}
            {status === 'ENTERED' && (
              <LimsButton variant="primary" onClick={handleVerify} loading={verifyMut.isPending}>
                Verify Results
              </LimsButton>
            )}
            {status === 'VERIFIED' && (
              <LimsButton variant="primary" onClick={handleApprove} loading={approveMut.isPending}>
                Approve Results
              </LimsButton>
            )}
            {status === 'APPROVED' && (
              <LimsButton variant="secondary" onClick={() => {
                setAmendValues({ ...values })
                setAmendDialogOpen(true)
              }}>
                Amend Results
              </LimsButton>
            )}
          </div>
        }
      />

      {isLoading_ ? (
        <LimsLoadingState text="Loading results..." />
      ) : parameters.length === 0 ? (
        <LimsEmptyState title="No parameters" description="This test has no parameters configured." />
      ) : (
        <>
          {/* Parameter Entry Grid */}
          <LimsCard
            header={
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-gray-900">Parameter Results</h3>
                {header && <LimsStatusPill status={String(header.status)} />}
              </div>
            }
          >
            <div className="space-y-1 divide-y divide-gray-100">
              {parameters.map((param) => {
                const pid = param.id as number
                const flag = String(param.flag || 'PENDING')
                const isNumeric = param.dataType === 'NUMERIC'
                const isSelect = param.dataType === 'SELECT'
                const options = param.options ? String(param.options).split(',').map(s => s.trim()) : []

                return (
                  <div key={pid} className="flex items-center gap-4 py-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">{String(param.parameterName)}</p>
                      <p className="text-xs text-gray-400">
                        {String(param.parameterCode)}
                        {param.unitName ? ` (${String(param.unitName)})` : ''}
                      </p>
                    </div>
                    <div className="w-32">
                      {isSelect ? (
                        <select
                          value={values[pid] ?? ''}
                          onChange={(e) => setValues({ ...values, [pid]: e.target.value })}
                          disabled={status === 'APPROVED' || status === 'VERIFIED'}
                          className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg"
                        >
                          <option value="">Select</option>
                          {options.map((opt) => (
                            <option key={opt} value={opt}>{opt}</option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type={isNumeric ? 'number' : 'text'}
                          step={isNumeric ? 'any' : undefined}
                          value={values[pid] ?? ''}
                          onChange={(e) => setValues({ ...values, [pid]: e.target.value })}
                          disabled={status === 'APPROVED' || status === 'VERIFIED'}
                          placeholder={isNumeric ? '0.00' : 'Enter value'}
                          className={`w-full px-2 py-1.5 text-sm border rounded-lg outline-none focus:ring-2 focus:ring-brand-200 ${
                            flag !== 'PENDING' && flag !== 'NORMAL'
                              ? flagColors[flag] || 'border-gray-300'
                              : 'border-gray-300'
                          }`}
                        />
                      )}
                    </div>
                    <div className="w-20 text-center">
                      {!!param.refLow && !!param.refHigh && (
                        <span className="text-xs text-gray-400">
                          {String(param.refLow)}–{String(param.refHigh)}
                        </span>
                      )}
                    </div>
                    <div className="w-24">
                      {flag !== 'PENDING' && (
                        <LimsBadge
                          variant={
                            flag === 'NORMAL' ? 'success'
                            : flag === 'HIGH' || flag === 'LOW' ? 'warning'
                            : flag.startsWith('CRITICAL') ? 'danger'
                            : 'default'
                          }
                          size="sm"
                        >
                          {flag}
                        </LimsBadge>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </LimsCard>

          {/* Event Timeline */}
          <LimsCard header={<h3 className="text-base font-semibold text-gray-900">History</h3>}>
            {events.length === 0 ? (
              <p className="text-sm text-gray-400">No events recorded.</p>
            ) : (
              <div className="space-y-2">
                {events.map((evt, idx) => (
                  <div key={idx} className="flex gap-3 text-sm">
                    <LimsStatusPill status={String(evt.eventType)} />
                    <span className="text-gray-400">
                      {String(evt.createdAt || '').split('T')[0]}
                    </span>
                    {!!evt.notes && <span className="text-gray-500">— {String(evt.notes)}</span>}
                  </div>
                ))}
              </div>
            )}
          </LimsCard>
        </>
      )}

      {/* Amend Dialog */}
      <LimsDialog
        open={amendDialogOpen}
        onClose={() => { setAmendDialogOpen(false); setAmendReason('') }}
        title="Amend Results"
        size="lg"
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
            Amendments will reset verification and approval status. The original values are preserved in the audit trail.
          </p>
          <div className="space-y-2">
            {parameters.map((param) => {
              const pid = param.id as number
              return (
                <div key={pid} className="flex items-center gap-3">
                  <span className="text-sm font-medium w-40">{String(param.parameterName)}</span>
                  <input
                    type="text"
                    value={amendValues[pid] ?? values[pid] ?? ''}
                    onChange={(e) => setAmendValues({ ...amendValues, [pid]: e.target.value })}
                    className="flex-1 px-2 py-1.5 text-sm border border-gray-300 rounded-lg"
                  />
                </div>
              )
            })}
          </div>
          <textarea
            value={amendReason}
            onChange={(e) => setAmendReason(e.target.value)}
            placeholder="Reason for amendment (required)..."
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg min-h-[60px] resize-y"
            required
          />
        </div>
      </LimsDialog>
    </div>
  )
}

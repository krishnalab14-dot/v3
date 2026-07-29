import { useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  LimsPageHeader,
  LimsButton,
  LimsCard,
  LimsStatusPill,
  LimsDialog,
  LimsLoadingState,
  LimsEmptyState,
} from '@v3/ui'
import { trpc } from '../../lib/trpc'

export default function AccessionScreen() {
  const { id } = useParams()
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false)
  const [rejectReason, setRejectReason] = useState('')

  const { data, isLoading } = trpc.samples.getById.useQuery(
    { id: Number(id) },
    { enabled: !!id },
  )
  const utils = trpc.useUtils()

  const collectMut = trpc.samples.collect.useMutation({
    onSuccess: () => { utils.samples.getById.invalidate(); utils.samples.worklist.invalidate() },
  })
  const receiveMut = trpc.samples.receive.useMutation({
    onSuccess: () => { utils.samples.getById.invalidate(); utils.samples.worklist.invalidate() },
  })
  const acceptMut = trpc.samples.accept.useMutation({
    onSuccess: () => { utils.samples.getById.invalidate(); utils.samples.worklist.invalidate() },
  })
  const rejectMut = trpc.samples.reject.useMutation({
    onSuccess: () => { utils.samples.getById.invalidate(); utils.samples.worklist.invalidate(); setRejectDialogOpen(false) },
  })
  const recollectMut = trpc.samples.recollect.useMutation({
    onSuccess: () => { utils.samples.getById.invalidate(); utils.samples.worklist.invalidate() },
  })

  if (isLoading) return <LimsLoadingState text="Loading sample..." />
  if (!data) return <LimsEmptyState title="Sample not found" description="This sample doesn't exist." />

  const { sample, events } = data as { sample: Record<string, unknown>; events: Array<Record<string, unknown>> }
  const status = String(sample.status || '')

  return (
    <div className="max-w-4xl space-y-6">
      <LimsPageHeader
        title={`Sample ${String(sample.sid || '')}`}
        subtitle={`Status: ${status.replace(/_/g, ' ')}`}
        actions={
          <div className="flex gap-2 flex-wrap">
            {status === 'PENDING_COLLECTION' && (
              <LimsButton onClick={() => collectMut.mutate({ sampleId: Number(id) })} loading={collectMut.isPending}>
                Mark Collected
              </LimsButton>
            )}
            {status === 'COLLECTED' && (
              <LimsButton onClick={() => receiveMut.mutate({ sampleId: Number(id) })} loading={receiveMut.isPending}>
                Mark Received
              </LimsButton>
            )}
            {status === 'RECEIVED' && (
              <>
                <LimsButton onClick={() => acceptMut.mutate({ sampleId: Number(id) })} loading={acceptMut.isPending}>
                  Accept Sample
                </LimsButton>
                <LimsButton variant="danger" onClick={() => setRejectDialogOpen(true)}>
                  Reject
                </LimsButton>
              </>
            )}
            {(status === 'REJECTED' || status === 'ACCEPTED') && (
              <LimsButton variant="secondary" onClick={() => recollectMut.mutate({ sampleId: Number(id) })} loading={recollectMut.isPending}>
                Request Recollection
              </LimsButton>
            )}
          </div>
        }
      />

      {/* Sample Details */}
      <LimsCard padding="lg">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-6">
          {([
            { label: 'SID', value: String(sample.sid ?? '') },
            { label: 'Barcode', value: String(sample.barcode || '—') },
            { label: 'Status', node: <LimsStatusPill status={String(sample.status)} /> },
            { label: 'Collection Date', value: String(sample.collectionDate || '—').split('T')[0] },
            { label: 'Received Date', value: String(sample.receivedDate || '—').split('T')[0] },
            { label: 'Accepted Date', value: String(sample.acceptedDate || '—').split('T')[0] },
            { label: 'Rejection Reason', value: String(sample.rejectionReason ?? '—') },
            { label: 'Notes', value: String(sample.notes || '—') },
          ] as const).map((field) => (
            <div key={field.label}>
              <p className="text-xs text-gray-400 uppercase tracking-wider">{field.label}</p>
              <p className="mt-1 text-sm font-medium text-gray-900">{'node' in field ? field.node : field.value}</p>
            </div>
          ))}
        </div>
      </LimsCard>

      {/* Event Timeline */}
      <LimsCard header={<h3 className="text-base font-semibold text-gray-900">Event Timeline</h3>}>
        {events.length === 0 ? (
          <p className="text-sm text-gray-400">No events recorded yet.</p>
        ) : (
          <div className="space-y-3">
            {events.map((event, idx) => (
              <div key={idx} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <div className="w-2 h-2 rounded-full bg-brand-500 mt-1.5" />
                  {idx < events.length - 1 && <div className="w-px flex-1 bg-gray-200" />}
                </div>
                <div className="pb-3">
                  <p className="text-sm font-medium text-gray-900">
                    {String(event.eventType).replace(/_/g, ' ')}
                  </p>
                  <p className="text-xs text-gray-400">
                    {String(event.createdAt || '').split('T')[0]}
                    {event.notes ? ` — ${String(event.notes)}` : ''}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </LimsCard>

      {/* Reject Dialog */}
      <LimsDialog
        open={rejectDialogOpen}
        onClose={() => { setRejectDialogOpen(false); setRejectReason('') }}
        title="Reject Sample"
        footer={
          <>
            <LimsButton variant="secondary" onClick={() => setRejectDialogOpen(false)}>Cancel</LimsButton>
            <LimsButton
              variant="danger"
              disabled={!rejectReason.trim()}
              onClick={() => rejectMut.mutate({ sampleId: Number(id), reason: rejectReason })}
              loading={rejectMut.isPending}
            >
              Confirm Rejection
            </LimsButton>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-sm text-gray-600">
            Are you sure you want to reject this sample? This action cannot be undone.
          </p>
          <textarea
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Enter rejection reason (required)..."
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-red-200 focus:border-red-400 min-h-[80px] resize-y"
            required
          />
        </div>
      </LimsDialog>
    </div>
  )
}

import { useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  LimsPageHeader,
  LimsButton,
  LimsCard,
  LimsLoadingState,
  LimsEmptyState,
  LimsDialog,
  LimsSelect,
} from '@v3/ui'
import { trpc } from '../../lib/trpc'

const paymentModeOptions = [
  { value: 'CASH', label: 'Cash' },
  { value: 'CARD', label: 'Card' },
  { value: 'UPI', label: 'UPI' },
  { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
  { value: 'CREDIT', label: 'Credit' },
  { value: 'INSURANCE', label: 'Insurance' },
  { value: 'CORPORATE', label: 'Corporate' },
]

const refundModeOptions = [
  { value: 'CASH', label: 'Cash' },
  { value: 'CARD', label: 'Card' },
  { value: 'UPI', label: 'UPI' },
  { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
  { value: 'ADJUSTMENT', label: 'Adjustment' },
]


export default function InvoiceDetail() {
  const { id } = useParams()
  const [payDialogOpen, setPayDialogOpen] = useState(false)
  const [refundDialogOpen, setRefundDialogOpen] = useState(false)
  const [paymentMode, setPaymentMode] = useState('CASH')
  const [paymentAmount, setPaymentAmount] = useState('')
  const [referenceNo, setReferenceNo] = useState('')
  const [paymentNotes, setPaymentNotes] = useState('')
  const [refundAmount, setRefundAmount] = useState('')
  const [refundMode, setRefundMode] = useState('CASH')
  const [refundReason, setRefundReason] = useState('')

  const { data: invoiceData, isLoading } = trpc.billing.getInvoice.useQuery(
    { id: Number(id) },
    { enabled: !!id },
  )
  const payMut = trpc.billing.recordPayment.useMutation()
  const refundMut = trpc.billing.processRefund.useMutation()
  const utils = trpc.useUtils()

  const invoice = (invoiceData?.invoice || {}) as Record<string, unknown>
  const items = (invoiceData?.items || []) as Array<Record<string, unknown>>
  const payments = (invoiceData?.payments || []) as Array<Record<string, unknown>>
  const refunds = (invoiceData?.refunds || []) as Array<Record<string, unknown>>
  const patient = (invoiceData?.patient || {}) as Record<string, unknown>
  const order = (invoiceData?.order || {}) as Record<string, unknown>
  const status = String(invoice.status || 'PENDING')
  const canPay = status === 'PENDING' || status === 'PARTIAL'
  const canRefund = (status === 'PAID' || status === 'PARTIAL') && Number(invoice.paidAmount) > 0

  function handleRecordPayment() {
    const amount = parseFloat(paymentAmount)
    if (isNaN(amount) || amount <= 0) return
    if (amount > Number(invoice.dueAmount)) return

    payMut.mutate(
      {
        invoiceId: Number(id),
        amount,
        paymentMode: paymentMode as 'CASH' | 'CARD' | 'UPI' | 'BANK_TRANSFER' | 'CREDIT' | 'INSURANCE' | 'CORPORATE',
        referenceNo: referenceNo || undefined,
        notes: paymentNotes || undefined,
      },
      {
        onSuccess: () => {
          utils.billing.getInvoice.invalidate()
          utils.billing.invoiceWorklist.invalidate()
          setPayDialogOpen(false)
          setPaymentAmount('')
          setReferenceNo('')
          setPaymentNotes('')
        },
      },
    )
  }

  function handleRefund() {
    const amount = parseFloat(refundAmount)
    if (isNaN(amount) || amount <= 0) return
    if (!refundReason.trim()) return

    refundMut.mutate(
      {
        invoiceId: Number(id),
        amount,
        reason: refundReason,
        refundMode: refundMode as 'CASH' | 'CARD' | 'UPI' | 'BANK_TRANSFER' | 'ADJUSTMENT',
      },
      {
        onSuccess: () => {
          utils.billing.getInvoice.invalidate()
          utils.billing.invoiceWorklist.invalidate()
          setRefundDialogOpen(false)
          setRefundAmount('')
          setRefundReason('')
        },
      },
    )
  }

  return (
    <div className="max-w-5xl space-y-6">
      <LimsPageHeader
        title={String(invoice.invoiceNo || 'Invoice Detail')}
        subtitle={`Status: ${status}`}
        actions={
          <div className="flex gap-2 flex-wrap">
            {canPay && (
              <LimsButton variant="primary" onClick={() => setPayDialogOpen(true)}>
                Record Payment
              </LimsButton>
            )}
            {canRefund && (
              <LimsButton variant="secondary" onClick={() => setRefundDialogOpen(true)}>
                Process Refund
              </LimsButton>
            )}
          </div>
        }
      />

      {isLoading ? (
        <LimsLoadingState text="Loading invoice..." />
      ) : !invoiceData ? (
        <LimsEmptyState title="Invoice not found" description="This invoice could not be loaded." />
      ) : (
        <>
          {/* Patient & Order Info */}
          <LimsCard header={<h3 className="text-base font-semibold text-gray-900">Bill To</h3>}>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide">Patient</p>
                <p className="text-sm font-medium text-gray-900">{String(patient.name || '-')}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide">Patient ID</p>
                <p className="text-sm font-mono text-gray-900">{String(patient.patientId || '-')}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide">SID</p>
                <p className="text-sm font-mono text-gray-900">{String(order.sid || '-')}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide">Invoice Date</p>
                <p className="text-sm text-gray-900">
                  {invoice.createdAt ? String(invoice.createdAt).split('T')[0] : '-'}
                </p>
              </div>
            </div>
          </LimsCard>

          {/* Items Table */}
          <LimsCard header={<h3 className="text-base font-semibold text-gray-900">Invoice Items</h3>}>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-2 text-xs text-gray-400 font-medium">#</th>
                  <th className="text-left py-2 text-xs text-gray-400 font-medium">Item</th>
                  <th className="text-right py-2 text-xs text-gray-400 font-medium">Qty</th>
                  <th className="text-right py-2 text-xs text-gray-400 font-medium">Unit Price</th>
                  <th className="text-right py-2 text-xs text-gray-400 font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, idx) => (
                  <tr key={idx} className="border-b border-gray-50">
                    <td className="py-2 text-gray-400">{idx + 1}</td>
                    <td className="py-2">
                      <span className="text-gray-900">{String(item.itemName)}</span>
                      <span className="text-xs text-gray-400 ml-1">({String(item.itemCode)})</span>
                    </td>
                    <td className="py-2 text-right text-gray-700">{String(item.quantity)}</td>
                    <td className="py-2 text-right text-gray-700">₹{Number(item.unitPrice).toFixed(2)}</td>
                    <td className="py-2 text-right font-medium text-gray-900">₹{Number(item.totalPrice).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-gray-200">
                  <td colSpan={4} className="py-2 text-right text-gray-500 font-medium">Subtotal</td>
                  <td className="py-2 text-right text-gray-900">₹{Number(invoice.subtotal).toFixed(2)}</td>
                </tr>
                {Number(invoice.discountAmount) > 0 && (
                  <tr>
                    <td colSpan={4} className="py-1 text-right text-emerald-600 font-medium">Discount</td>
                    <td className="py-1 text-right text-emerald-600">-₹{Number(invoice.discountAmount).toFixed(2)}</td>
                  </tr>
                )}
                {Number(invoice.taxAmount) > 0 && (
                  <tr>
                    <td colSpan={4} className="py-1 text-right text-gray-500 font-medium">Tax</td>
                    <td className="py-1 text-right text-gray-900">₹{Number(invoice.taxAmount).toFixed(2)}</td>
                  </tr>
                )}
                <tr className="border-t border-gray-200">
                  <td colSpan={4} className="py-2 text-right text-gray-900 font-bold text-base">Total</td>
                  <td className="py-2 text-right text-gray-900 font-bold text-base">₹{Number(invoice.totalAmount).toFixed(2)}</td>
                </tr>
              </tfoot>
            </table>
          </LimsCard>

          {/* Payment Summary */}
          <LimsCard header={<h3 className="text-base font-semibold text-gray-900">Payment Summary</h3>}>
            <div className="grid grid-cols-3 gap-4 mb-4">
              <div className="p-4 bg-gray-50 rounded-lg text-center">
                <p className="text-xs text-gray-400 uppercase tracking-wide">Total</p>
                <p className="text-xl font-bold text-gray-900">₹{Number(invoice.totalAmount).toFixed(2)}</p>
              </div>
              <div className="p-4 bg-emerald-50 rounded-lg text-center">
                <p className="text-xs text-emerald-600 uppercase tracking-wide">Paid</p>
                <p className="text-xl font-bold text-emerald-700">₹{Number(invoice.paidAmount).toFixed(2)}</p>
              </div>
              <div className="p-4 bg-red-50 rounded-lg text-center">
                <p className="text-xs text-red-600 uppercase tracking-wide">Due</p>
                <p className="text-xl font-bold text-red-700">₹{Number(invoice.dueAmount).toFixed(2)}</p>
              </div>
            </div>

            {/* Payment History */}
            {payments.length > 0 && (
              <div className="mt-4">
                <h4 className="text-sm font-semibold text-gray-700 mb-2">Payment History</h4>
                <div className="space-y-2">
                  {payments.map((p, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg text-sm">
                      <div>
                        <span className="font-mono text-gray-900">{String(p.paymentNo)}</span>
                        <span className="text-gray-400 ml-2">{String(p.paymentMode)}</span>
                        {!!p.referenceNo && <span className="text-gray-400 ml-2">Ref: {String(p.referenceNo)}</span>}
                      </div>
                      <div className="text-right">
                        <span className="font-medium text-emerald-700">₹{Number(p.amount).toFixed(2)}</span>
                        <span className="text-gray-400 ml-2 text-xs">
                          {p.receivedAt ? String(p.receivedAt).split('T')[0] : ''}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Refund History */}
            {refunds.length > 0 && (
              <div className="mt-4">
                <h4 className="text-sm font-semibold text-gray-700 mb-2">Refund History</h4>
                <div className="space-y-2">
                  {refunds.map((r, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2 bg-red-50 rounded-lg text-sm">
                      <div>
                        <span className="font-mono text-red-700">{String(r.refundNo)}</span>
                        <span className="text-red-500 ml-2">{String(r.reason)}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-medium text-red-700">-₹{Number(r.amount).toFixed(2)}</span>
                        <span className="text-red-400 ml-2 text-xs">
                          {r.processedAt ? String(r.processedAt).split('T')[0] : ''}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </LimsCard>
        </>
      )}

      {/* Record Payment Dialog */}
      <LimsDialog
        open={payDialogOpen}
        onClose={() => { setPayDialogOpen(false); setPaymentAmount(''); setReferenceNo(''); setPaymentNotes('') }}
        title="Record Payment"
        size="md"
        footer={
          <>
            <LimsButton variant="secondary" onClick={() => setPayDialogOpen(false)}>Cancel</LimsButton>
            <LimsButton
              variant="primary"
              onClick={handleRecordPayment}
              loading={payMut.isPending}
              disabled={!paymentAmount || parseFloat(paymentAmount) <= 0 || parseFloat(paymentAmount) > Number(invoice.dueAmount)}
            >
              Record Payment
            </LimsButton>
          </>
        }
      >
        <div className="space-y-4">
          <div className="p-3 bg-blue-50 rounded-lg text-sm text-blue-700">
            Due Amount: <strong>₹{Number(invoice.dueAmount).toFixed(2)}</strong>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Amount (₹)</label>
            <input
              type="number"
              value={paymentAmount}
              onChange={(e) => setPaymentAmount(e.target.value)}
              placeholder="0.00"
              max={Number(invoice.dueAmount)}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Payment Mode</label>
            <LimsSelect
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value)}
              options={paymentModeOptions}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Reference No. (optional)</label>
            <input
              type="text"
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
              placeholder="Transaction ID, cheque no, UPI ref..."
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes (optional)</label>
            <textarea
              value={paymentNotes}
              onChange={(e) => setPaymentNotes(e.target.value)}
              placeholder="Any notes..."
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg min-h-[60px] resize-y"
            />
          </div>
        </div>
      </LimsDialog>

      {/* Process Refund Dialog */}
      <LimsDialog
        open={refundDialogOpen}
        onClose={() => { setRefundDialogOpen(false); setRefundAmount(''); setRefundReason('') }}
        title="Process Refund"
        size="md"
        footer={
          <>
            <LimsButton variant="secondary" onClick={() => setRefundDialogOpen(false)}>Cancel</LimsButton>
            <LimsButton
              variant="primary"
              onClick={handleRefund}
              loading={refundMut.isPending}
              disabled={!refundAmount || parseFloat(refundAmount) <= 0 || !refundReason.trim()}
            >
              Process Refund
            </LimsButton>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-amber-600 bg-amber-50 p-3 rounded-lg">
            Refund will be deducted from the paid amount. The invoice status will be updated accordingly.
          </p>
          <div className="p-3 bg-blue-50 rounded-lg text-sm text-blue-700">
            Paid Amount: <strong>₹{Number(invoice.paidAmount).toFixed(2)}</strong>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Refund Amount (₹)</label>
            <input
              type="number"
              value={refundAmount}
              onChange={(e) => setRefundAmount(e.target.value)}
              placeholder="0.00"
              max={Number(invoice.paidAmount)}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Refund Mode</label>
            <LimsSelect
              value={refundMode}
              onChange={(e) => setRefundMode(e.target.value)}
              options={refundModeOptions}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Reason (required)</label>
            <textarea
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
              placeholder="Why is this being refunded?..."
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg min-h-[60px] resize-y"
              required
            />
          </div>
        </div>
      </LimsDialog>
    </div>
  )
}

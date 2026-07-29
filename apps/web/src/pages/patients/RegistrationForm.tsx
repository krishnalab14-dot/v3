import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  LimsPageHeader,
  LimsButton,
  LimsCard,
  LimsInput,
  LimsSelect,
  LimsGrid,
  LimsFormSection,
  LimsTable,
  LimsBadge,
  LimsLoadingState,
  type Column,
} from '@v3/ui'
import { trpc } from '../../lib/trpc'

type Patient = Record<string, unknown>
type TestMaster = { id: number; name: string; code: string; categoryName?: string; price?: number; department?: string; sampleTypeId?: number }

export default function RegistrationForm() {
  const navigate = useNavigate()

  // Patient state
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null)
  const [isNewPatient, setIsNewPatient] = useState(false)

  // New patient fields
  const [pName, setPName] = useState('')
  const [pAge, setPAge] = useState<number | undefined>()
  const [pGender, setPGender] = useState('')
  const [pMobile, setPMobile] = useState('')
  const [pEmail, setPEmail] = useState('')
  const [pAddress, setPAddress] = useState('')
  const [pCity, setPCity] = useState('')

  // Registration fields
  const [selectedTestIds, setSelectedTestIds] = useState<number[]>([])
  const [referralPartnerId, setReferralPartnerId] = useState<number | undefined>()
  const [doctorName, setDoctorName] = useState('')
  const [discountAmount, setDiscountAmount] = useState(0)
  const [notes, setNotes] = useState('')

  const { data: patients, isLoading: loadingPatients } = trpc.patients.search.useQuery(
    { search: searchQuery || undefined },
    { enabled: searchQuery.length > 0 },
  )
  const { data: tests } = trpc.tests.list.useQuery()
  const { data: referrals } = trpc.referrals.list.useQuery()

  const registerMutation = trpc.patients.register.useMutation({
    onSuccess: (data) => navigate(`/registrations/${data.order.sid}`),
  })

  const testsList = (tests || []) as TestMaster[]
  const selectedTests = testsList.filter((t) => selectedTestIds.includes(t.id))
  const billingTotal = selectedTests.reduce((sum, t) => sum + (t.price || 0), 0)
  const netAmount = Math.max(0, billingTotal - discountAmount)

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!isNewPatient && !selectedPatient) return
    if (selectedTestIds.length === 0) return

    if (isNewPatient) {
      registerMutation.mutate({
        patient: {
          name: pName,
          age: pAge,
          gender: pGender as 'M' | 'F' | 'O' | undefined,
          mobile: pMobile,
          email: pEmail,
          address: pAddress,
          city: pCity,
        },
        registration: {
          testIds: selectedTestIds,
          referralPartnerId,
          doctorName: doctorName || undefined,
          notes: notes || undefined,
          discountAmount,
        },
      })
    } else if (selectedPatient) {
      registerMutation.mutate({
        patient: {
          name: selectedPatient.name as string,
        },
        registration: {
          testIds: selectedTestIds,
          referralPartnerId,
          doctorName: doctorName || undefined,
          notes: notes || undefined,
          discountAmount,
        },
      })
    }
  }

  const testColumns: Column<Record<string, unknown>>[] = [
    {
      key: 'selected',
      header: '',
      render: (t) => {
        const id = t.id as number
        const isSelected = selectedTestIds.includes(id)
        return (
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => {
              setSelectedTestIds(isSelected
                ? selectedTestIds.filter((i) => i !== id)
                : [...selectedTestIds, id]
              )
            }}
            className="w-4 h-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
          />
        )
      },
      headerClassName: 'w-10',
    },
    { key: 'code', header: 'Code', render: (t) => <span className="font-mono text-xs text-gray-500">{String(t.code)}</span> },
    { key: 'name', header: 'Test Name', render: (t) => <span className="font-medium">{String(t.name)}</span> },
    { key: 'categoryName', header: 'Category', className: 'text-gray-500' },
    {
      key: 'price',
      header: 'Price',
      render: (t) => {
        const price = t.price as number | null
        return <span className="font-medium">{price != null ? `₹${price.toFixed(2)}` : '—'}</span>
      },
    },
  ]

  return (
    <div className="max-w-5xl space-y-6">
      <LimsPageHeader
        title="New Registration"
        subtitle="Register a patient and order lab tests"
        actions={
          <div className="flex gap-3">
            <LimsButton variant="secondary" onClick={() => navigate('/registrations')}>Cancel</LimsButton>
            <LimsButton onClick={handleSubmit} loading={registerMutation.isPending} disabled={selectedTestIds.length === 0}>
              Register & Generate SID
            </LimsButton>
          </div>
        }
      />

      {/* Patient Selection */}
      <LimsFormSection title="Patient">
        {!selectedPatient && !isNewPatient && (
          <div className="space-y-3">
            <LimsInput
              placeholder="Search patient by name, ID, or mobile..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              icon={
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              }
            />
            {loadingPatients && <LimsLoadingState size="sm" text="Searching..." />}
            {patients && patients.length > 0 && (
              <div className="border border-gray-200 rounded-lg divide-y max-h-48 overflow-auto">
                {(patients as Patient[]).map((p) => (
                  <button
                    key={p.id as number}
                    type="button"
                    onClick={() => setSelectedPatient(p)}
                    className="w-full text-left px-4 py-2.5 hover:bg-brand-50 transition-colors text-sm flex items-center justify-between"
                  >
                    <div>
                      <span className="font-medium text-gray-900">{String(p.name)}</span>
                      <span className="text-gray-400 ml-2">{String(p.patientId)}</span>
                    </div>
                    <span className="text-gray-400">{String(p.mobile || '')}</span>
                  </button>
                ))}
              </div>
            )}
            <LimsButton variant="ghost" size="sm" onClick={() => setIsNewPatient(true)}>
              + New Patient
            </LimsButton>
          </div>
        )}

        {(selectedPatient || isNewPatient) && (
          <div>
            {isNewPatient ? (
              <div className="space-y-4">
                <LimsGrid cols={2}>
                  <LimsInput label="Full Name" value={pName} onChange={(e) => setPName(e.target.value)} required placeholder="Patient name" />
                  <LimsGrid cols={2} gap={2}>
                    <LimsInput label="Age" type="number" value={pAge ?? ''} onChange={(e) => setPAge(e.target.value ? Number(e.target.value) : undefined)} />
                    <LimsSelect
                      label="Gender"
                      value={pGender}
                      onChange={(e) => setPGender(e.target.value)}
                      options={[
                        { value: '', label: 'Select' },
                        { value: 'M', label: 'Male' },
                        { value: 'F', label: 'Female' },
                        { value: 'O', label: 'Other' },
                      ]}
                    />
                  </LimsGrid>
                </LimsGrid>
                <LimsInput label="Mobile" value={pMobile} onChange={(e) => setPMobile(e.target.value)} placeholder="Contact number" />
                <LimsGrid cols={2}>
                  <LimsInput label="Email" type="email" value={pEmail} onChange={(e) => setPEmail(e.target.value)} placeholder="email@example.com" />
                  <LimsInput label="City" value={pCity} onChange={(e) => setPCity(e.target.value)} />
                </LimsGrid>
                <LimsInput label="Address" value={pAddress} onChange={(e) => setPAddress(e.target.value)} placeholder="Address" />
              </div>
            ) : selectedPatient && (
              <div className="flex items-center justify-between p-3 bg-brand-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">{String(selectedPatient.name)}</p>
                  <p className="text-sm text-gray-500">
                    {String(selectedPatient.patientId)} — {String(selectedPatient.gender || '')} — {String(selectedPatient.mobile || '')}
                  </p>
                </div>
                <LimsButton variant="ghost" size="sm" onClick={() => setSelectedPatient(null)}>Change</LimsButton>
              </div>
            )}
          </div>
        )}
      </LimsFormSection>

      {/* Referral & Order Info */}
      <LimsFormSection title="Referral & Order Info">
        <LimsGrid cols={2}>
          <LimsSelect
            label="Referral Partner"
            value={referralPartnerId?.toString() || ''}
            onChange={(e) => setReferralPartnerId(e.target.value ? Number(e.target.value) : undefined)}
            placeholder="None (Walk-in)"
            options={(referrals || []).map((r: { id: number; name: string; type: string }) => ({
              value: r.id.toString(),
              label: `${r.name} (${r.type})`,
            }))}
          />
          <LimsInput label="Doctor Name" value={doctorName} onChange={(e) => setDoctorName(e.target.value)} placeholder="Referring doctor" />
        </LimsGrid>
      </LimsFormSection>

      {/* Test Selection */}
      <LimsFormSection title="Select Tests">
        <LimsTable
          columns={testColumns}
          data={testsList as unknown as Array<Record<string, unknown>>}
          keyExtractor={(t) => t.id as number}
          emptyMessage="No tests available. Create tests in Test Master first."
        />
      </LimsFormSection>

      {/* Billing Snapshot */}
      <LimsCard padding="md">
        <div className="flex flex-col sm:flex-row sm:items-end gap-4 justify-between">
          <div className="space-y-1">
            <p className="text-sm text-gray-500">Tests Selected: <strong>{selectedTestIds.length}</strong></p>
            <p className="text-sm text-gray-500">Subtotal: <strong>₹{billingTotal.toFixed(2)}</strong></p>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">Discount:</span>
              <input
                type="number"
                value={discountAmount}
                onChange={(e) => setDiscountAmount(Number(e.target.value) || 0)}
                className="w-24 px-2 py-1 text-sm border border-gray-300 rounded"
                placeholder="0"
              />
            </div>
            <p className="text-lg font-bold text-gray-900">
              Net Amount: ₹{netAmount.toFixed(2)}
            </p>
          </div>
          {selectedTestIds.length > 0 && (
            <LimsBadge variant="primary" size="md">
              {selectedTestIds.length} test{selectedTestIds.length > 1 ? 's' : ''} selected
            </LimsBadge>
          )}
        </div>
      </LimsCard>

      {/* Notes */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
        <label className="block text-sm font-medium text-gray-700 mb-1.5">Notes</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Any additional notes..."
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-brand-200 focus:border-brand-500 min-h-[60px] resize-y"
        />
      </div>
    </div>
  )
}

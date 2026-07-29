import { useState, useEffect, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  LimsPageHeader,
  LimsButton,
  LimsInput,
  LimsSelect,
  LimsGrid,
  LimsDialog,
  LimsFormSection,
  LimsTable,
  LimsLoadingState,
  LimsBadge,
  type Column,
} from '@v3/ui'
import { trpc } from '../../lib/trpc'

const REFERRAL_TYPES = [
  { value: 'HOSPITAL', label: 'Hospital' },
  { value: 'DOCTOR', label: 'Doctor' },
  { value: 'LAB', label: 'Lab' },
  { value: 'CORPORATE', label: 'Corporate' },
  { value: 'INSURANCE', label: 'Insurance' },
]

type ReferralType = 'HOSPITAL' | 'DOCTOR' | 'LAB' | 'CORPORATE' | 'INSURANCE'

export default function ReferralForm() {
  const { id } = useParams()
  const isEdit = !!id
  const navigate = useNavigate()

  // Form state
  const [type, setType] = useState<ReferralType>('HOSPITAL')
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [mobile, setMobile] = useState('')
  const [address, setAddress] = useState('')
  const [city, setCity] = useState('')
  const [state, setState] = useState('')
  const [pincode, setPincode] = useState('')
  const [gstNo, setGstNo] = useState('')
  const [panNo, setPanNo] = useState('')
  const [licenseNo, setLicenseNo] = useState('')
  const [specialization, setSpecialization] = useState('')
  const [commissionPercent, setCommissionPercent] = useState<number | undefined>()
  const [discountPercent, setDiscountPercent] = useState<number | undefined>()
  const [creditLimit, setCreditLimit] = useState<number | undefined>()
  const [paymentTerms, setPaymentTerms] = useState('')
  const [notes, setNotes] = useState('')

  // Contacts
  const [contacts, setContacts] = useState<Array<{ id?: number; name: string; designation?: string; email?: string; phone?: string; mobile?: string; isPrimary?: boolean }>>([])
  const [contactDialogOpen, setContactDialogOpen] = useState(false)
  const [editingContact, setEditingContact] = useState<{ name: string; designation?: string; email?: string; phone?: string; mobile?: string; isPrimary?: boolean } | null>(null)

  // Load
  const { data: existing } = trpc.referrals.getById.useQuery({ id: Number(id) }, { enabled: isEdit })
  const { data: existingContacts } = trpc.referrals.listContacts.useQuery({ partnerId: Number(id) }, { enabled: isEdit })

  const createMutation = trpc.referrals.create.useMutation({ onSuccess: () => navigate('/referrals') })
  const updateMutation = trpc.referrals.update.useMutation({ onSuccess: () => navigate('/referrals') })

  useEffect(() => {
    if (existing) {
      setType(existing.type as ReferralType)
      setCode(existing.code)
      setName(existing.name)
      setEmail(existing.email ?? '')
      setPhone(existing.phone ?? '')
      setMobile(existing.mobile ?? '')
      setAddress(existing.address ?? '')
      setCity(existing.city ?? '')
      setState(existing.state ?? '')
      setPincode(existing.pincode ?? '')
      setGstNo(existing.gstNo ?? '')
      setPanNo(existing.panNo ?? '')
      setLicenseNo(existing.licenseNo ?? '')
      setSpecialization(existing.specialization ?? '')
      setCommissionPercent(existing.commissionPercent ?? undefined)
      setDiscountPercent(existing.discountPercent ?? undefined)
      setCreditLimit(existing.creditLimit ?? undefined)
      setPaymentTerms(existing.paymentTerms ?? '')
      setNotes(existing.notes ?? '')
    }
  }, [existing])

  useEffect(() => {
    if (existingContacts) setContacts(existingContacts)
  }, [existingContacts])

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (isEdit) {
      updateMutation.mutate({
        id: Number(id),
        data: { code, name, email, phone, mobile, address, city, state, pincode, gstNo, panNo, licenseNo, specialization, commissionPercent, discountPercent, creditLimit, paymentTerms, notes },
      })
    } else {
      createMutation.mutate({
        type, code, name, email, phone, mobile, address, city, state, pincode, gstNo, panNo, licenseNo, specialization, commissionPercent, discountPercent, creditLimit, paymentTerms, notes,
      })
    }
  }

  const contactColumns: Column<Record<string, unknown>>[] = [
    { key: 'name', header: 'Name', render: (c) => <span className="font-medium">{String(c.name)}</span> },
    {
      key: 'isPrimary',
      header: '',
      render: (c) => c.isPrimary ? <LimsBadge variant="primary" size="sm">Primary</LimsBadge> : null,
    },
    { key: 'designation', header: 'Designation', className: 'text-gray-500' },
    { key: 'mobile', header: 'Mobile', className: 'text-gray-500' },
    { key: 'email', header: 'Email', className: 'text-gray-500' },
  ]

  return (
    <div className="max-w-4xl space-y-6">
      <LimsPageHeader
        title={isEdit ? 'Edit Referral' : 'New Referral'}
        subtitle={isEdit ? `Editing: ${existing?.name}` : 'Add a hospital, doctor, lab, corporate, or insurance partner'}
        actions={
          <div className="flex gap-3">
            <LimsButton variant="secondary" onClick={() => navigate('/referrals')}>Cancel</LimsButton>
            <LimsButton onClick={handleSubmit} loading={createMutation.isPending || updateMutation.isPending}>
              {isEdit ? 'Save Changes' : 'Create Referral'}
            </LimsButton>
          </div>
        }
      />

      {isEdit && !existing ? (
        <LimsLoadingState text="Loading referral..." />
      ) : (
        <>
          <LimsFormSection title="Basic Information">
            <LimsGrid cols={2}>
              <LimsSelect
                label="Type"
                value={type}
                onChange={(e) => setType(e.target.value as ReferralType)}
                options={REFERRAL_TYPES}
              />
              <LimsInput label="Code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g. HOS001" required />
            </LimsGrid>
            <LimsInput label="Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name / organization name" required />
          </LimsFormSection>

          {(type === 'DOCTOR') && (
            <LimsFormSection title="Professional Details">
              <LimsInput label="Specialization" value={specialization} onChange={(e) => setSpecialization(e.target.value)} placeholder="e.g. Cardiologist" />
              <LimsInput label="License No" value={licenseNo} onChange={(e) => setLicenseNo(e.target.value)} placeholder="Medical license number" />
            </LimsFormSection>
          )}

          <LimsFormSection title="Contact Details">
            <LimsGrid cols={2}>
              <LimsInput label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@example.com" />
              <LimsInput label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Landline" />
            </LimsGrid>
            <LimsInput label="Mobile" value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="Mobile number" />
          </LimsFormSection>

          <LimsFormSection title="Address">
            <LimsInput label="Address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street address" />
            <LimsGrid cols={3}>
              <LimsInput label="City" value={city} onChange={(e) => setCity(e.target.value)} />
              <LimsInput label="State" value={state} onChange={(e) => setState(e.target.value)} />
              <LimsInput label="Pincode" value={pincode} onChange={(e) => setPincode(e.target.value)} />
            </LimsGrid>
          </LimsFormSection>

          {(type === 'HOSPITAL' || type === 'LAB') && (
            <LimsFormSection title="Tax & License">
              <LimsGrid cols={2}>
                <LimsInput label="GST No" value={gstNo} onChange={(e) => setGstNo(e.target.value)} />
                <LimsInput label="PAN No" value={panNo} onChange={(e) => setPanNo(e.target.value)} />
              </LimsGrid>
            </LimsFormSection>
          )}

          <LimsFormSection title="Commercial Terms">
            <LimsGrid cols={2}>
              <LimsInput label="Commission (%)" type="number" step="0.01" value={commissionPercent ?? ''} onChange={(e) => setCommissionPercent(e.target.value ? Number(e.target.value) : undefined)} />
              <LimsInput label="Discount (%)" type="number" step="0.01" value={discountPercent ?? ''} onChange={(e) => setDiscountPercent(e.target.value ? Number(e.target.value) : undefined)} />
            </LimsGrid>
            <LimsGrid cols={2}>
              <LimsInput label="Credit Limit (₹)" type="number" step="0.01" value={creditLimit ?? ''} onChange={(e) => setCreditLimit(e.target.value ? Number(e.target.value) : undefined)} />
              <LimsInput label="Payment Terms" value={paymentTerms} onChange={(e) => setPaymentTerms(e.target.value)} placeholder="e.g. Net 30" />
            </LimsGrid>
          </LimsFormSection>

          <LimsFormSection title="Contacts">
            <LimsTable
              columns={contactColumns}
              data={contacts as Array<Record<string, unknown>>}
              keyExtractor={(c: Record<string, unknown>) => (c.id as number) || Math.random()}
              emptyMessage="No contacts added yet."
            />
            <div className="pt-3">
              <LimsButton variant="secondary" size="sm" onClick={() => { setEditingContact({ name: '', isPrimary: false }); setContactDialogOpen(true) }}>
                + Add Contact
              </LimsButton>
            </div>
          </LimsFormSection>

          <LimsFormSection title="Notes">
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Additional notes about this referral partner..."
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-brand-200 focus:border-brand-500 min-h-[80px] resize-y"
            />
          </LimsFormSection>
        </>
      )}

      {/* Contact Dialog */}
      <LimsDialog
        open={contactDialogOpen}
        onClose={() => { setContactDialogOpen(false); setEditingContact(null) }}
        title="Add Contact"
        size="md"
        footer={
          <>
            <LimsButton variant="secondary" onClick={() => { setContactDialogOpen(false); setEditingContact(null) }}>Cancel</LimsButton>
            <LimsButton onClick={() => {
              if (editingContact?.name.trim()) {
                setContacts([...contacts, { ...editingContact, name: editingContact.name.trim() }])
                setContactDialogOpen(false)
                setEditingContact(null)
              }
            }}>Save Contact</LimsButton>
          </>
        }
      >
        {editingContact && (
          <div className="space-y-4">
            <LimsInput label="Name" value={editingContact.name} onChange={(e) => setEditingContact({ ...editingContact, name: e.target.value })} required />
            <LimsInput label="Designation" value={editingContact.designation || ''} onChange={(e) => setEditingContact({ ...editingContact, designation: e.target.value })} />
            <LimsGrid cols={2}>
              <LimsInput label="Email" type="email" value={editingContact.email || ''} onChange={(e) => setEditingContact({ ...editingContact, email: e.target.value })} />
              <LimsInput label="Mobile" value={editingContact.mobile || ''} onChange={(e) => setEditingContact({ ...editingContact, mobile: e.target.value })} />
            </LimsGrid>
          </div>
        )}
      </LimsDialog>
    </div>
  )
}

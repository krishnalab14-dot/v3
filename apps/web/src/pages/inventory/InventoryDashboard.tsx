import { useState } from 'react'
import {
  LimsPageHeader,
  LimsCard,
  LimsInput,
  LimsSelect,
  LimsTable,
  LimsBadge,
  LimsButton,
  LimsDialog,
  type Column,
} from '@v3/ui'
import { trpc } from '../../lib/trpc'

const categoryOptions = [
  { value: '', label: 'All Categories' },
  { value: 'REAGENT', label: 'Reagent' },
  { value: 'CONSUMABLE', label: 'Consumable' },
  { value: 'STATIONERY', label: 'Stationery' },
  { value: 'EQUIPMENT', label: 'Equipment' },
  { value: 'OTHER', label: 'Other' },
]

export default function InventoryDashboard() {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [showLowStock, setShowLowStock] = useState(false)
  const [addDialogOpen, setAddDialogOpen] = useState(false)
  const [adjustDialogOpen, setAdjustDialogOpen] = useState(false)
  const [selectedItemId, setSelectedItemId] = useState<number | null>(null)
  const [newItem, setNewItem] = useState({ name: '', code: '', category: 'REAGENT', unit: 'NOS', minStockLevel: '' })
  const [adjustQty, setAdjustQty] = useState('')
  const [adjustType, setAdjustType] = useState<'IN' | 'OUT' | 'ADJUSTMENT'>('IN')
  const [adjustNotes, setAdjustNotes] = useState('')

  const { data: items, isLoading } = trpc.inventory.listItems.useQuery({
    search: search || undefined,
    category: (category as 'REAGENT' | 'CONSUMABLE' | 'STATIONERY' | 'EQUIPMENT' | 'OTHER') || undefined,
    lowStock: showLowStock || undefined,
  })
  const createItem = trpc.inventory.createItem.useMutation()
  const adjustStock = trpc.inventory.adjustStock.useMutation()
  const utils = trpc.useUtils()

  const data = (items || []) as Array<Record<string, unknown>>

  const columns: Column<Record<string, unknown>>[] = [
    {
      key: 'name',
      header: 'Item',
      render: (r) => (
        <div>
          <span className="font-medium text-gray-900">{String(r.name)}</span>
          <span className="text-xs text-gray-400 ml-2 font-mono">{String(r.code)}</span>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (r) => <LimsBadge variant="default" size="sm">{String(r.category)}</LimsBadge>,
    },
    { key: 'unit', header: 'Unit', className: 'text-gray-500' },
    {
      key: 'currentStock',
      header: 'Stock',
      render: (r) => {
        const stock = Number(r.currentStock)
        const min = Number(r.minStockLevel || 0)
        const isLow = min > 0 && stock <= min
        return (
          <span className={`font-mono font-medium ${isLow ? 'text-red-600' : 'text-gray-900'}`}>
            {stock}
            {isLow && ' ⚠️'}
          </span>
        )
      },
    },
    {
      key: 'minStockLevel',
      header: 'Min Level',
      render: (r) => <span className="text-gray-500">{String(r.minStockLevel || '-')}</span>,
    },
    {
      key: 'unitCost',
      header: 'Unit Cost',
      render: (r) => <span className="text-gray-700">₹{Number(r.unitCost).toFixed(2)}</span>,
    },
    {
      key: 'actions',
      header: '',
      render: (r) => (
        <div className="flex gap-1">
          <LimsButton
            variant="ghost"
            size="sm"
            onClick={(e: React.MouseEvent) => {
              e.stopPropagation()
              setSelectedItemId(r.id as number)
              setAdjustDialogOpen(true)
            }}
          >
            Adjust
          </LimsButton>
        </div>
      ),
    },
  ]

  function handleAddItem() {
    if (!newItem.name || !newItem.code) return
    createItem.mutate({
      name: newItem.name,
      code: newItem.code,
      category: newItem.category as 'REAGENT' | 'CONSUMABLE' | 'STATIONERY' | 'EQUIPMENT' | 'OTHER',
      unit: newItem.unit,
      minStockLevel: newItem.minStockLevel ? Number(newItem.minStockLevel) : undefined,
    }, {
      onSuccess: () => {
        utils.inventory.listItems.invalidate()
        setAddDialogOpen(false)
        setNewItem({ name: '', code: '', category: 'REAGENT', unit: 'NOS', minStockLevel: '' })
      },
    })
  }

  function handleAdjust() {
    if (!selectedItemId || !adjustQty) return
    const qty = parseFloat(adjustQty)
    if (isNaN(qty) || qty <= 0) return

    adjustStock.mutate({
      itemId: selectedItemId,
      type: adjustType,
      quantity: qty,
      notes: adjustNotes || undefined,
    }, {
      onSuccess: () => {
        utils.inventory.listItems.invalidate()
        utils.inventory.stockMovements.invalidate()
        setAdjustDialogOpen(false)
        setAdjustQty('')
        setAdjustNotes('')
        setSelectedItemId(null)
      },
    })
  }

  return (
    <div className="space-y-6">
      <LimsPageHeader
        title="Inventory"
        subtitle="Track reagents, consumables, and lab supplies"
        actions={
          <LimsButton onClick={() => setAddDialogOpen(true)}>Add Item</LimsButton>
        }
      />

      <LimsCard padding="md">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
          <div className="flex-1">
            <LimsInput
              placeholder="Search items..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              icon={
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              }
            />
          </div>
          <div className="w-full sm:w-40">
            <LimsSelect value={category} onChange={(e) => setCategory(e.target.value)} options={categoryOptions} />
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
            <input
              type="checkbox"
              checked={showLowStock}
              onChange={(e) => setShowLowStock(e.target.checked)}
              className="rounded border-gray-300"
            />
            Low stock only
          </label>
        </div>
      </LimsCard>

      <LimsTable
        columns={columns}
        data={data}
        keyExtractor={(r) => r.id as number}
        loading={isLoading}
        emptyMessage="No inventory items found."
        striped
      />

      {/* Add Item Dialog */}
      <LimsDialog
        open={addDialogOpen}
        onClose={() => setAddDialogOpen(false)}
        title="Add Inventory Item"
        size="md"
        footer={
          <>
            <LimsButton variant="secondary" onClick={() => setAddDialogOpen(false)}>Cancel</LimsButton>
            <LimsButton variant="primary" onClick={handleAddItem} loading={createItem.isPending} disabled={!newItem.name || !newItem.code}>
              Add Item
            </LimsButton>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
              <input value={newItem.name} onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Code *</label>
              <input value={newItem.code} onChange={(e) => setNewItem({ ...newItem, code: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <LimsSelect value={newItem.category} onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
                options={categoryOptions.filter(o => o.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Unit</label>
              <input value={newItem.unit} onChange={(e) => setNewItem({ ...newItem, unit: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Min Stock Level</label>
              <input type="number" value={newItem.minStockLevel} onChange={(e) => setNewItem({ ...newItem, minStockLevel: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg" />
            </div>
          </div>
        </div>
      </LimsDialog>

      {/* Adjust Stock Dialog */}
      <LimsDialog
        open={adjustDialogOpen}
        onClose={() => setAdjustDialogOpen(false)}
        title="Adjust Stock"
        size="sm"
        footer={
          <>
            <LimsButton variant="secondary" onClick={() => setAdjustDialogOpen(false)}>Cancel</LimsButton>
            <LimsButton variant="primary" onClick={handleAdjust} loading={adjustStock.isPending} disabled={!adjustQty || parseFloat(adjustQty) <= 0}>
              Apply
            </LimsButton>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
            <LimsSelect value={adjustType} onChange={(e) => setAdjustType(e.target.value as 'IN' | 'OUT' | 'ADJUSTMENT')}
              options={[
                { value: 'IN', label: 'Stock In' },
                { value: 'OUT', label: 'Stock Out' },
                { value: 'ADJUSTMENT', label: 'Adjustment' },
              ]} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Quantity</label>
            <input type="number" value={adjustQty} onChange={(e) => setAdjustQty(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea value={adjustNotes} onChange={(e) => setAdjustNotes(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg min-h-[60px]" />
          </div>
        </div>
      </LimsDialog>
    </div>
  )
}

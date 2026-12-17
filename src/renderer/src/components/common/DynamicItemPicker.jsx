import React, { useState, useMemo, useEffect } from 'react'
import { getItemGroups } from '../../services/itemGroupApi'
import {
  formatItemDisplayName,
  formatItemDisplayCode,
  normalizeDisplaySettings
} from '../../../../shared/itemDisplayFormatter'

/**
 * Dynamic 3-Step Group & Item Selector (Section 6):
 * 1. Select Main Group -> 2. Load Inner Groups -> 3. Search & select Item Master
 * formatted by the group's displaySettings (showing stock & price).
 */
export default function DynamicItemPicker({
  isOpen,
  onClose,
  companyId,
  items = [],
  priceMode = 'sales', // 'sales' | 'purchase'
  onSelectItem
}) {
  const [groups, setGroups] = useState([])
  const [selectedMainId, setSelectedMainId] = useState('')
  const [selectedInnerId, setSelectedInnerId] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    if (!isOpen || !companyId) return
    getItemGroups(companyId, { showDeleted: false })
      .then((res) => setGroups(Array.isArray(res) ? res : []))
      .catch(() => setGroups([]))
  }, [isOpen, companyId])

  const mainGroups = useMemo(
    () => groups.filter((g) => !g.parentId && g.status !== 'deleted'),
    [groups]
  )

  const innerGroups = useMemo(() => {
    if (!selectedMainId) return groups.filter((g) => g.parentId && g.status !== 'deleted')
    return groups.filter((g) => String(g.parentId) === String(selectedMainId) && g.status !== 'deleted')
  }, [groups, selectedMainId])

  const groupMap = useMemo(() => new Map(groups.map((g) => [g.id, g])), [groups])

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase()
    return items.filter((it) => {
      if (it.status === 'deleted') return false

      const itemMainId = it.mainGroupId ?? it.group?.parentId ?? it.groupId
      const itemInnerId = it.innerGroupId ?? it.groupId

      if (selectedMainId && String(itemMainId) !== String(selectedMainId)) {
        const g = groupMap.get(it.groupId)
        if (!g || String(g.parentId ?? g.id) !== String(selectedMainId)) return false
      }
      if (selectedInnerId && String(itemInnerId) !== String(selectedInnerId) && String(it.groupId) !== String(selectedInnerId)) {
        return false
      }

      if (!q) return true
      const dispName = formatItemDisplayName(it).toLowerCase()
      const dispCode = formatItemDisplayCode(it).toLowerCase()
      return (
        (it.name || '').toLowerCase().includes(q) ||
        (it.sku || '').toLowerCase().includes(q) ||
        (it.series || '').toLowerCase().includes(q) ||
        (it.specification || '').toLowerCase().includes(q) ||
        dispName.includes(q) ||
        dispCode.includes(q)
      )
    })
  }, [items, selectedMainId, selectedInnerId, search, groupMap])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-[920px] max-h-[85vh] rounded-[4px] shadow-2xl border border-gray-300 flex flex-col overflow-hidden">
        <div className="px-4 py-2.5 bg-[#f5f7fa] border-b border-gray-300 flex items-center justify-between">
          <div>
            <h3 className="text-[14px] font-semibold text-gray-800">
              Dynamic Group &amp; Item Selector
            </h3>
            <p className="text-[11px] text-gray-500">
              1. Main Group → 2. Inner Group → 3. Search &amp; Select Item (with configured display name, stock &amp; price)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-xs text-gray-600 hover:text-gray-900 px-2 py-1 cursor-pointer"
          >
            ✕ Close
          </button>
        </div>

        {/* Filter Bar */}
        <div className="p-3 bg-[#fafafa] border-b border-gray-200 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div>
            <label className="block text-[11px] font-medium text-gray-600 mb-0.5">
              1. Main Group
            </label>
            <select
              value={selectedMainId}
              onChange={(e) => {
                setSelectedMainId(e.target.value)
                setSelectedInnerId('')
              }}
              className="w-full border border-gray-300 rounded-[3px] px-2 py-1.5 text-xs bg-white"
            >
              <option value="">-- All Main Groups --</option>
              {mainGroups.map((g) => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-gray-600 mb-0.5">
              2. Inner Group
            </label>
            <select
              value={selectedInnerId}
              onChange={(e) => setSelectedInnerId(e.target.value)}
              className="w-full border border-gray-300 rounded-[3px] px-2 py-1.5 text-xs bg-white"
            >
              <option value="">-- All Inner Groups ({innerGroups.length}) --</option>
              {innerGroups.map((g) => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-gray-600 mb-0.5">
              3. Search Name / Code / Series
            </label>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search item name, SKU, series..."
              autoFocus
              className="w-full border border-gray-300 rounded-[3px] px-2.5 py-1.5 text-xs bg-white outline-none focus:border-[#005fb8]"
            />
          </div>
        </div>

        {/* Results Table */}
        <div className="flex-1 overflow-y-auto">
          <table className="w-full text-xs border-collapse">
            <thead className="bg-[#f0f3f7] sticky top-0 border-b border-gray-300">
              <tr>
                <th className="p-2 text-left">Display Item Name</th>
                <th className="p-2 text-left">Code / SKU</th>
                <th className="p-2 text-left">Group Hierarchy</th>
                <th className="p-2 text-left">Section</th>
                <th className="p-2 text-right">Stock</th>
                <th className="p-2 text-right">{priceMode === 'purchase' ? 'Purch ₹' : 'Sales ₹'}</th>
                <th className="p-2 text-center w-20">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-gray-400">
                    No matching items found.
                  </td>
                </tr>
              ) : filteredItems.slice(0, 150).map((it) => {
                const groupObj = groupMap.get(it.innerGroupId || it.groupId) || it.group
                const parentObj = groupMap.get(it.mainGroupId || groupObj?.parentId) || groupObj?.parent
                const settings = normalizeDisplaySettings(groupObj?.displaySettings || parentObj?.displaySettings)
                const displayName = formatItemDisplayName(it, settings, {
                  mainGroupName: parentObj?.name || '',
                  innerGroupName: groupObj?.name || ''
                })
                const displayCode = formatItemDisplayCode(it, settings, {
                  innerGroupName: groupObj?.name || ''
                })
                const price = priceMode === 'purchase'
                  ? (it.purchasePrice || it.salesPrice || '0')
                  : (it.salesPrice || it.purchasePrice || '0')

                return (
                  <tr
                    key={it.id}
                    onDoubleClick={() => {
                      onSelectItem(it)
                      onClose()
                    }}
                    className="border-b border-gray-200 hover:bg-blue-50/40 cursor-pointer"
                  >
                    <td className="p-2 font-medium text-gray-900">{displayName}</td>
                    <td className="p-2 font-mono text-[11px] text-gray-600">{displayCode || '-'}</td>
                    <td className="p-2 text-[11px] text-gray-600">
                      {settings.showGroupInDropdown
                        ? [parentObj?.name, groupObj?.name].filter(Boolean).join(' → ') || '-'
                        : '(Hidden by group setting)'}
                    </td>
                    <td className="p-2 text-[11px] text-gray-600">{it.specification || '-'}</td>
                    <td className="p-2 text-right tabular-nums">{it.opQty || '0'} {it.uom}</td>
                    <td className="p-2 text-right font-semibold tabular-nums">₹{price}</td>
                    <td className="p-2 text-center">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectItem(it)
                          onClose()
                        }}
                        className="px-2.5 py-1 bg-[#005fb8] text-white rounded-[2px] text-[11px] hover:bg-[#004a91] cursor-pointer"
                      >
                        Select
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

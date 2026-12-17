import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react'
import { useCompanyStore } from '../../store/companyStore'
import {
  getLedgerGroups,
  createLedgerGroup,
  updateLedgerGroup,
  deleteLedgerGroup,
  permanentDeleteLedgerGroup
} from '../../services/ledgerGroupApi'
import { toast, ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import LedgersGroupMasterAdd from './LedgersGroupMasterAdd'
import LedgersGroupMasterUpdate from './LedgersGroupMasterUpdate'
import LedgersGroupMasterView from './LedgersGroupMasterView'
import LedgersGroupMasterDelete from './LedgersGroupMasterDelete'
import ConfirmModal from '../../components/common/ConfirmModal'

// ── SVG Icons ────────────────────────────────────────────────────────
const IconPlus = () => (
  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
  </svg>
)
const IconTrash = () => (
  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
  </svg>
)
const IconBack = () => (
  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
  </svg>
)
const IconEye = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
  </svg>
)
const IconEdit = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
  </svg>
)
const IconTrashSmall = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
  </svg>
)
const IconFilter = () => (
  <svg className="w-3 h-3 cursor-pointer transition-colors hover:text-[#005fb8]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
  </svg>
)
const IconSortUp = ({ active, desc }) => (
  <svg
    className={`w-3 h-3 cursor-pointer transition-all ${active ? 'text-[#005fb8]' : 'text-gray-400'} ${desc ? 'rotate-180' : ''}`}
    fill="none" stroke="currentColor" viewBox="0 0 24 24"
  >
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 15l7-7 7 7" />
  </svg>
)

const StatusBadge = ({ status }) => {
  if (status === 'active') return <span className="px-1.5 py-0.5 text-[10px] rounded-xl font-semibold uppercase bg-[#dcfce7] text-[#166534] border border-[#bbf7d0]">Active</span>
  if (status === 'disabled') return <span className="px-1.5 py-0.5 text-[10px] rounded-xl font-semibold uppercase bg-[#fee2e2] text-[#dc2626] border border-[#fecaca]">Disabled</span>
  if (status === 'deleted') return <span className="px-1.5 py-0.5 text-[10px] rounded-xl font-semibold uppercase bg-[#fee2e2] text-[#991b1b] border border-[#fecaca]">Deleted</span>
  return null
}

const DRAWER_DEFAULT = {
  isOpen: false,
  mode: 'add',
  data: { id: 0, name: '', parent: '', status: 'active' },
  parentSearchTerm: '',
  showParentDropdown: false
}

const CONFIRM_MODAL_DEFAULT = {
  isOpen: false,
  id: null
}

const LedgersGroupMaster = () => {
  const { currentCompany } = useCompanyStore()
  const companyId = currentCompany?.id

  const [groups, setGroups] = useState([])
  const [loading, setLoading] = useState(false)
  const [fetchError, setFetchError] = useState('')
  const [drawer, setDrawer] = useState(DRAWER_DEFAULT)
  const [isSaving, setIsSaving] = useState(false)
  const [isShowingDeleted, setIsShowingDeleted] = useState(false)
  const [globalSearchText, setGlobalSearchText] = useState('')
  const [columnFilters, setColumnFilters] = useState({ 0: '', 1: '', 2: '' })
  const [visibleFilters, setVisibleFilters] = useState({ 0: false, 1: false, 2: false })
  const [sortConfig, setSortConfig] = useState({ column: -1, ascending: true })
  const [confirmModal, setConfirmModal] = useState(CONFIRM_MODAL_DEFAULT)

  const dropdownRef = useRef(null)
  const parentInputRef = useRef(null)

  // ── Fetch ────────────────────────────────────────────────────────
  const fetchGroups = useCallback(async () => {
    if (!companyId) return
    setLoading(true)
    setFetchError('')
    try {
      const data = await getLedgerGroups(companyId, { showDeleted: isShowingDeleted })
      setGroups(data)
    } catch (err) {
      setFetchError(err.message || 'Failed to load ledger groups.')
    } finally {
      setLoading(false)
    }
  }, [companyId, isShowingDeleted])

  useEffect(() => { fetchGroups() }, [fetchGroups])

  // ── Click outside dropdown ───────────────────────────────────────
  useEffect(() => {
    const handler = (e) => {
      if (
        dropdownRef.current && !dropdownRef.current.contains(e.target) &&
        parentInputRef.current && !parentInputRef.current.contains(e.target)
      ) {
        setDrawer((prev) => ({ ...prev, showParentDropdown: false }))
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  // ── Keyboard shortcuts ───────────────────────────────────────────
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape' && drawer.isOpen) closeDrawer()
      if (e.key === 'F2' && drawer.isOpen && (drawer.mode === 'add' || drawer.mode === 'edit')) {
        e.preventDefault()
        saveData()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [drawer, isSaving])

  // ── Hierarchy helpers ────────────────────────────────────────────
  const getGroupPath = useCallback((groupName, groupsList = groups) => {
    if (!groupName) return 'Primary'
    const path = [groupName]
    let current = groupsList.find((g) => g.name === groupName)
    while (current && current.parent && current.parent !== 'Primary') {
      path.unshift(current.parent)
      current = groupsList.find((g) => g.name === current.parent)
    }
    return path.join(' > ')
  }, [groups])

  const getDescendants = useCallback((groupName) => {
    const descendants = []
    const queue = [groupName]
    while (queue.length > 0) {
      const current = queue.shift()
      const children = groups.filter((g) => g.parent === current)
      children.forEach((child) => {
        descendants.push(child.name)
        queue.push(child.name)
      })
    }
    return descendants
  }, [groups])

  const hasChildren = useCallback((groupName) =>
    groups.some((g) => g.parent === groupName), [groups])

  const wouldCreateCircularDependency = useCallback((groupName, newParent) => {
    if (!newParent) return false
    if (groupName === newParent) return true
    let current = newParent
    const visited = new Set()
    while (current) {
      if (current === groupName) return true
      if (visited.has(current)) return true
      visited.add(current)
      const parentGroup = groups.find((g) => g.name === current)
      current = parentGroup?.parent
    }
    return false
  }, [groups])

  const checkDuplicateGroupName = useCallback((name, parent) => {
    const trimmedName = name.trim().toLowerCase()
    const trimmedParent = (parent || '').trim().toLowerCase()
    return groups.some((g) => {
      if (drawer.mode === 'edit' && g.id === drawer.data.id) return false
      return (
        g.name.trim().toLowerCase() === trimmedName &&
        (g.parent || '').trim().toLowerCase() === trimmedParent
      )
    })
  }, [groups, drawer.mode, drawer.data.id])

  // ── Dropdown list builders ───────────────────────────────────────
  const hierarchicalDropdownList = useMemo(() => {
    const availableGroups = groups.filter((g) => g.status === 'active')
    let excludeNames = []
    if (drawer.mode === 'edit' && drawer.data.name) {
      excludeNames = [drawer.data.name, ...getDescendants(drawer.data.name)]
    }
    const filtered = availableGroups.filter((g) => !excludeNames.includes(g.name))

    const buildTree = (parentName = null, level = 0) => {
      return filtered
        .filter((g) => {
          if (parentName === null) return !g.parent || g.parent === 'Primary'
          return g.parent === parentName
        })
        .sort((a, b) => a.name.localeCompare(b.name))
        .flatMap((g) => {
          const childCount = filtered.filter((c) => c.parent === g.name).length
          const row = {
            name: g.name,
            level,
            childCount,
            hasChildren: childCount > 0,
            isPrimary: g.isPrimary || false,
            path: getGroupPath(g.name)
          }
          if (childCount > 0) return [row, ...buildTree(g.name, level + 1)]
          return [row]
        })
    }
    return buildTree()
  }, [groups, drawer.mode, drawer.data.name, getDescendants, getGroupPath])

  const filteredDropdownList = useMemo(() => {
    if (!drawer.parentSearchTerm) return hierarchicalDropdownList
    const lowerSearch = drawer.parentSearchTerm.toLowerCase()
    const availableGroups = groups.filter((g) => g.status === 'active')
    let excludeNames = []
    if (drawer.mode === 'edit' && drawer.data.name) {
      excludeNames = [drawer.data.name, ...getDescendants(drawer.data.name)]
    }
    const filtered = availableGroups.filter((g) => !excludeNames.includes(g.name))
    const matchingNames = new Set()
    const ancestorNames = new Set()
    filtered.forEach((g) => {
      if (g.name.toLowerCase().includes(lowerSearch)) {
        matchingNames.add(g.name)
        let current = filtered.find((f) => f.name === g.parent)
        while (current) {
          ancestorNames.add(current.name)
          current = filtered.find((f) => f.name === current.parent)
        }
      }
    })
    const visibleNames = new Set([...matchingNames, ...ancestorNames])
    const buildFilteredTree = (parentName = null, level = 0) => {
      return filtered
        .filter((g) => {
          const isRoot = parentName === null
          const matchesParent = isRoot
            ? (!g.parent || g.parent === 'Primary')
            : g.parent === parentName
          return matchesParent && visibleNames.has(g.name)
        })
        .sort((a, b) => a.name.localeCompare(b.name))
        .flatMap((g) => {
          const visibleChildCount = filtered.filter(
            (c) => c.parent === g.name && visibleNames.has(c.name)
          ).length
          const row = {
            name: g.name,
            level,
            childCount: filtered.filter((c) => c.parent === g.name).length,
            hasChildren: visibleChildCount > 0,
            isPrimary: g.isPrimary || false,
            path: getGroupPath(g.name),
            isMatch: matchingNames.has(g.name)
          }
          if (visibleChildCount > 0) return [row, ...buildFilteredTree(g.name, level + 1)]
          return [row]
        })
    }
    return buildFilteredTree()
  }, [drawer.parentSearchTerm, hierarchicalDropdownList, groups, drawer.mode, drawer.data.name, getDescendants, getGroupPath])

  const dropdownDisplayList = drawer.parentSearchTerm ? filteredDropdownList : hierarchicalDropdownList

  // ── Table data ───────────────────────────────────────────────────
  const hierarchicalGroups = useMemo(() => {
    if (isShowingDeleted) {
      return groups.map((g) => ({ ...g, level: 0, hasChildren: false }))
    }
    const buildTree = (parentName = null, level = 0) => {
      return groups
        .filter((g) => {
          if (parentName === null) return !g.parent || g.parent === 'Primary'
          return g.parent === parentName
        })
        .sort((a, b) => a.name.localeCompare(b.name))
        .flatMap((g) => {
          const row = { ...g, level, hasChildren: hasChildren(g.name) }
          return [row, ...buildTree(g.name, level + 1)]
        })
    }
    return buildTree()
  }, [groups, hasChildren, isShowingDeleted])

  const filteredRows = useMemo(() => {
    let rows = [...hierarchicalGroups]
    if (globalSearchText.trim()) {
      const s = globalSearchText.toLowerCase()
      rows = rows.filter((r) =>
        r.name.toLowerCase().includes(s) ||
        (r.parent || '').toLowerCase().includes(s) ||
        r.status.toLowerCase().includes(s)
      )
    }
    if (columnFilters[0]) rows = rows.filter((r) => r.name.toLowerCase().includes(columnFilters[0].toLowerCase()))
    if (columnFilters[1]) rows = rows.filter((r) => (r.parent || '').toLowerCase().includes(columnFilters[1].toLowerCase()))
    if (columnFilters[2]) rows = rows.filter((r) => r.status.toLowerCase().includes(columnFilters[2].toLowerCase()))
    if (sortConfig.column >= 0) {
      const key = sortConfig.column === 0 ? 'name' : sortConfig.column === 1 ? 'parent' : 'status'
      rows.sort((a, b) => {
        const cmp = (a[key] || '').localeCompare(b[key] || '')
        return sortConfig.ascending ? cmp : -cmp
      })
    }
    return rows
  }, [hierarchicalGroups, globalSearchText, columnFilters, sortConfig])

  // ── Drawer actions ───────────────────────────────────────────────
  const openDrawer = useCallback((mode, record = null) => {
    const defaultData = { id: 0, name: '', parent: '', status: 'active' }
    const data = record
      ? { id: record.id, name: record.name, parent: record.parent || '', status: record.status }
      : defaultData
    setDrawer({
      isOpen: true,
      mode,
      data,
      parentSearchTerm: data.parent || '',
      showParentDropdown: false
    })
  }, [])

  const closeDrawer = useCallback(() => {
    setDrawer(DRAWER_DEFAULT)
  }, [])

  const handleFormChange = useCallback((field, value) => {
    setDrawer((prev) => ({ ...prev, data: { ...prev.data, [field]: value } }))
  }, [])

  const handleParentSearch = useCallback((value) => {
    setDrawer((prev) => ({ ...prev, parentSearchTerm: value, showParentDropdown: true }))
  }, [])

  const selectParent = useCallback((parentName) => {
    setDrawer((prev) => ({
      ...prev,
      parentSearchTerm: parentName || '',
      showParentDropdown: false,
      data: { ...prev.data, parent: parentName }
    }))
  }, [])

  const toggleStatus = useCallback(() => {
    setDrawer((prev) => ({
      ...prev,
      data: { ...prev.data, status: prev.data.status === 'active' ? 'disabled' : 'active' }
    }))
  }, [])

  // ── Save ─────────────────────────────────────────────────────────
  const saveData = useCallback(async () => {
    if (!drawer.data.name.trim()) { toast.warn('Group Name is required.'); return }
    if (wouldCreateCircularDependency(drawer.data.name, drawer.data.parent)) {
      toast.error('Cannot set this parent: it would create a circular dependency.')
      return
    }
    if (checkDuplicateGroupName(drawer.data.name, drawer.data.parent)) {
      const parentDisplay = drawer.data.parent || 'Primary'
      toast.error(`Group "${drawer.data.name}" already exists under "${parentDisplay}".`)
      return
    }
    if (!companyId) { toast.warn('No company selected.'); return }
    setIsSaving(true)
    try {
      if (drawer.mode === 'add') {
        await createLedgerGroup({ companyId, name: drawer.data.name, parent: drawer.data.parent || null })
        toast.success('Group created successfully!')
      } else if (drawer.mode === 'edit') {
        await updateLedgerGroup(drawer.data.id, {
          name: drawer.data.name,
          parent: drawer.data.parent || null,
          status: drawer.data.status
        })
        toast.success('Group updated successfully!')
      }
      closeDrawer()
      await fetchGroups()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setIsSaving(false)
    }
  }, [drawer, companyId, wouldCreateCircularDependency, checkDuplicateGroupName, closeDrawer, fetchGroups])

  // ── Delete ───────────────────────────────────────────────────────
  const deleteData = useCallback(async () => {
    setIsSaving(true)
    try {
      await deleteLedgerGroup(drawer.data.id, 'Admin', true)
      toast.success('Group and all sub-groups deleted successfully.')
      closeDrawer()
      await fetchGroups() // ✅ Refresh the list after delete
    } catch (err) {
      toast.error(err.message)
    } finally {
      setIsSaving(false)
    }
  }, [drawer, closeDrawer, fetchGroups])

  // ── Permanent delete ─────────────────────────────────────────────
  const openConfirmModal = useCallback((id) => {
    setConfirmModal({ isOpen: true, id })
  }, [])

  const closeConfirmModal = useCallback(() => {
    setConfirmModal(CONFIRM_MODAL_DEFAULT)
  }, [])

  const handlePermanentDelete = useCallback(async () => {
    const id = confirmModal.id
    closeConfirmModal()
    try {
      await permanentDeleteLedgerGroup(id)
      toast.success('Group permanently deleted.')
      await fetchGroups()
    } catch (err) {
      toast.error(err.message)
    }
  }, [confirmModal.id, closeConfirmModal, fetchGroups])

  // ── Sort / Filter helpers ────────────────────────────────────────
  const handleSort = useCallback((colIndex) => {
    setSortConfig((prev) =>
      prev.column === colIndex
        ? { column: colIndex, ascending: !prev.ascending }
        : { column: colIndex, ascending: true }
    )
  }, [])

  const toggleFilter = useCallback((colIndex) => {
    setVisibleFilters((prev) => {
      const next = { ...prev, [colIndex]: !prev[colIndex] }
      if (!next[colIndex]) setColumnFilters((p) => ({ ...p, [colIndex]: '' }))
      return next
    })
  }, [])

  const hideFilterIfEmpty = useCallback((colIndex) => {
    if (!columnFilters[colIndex]) setVisibleFilters((prev) => ({ ...prev, [colIndex]: false }))
  }, [columnFilters])

  // ── Columns definition ───────────────────────────────────────────
  const columns = useMemo(() => [
    { id: 0, label: 'Group Name' },
    { id: 1, label: 'Parent Group', w: '200px' },
    {
      id: 2,
      label: 'Status',
      w: '100px',
      center: true,
      isSelect: true,
      opts: ['active', 'disabled', 'deleted'],
      hideFilterWhenDeleted: true
    }
  ], [])

  const btnClass = 'px-3.5 py-1 text-xs rounded-[3px] cursor-pointer font-medium inline-flex items-center gap-1.5 transition-all border shadow-sm'
  const iconBtnClass = 'p-1 text-gray-500 rounded-[3px] cursor-pointer transition-colors hover:bg-gray-200 hover:text-[#005fb8] outline-none'

  if (!companyId) {
    return (
      <div className="flex items-center justify-center h-full text-gray-400 text-sm">
        Please select a company first.
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col bg-white relative z-10 overflow-hidden w-full h-full">
      <ToastContainer position="bottom-center" autoClose={3000} hideProgressBar={false} newestOnTop closeOnClick pauseOnHover draggable theme="light" />

      {/* ── Confirm Modal ── */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title="Permanently Delete Group"
        message="Warning: This will clear the group permanently. This action cannot be undone. Are you sure?"
        confirmText="Delete Permanently"
        cancelText="Cancel"
        variant="danger"
        onConfirm={handlePermanentDelete}
        onCancel={closeConfirmModal}
      />


      {/* Header */}
<div className="px-4 py-3 bg-white flex items-center justify-between shrink-0 border-b border-gray-200">
  <div className="flex items-center gap-3">
    <h3 className="text-[15px] font-semibold text-gray-800 tracking-tight whitespace-nowrap mr-2">
      {isShowingDeleted ? 'Deleted Groups' : 'Ledger Groups'}
    </h3>
    {!isShowingDeleted && (
      <button
        className={`${btnClass} bg-[#005fb8] text-white border-transparent transition-all ${
          drawer.isOpen
            ? 'opacity-40 cursor-not-allowed pointer-events-none'
            : 'hover:bg-[#004a91]'
        }`}
        onClick={() => openDrawer('add')}
        disabled={drawer.isOpen}
      >
        <IconPlus /> Add Group
      </button>
    )}
    <button
      className={`${btnClass} transition-all ${
        drawer.isOpen
          ? 'opacity-40 cursor-not-allowed pointer-events-none bg-[#fbfbfb] border-gray-300 text-gray-400'
          : isShowingDeleted
            ? 'bg-blue-50 text-[#005fb8] border-blue-200 hover:bg-blue-100'
            : 'bg-[#fbfbfb] text-red-600 border-gray-300 hover:bg-red-50'
      }`}
      onClick={() => {
        setIsShowingDeleted(!isShowingDeleted)
        setSortConfig({ column: -1, ascending: true })
        closeDrawer()
        setVisibleFilters({ 0: false, 1: false, 2: false })
        setColumnFilters({ 0: '', 1: '', 2: '' })
      }}
      disabled={drawer.isOpen}
    >
      {isShowingDeleted
        ? <><IconBack /><span>Active Groups</span></>
        : <><IconTrash /><span>Deleted Groups</span></>
      }
    </button>
  </div>
  <div className="flex items-center gap-3 relative">
    <svg className="w-3 h-3 absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
    <input
      type="text"
      className="w-[220px] border border-gray-300 rounded-[3px] py-1.5 pr-2 pl-7 text-xs outline-none focus:border-[#005fb8]"
      placeholder="Search groups..."
      value={globalSearchText}
      onChange={(e) => setGlobalSearchText(e.target.value)}
    />
  </div>
</div>

      {/* Table */}
      <div
        className="overflow-y-auto flex-1 transition-all duration-300 ease-in-out"
        style={{ marginRight: drawer.isOpen ? '360px' : '0px' }}
      >
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <div className="text-sm text-gray-500 flex items-center gap-2">
              <svg className="animate-spin w-4 h-4 text-[#005fb8]" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
              Loading groups...
            </div>
          </div>
        ) : fetchError ? (
          <div className="flex items-center justify-center h-32">
            <div className="text-sm text-red-500">
              {fetchError}
              <button className="ml-2 text-[#005fb8] underline text-xs" onClick={fetchGroups}>Retry</button>
            </div>
          </div>
        ) : (
          <table className="w-full border-collapse whitespace-nowrap">
            <thead>
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.id}
                    style={{ width: col.w }}
                    className="sticky top-0 bg-[#f0f0f0] text-gray-800 text-xs font-semibold text-left border-b border-r border-gray-300 z-10 align-top"
                  >
                    <div className={`p-2 flex items-center justify-between ${col.center ? 'justify-center' : ''}`}>
                      <span className="cursor-pointer flex-1 select-none" onClick={() => handleSort(col.id)}>
                        {col.label}
                      </span>
                      <div className="flex items-center gap-1 text-gray-500 ml-1">
                        {!(isShowingDeleted && col.hideFilterWhenDeleted) && (
                          <span onClick={() => toggleFilter(col.id)}>
                            <IconFilter />
                          </span>
                        )}
                        <span onClick={() => handleSort(col.id)}>
                          <IconSortUp
                            active={sortConfig.column === col.id}
                            desc={sortConfig.column === col.id && !sortConfig.ascending}
                          />
                        </span>
                      </div>
                    </div>
                    {visibleFilters[col.id] && (
                      <div className="px-2 pb-2">
                        {col.isSelect ? (
                          <select
                            className="w-full border border-gray-300 rounded-[2px] px-1.5 py-[3px] text-[11px] outline-none h-[22px] focus:border-[#005fb8]"
                            value={columnFilters[col.id]}
                            onChange={(e) => setColumnFilters((p) => ({ ...p, [col.id]: e.target.value }))}
                          >
                            <option value="">All</option>
                            {col.opts.map((o) => <option key={o} value={o}>{o}</option>)}
                          </select>
                        ) : (
                          <input
                            type="text"
                            className="w-full border border-gray-300 rounded-[2px] px-1.5 py-[3px] text-[11px] outline-none h-[22px] focus:border-[#005fb8]"
                            placeholder="Filter..."
                            value={columnFilters[col.id]}
                            onChange={(e) => setColumnFilters((p) => ({ ...p, [col.id]: e.target.value }))}
                            onBlur={() => hideFilterIfEmpty(col.id)}
                            autoFocus
                          />
                        )}
                      </div>
                    )}
                  </th>
                ))}

                <th className="sticky top-0 bg-[#f0f0f0] border-b border-r border-gray-300 z-10 w-[60px]">
                  <div className="p-2 text-center text-xs font-semibold">View</div>
                </th>
                {isShowingDeleted && (
                  <th className="sticky top-0 bg-[#f0f0f0] border-b border-r border-gray-300 z-10 w-[140px]">
                    <div className="p-2 text-xs font-semibold">Deleted By</div>
                  </th>
                )}
                {!isShowingDeleted && (
                  <th className="sticky top-0 bg-[#f0f0f0] border-b border-r border-gray-300 z-10 w-[60px]">
                    <div className="p-2 text-center text-xs font-semibold">Edit</div>
                  </th>
                )}
                <th className="sticky top-0 bg-[#f0f0f0] border-b border-r border-gray-300 z-10 w-[60px]">
                  <div className="p-2 text-center text-xs font-semibold">Delete</div>
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((row, idx) => (
                <tr key={`${row.id}-${idx}`} className="hover:bg-blue-50/50 group">
                  <td className={`px-3 py-1.5 text-[13px] border-b border-r border-gray-200 ${row.isPrimary ? 'text-[#005fb8] font-semibold' : row.status !== 'active' ? 'text-gray-500' : 'text-gray-800 font-medium'}`}>
                    {row.name}
                    {row.status === 'disabled' && <span className="text-red-500 ml-1 text-xs">(Disabled)</span>}
                  </td>
                  <td className={`px-3 py-1.5 text-[13px] border-b border-r border-gray-200 text-xs ${row.status !== 'active' ? 'text-gray-400' : 'text-gray-600'}`}>
                    {row.parent && row.parent !== 'Primary'
                      ? <span>{row.parent}</span>
                      : <span className="text-gray-400 italic">Primary</span>
                    }
                  </td>
                  <td className="px-3 py-1.5 border-b border-r border-gray-200 text-center">
                    <StatusBadge status={row.status} />
                  </td>
                  <td className="px-3 py-1.5 border-b border-r border-gray-200 text-center">
                    <button className={`${iconBtnClass} mx-auto block`} onClick={() => openDrawer('view', row)}>
                      <IconEye />
                    </button>
                  </td>
                  {isShowingDeleted && (
                    <td className="px-3 py-1.5 text-[13px] border-b border-r border-gray-200 text-gray-500">
                      {row.deletedBy}
                    </td>
                  )}
                  {!isShowingDeleted && (
                    <td className="px-3 py-1.5 border-b border-r border-gray-200 text-center">
                      {row.isPrimary ? (
                        <span className="text-gray-300 text-xs">—</span>
                      ) : (
                        <button className={`${iconBtnClass} mx-auto block`} onClick={() => openDrawer('edit', row)}>
                          <IconEdit />
                        </button>
                      )}
                    </td>
                  )}
                  <td className="px-3 py-1.5 border-b border-r border-gray-200 text-center">
                    {row.isPrimary ? (
                      <span className="text-gray-300 text-xs">—</span>
                    ) : isShowingDeleted ? (
                      <button
                        className={`${iconBtnClass} text-red-500 hover:bg-red-100 hover:text-red-700 mx-auto block`}
                        title="Clear Permanently"
                        onClick={() => openConfirmModal(row.id)}
                      >
                        <IconTrashSmall />
                      </button>
                    ) : (
                      <button
                        className={`${iconBtnClass} text-red-500 hover:bg-red-50 hover:text-red-700 mx-auto block`}
                        onClick={() => openDrawer('delete', row)}
                      >
                        <IconTrashSmall />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {filteredRows.length === 0 && !loading && (
                <tr>
                  <td colSpan={isShowingDeleted ? 6 : 6} className="p-8 text-center text-sm text-gray-400">
                    No groups found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-2 border-t border-gray-300 bg-[#fbfbfb] text-[11px] text-gray-500 flex justify-between items-center shrink-0">
        <span>Showing {filteredRows.length} records</span>
      </div>

      {/* Drawer Shell */}
      {drawer.isOpen && (
        <div className="absolute top-0 right-0 w-[360px] h-full bg-[#fafafa] border-l border-gray-300 shadow-[-2px_0_8px_rgba(0,0,0,0.05)] z-20 flex flex-col">
          {drawer.mode === 'add' && (
            <LedgersGroupMasterAdd
              data={drawer.data}
              onChange={handleFormChange}
              onSave={saveData}
              onClose={closeDrawer}
              isSaving={isSaving}
              parentSearchTerm={drawer.parentSearchTerm}
              showParentDropdown={drawer.showParentDropdown}
              onParentSearch={handleParentSearch}
              onShowDropdown={() => setDrawer((prev) => ({ ...prev, showParentDropdown: true }))}
              onSelectParent={selectParent}
              dropdownDisplayList={dropdownDisplayList}
              dropdownRef={dropdownRef}
              parentInputRef={parentInputRef}
              getGroupPath={getGroupPath}
            />
          )}
          {drawer.mode === 'edit' && (
            <LedgersGroupMasterUpdate
              data={drawer.data}
              onChange={handleFormChange}
              onSave={saveData}
              onClose={closeDrawer}
              isSaving={isSaving}
              onToggleStatus={toggleStatus}
              parentSearchTerm={drawer.parentSearchTerm}
              showParentDropdown={drawer.showParentDropdown}
              onParentSearch={handleParentSearch}
              onShowDropdown={() => setDrawer((prev) => ({ ...prev, showParentDropdown: true }))}
              onSelectParent={selectParent}
              dropdownDisplayList={dropdownDisplayList}
              dropdownRef={dropdownRef}
              parentInputRef={parentInputRef}
              getGroupPath={getGroupPath}
            />
          )}
          {drawer.mode === 'view' && (
            <LedgersGroupMasterView
              data={drawer.data}
              onClose={closeDrawer}
              getGroupPath={getGroupPath}
            />
          )}
          {drawer.mode === 'delete' && (
            <LedgersGroupMasterDelete
              data={drawer.data}
              onDelete={deleteData}
              onClose={closeDrawer}
              isSaving={isSaving}
            />
          )}
        </div>
      )}
    </div>
  )
}

export default LedgersGroupMaster

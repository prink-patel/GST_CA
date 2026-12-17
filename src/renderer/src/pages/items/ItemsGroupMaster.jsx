// import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react'
// import { useCompanyStore } from '../../store/companyStore'
// import {
//   getItemGroups,
//   createItemGroup,
//   updateItemGroup,
//   deleteItemGroup,
//   permanentDeleteItemGroup
// } from '../../services/itemGroupApi'
// import { toast, ToastContainer } from 'react-toastify'
// import 'react-toastify/dist/ReactToastify.css'
// import ItemsGroupMasterAdd from './ItemsGroupMasterAdd'
// import ItemsGroupMasterUpdate from './ItemsGroupMasterUpdate'
// import ItemsGroupMasterView from './ItemsGroupMasterView'
// import ItemsGroupMasterDelete from './ItemsGroupMasterDelete'
// import ConfirmModal from '../../components/common/ConfirmModal'

// const DRAWER_DEFAULT = {
//   isOpen: false,
//   mode: 'add',
//   data: { id: 0, name: '', parent: '', hsn: '', gst: '', status: 'active' },
//   parentSearchTerm: '',
//   showParentDropdown: false
// }

// const ItemsGroupMaster = () => {
//   const { currentCompany, isLoading: companyLoading, fetchCurrentCompany } = useCompanyStore()

//   const [groups, setGroups] = useState([])
//   const [isLoading, setIsLoading] = useState(false)
//   const [error, setError] = useState(null)
//   const [isShowingDeleted, setIsShowingDeleted] = useState(false)
//   const [globalSearch, setGlobalSearch] = useState('')
//   const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' })
//   const [filters, setFilters] = useState({ name: '', parent: '', hsn: '', gst: '', status: '' })
//   const [activeFilterBox, setActiveFilterBox] = useState(null)

//   const [drawer, setDrawer] = useState(DRAWER_DEFAULT)
//   const [isSaving, setIsSaving] = useState(false)

//   const [confirmModal, setConfirmModal] = useState({ isOpen: false, id: null, groupName: '' })

//   const dropdownRef = useRef(null)
//   const parentInputRef = useRef(null)

//   useEffect(() => {
//     setDrawer(DRAWER_DEFAULT)
//   }, [])

//   useEffect(() => {
//     if (!currentCompany) fetchCurrentCompany()
//   }, [currentCompany, fetchCurrentCompany])

//   const fetchGroups = useCallback(async (overrideShowDeleted) => {
//     if (!currentCompany?.id) return
//     setIsLoading(true)
//     setError(null)
//     const showDeleted = overrideShowDeleted !== undefined ? overrideShowDeleted : isShowingDeleted
//     try {
//       const data = await getItemGroups(currentCompany.id, {
//         showDeleted,
//         sortKey: sortConfig.key,
//         sortDir: sortConfig.direction
//       })
//       setGroups(data)
//     } catch (err) {
//       setError(err.message)
//     } finally {
//       setIsLoading(false)
//     }
//   }, [currentCompany, isShowingDeleted, sortConfig])

//   useEffect(() => {
//     if (currentCompany?.id) fetchGroups()
//   }, [currentCompany, isShowingDeleted, sortConfig, fetchGroups])

//   useEffect(() => {
//     const handleClickOutside = (e) => {
//       if (
//         dropdownRef.current &&
//         !dropdownRef.current.contains(e.target) &&
//         parentInputRef.current &&
//         !parentInputRef.current.contains(e.target)
//       ) {
//         setDrawer((prev) => ({ ...prev, showParentDropdown: false }))
//       }
//     }
//     document.addEventListener('mousedown', handleClickOutside)
//     return () => document.removeEventListener('mousedown', handleClickOutside)
//   }, [])

//   const getGroupPath = useCallback(
//     (groupName, groupsList = groups) => {
//       if (!groupName) return 'Primary'
//       const path = [groupName]
//       let current = groupsList.find((g) => g.name === groupName)
//       while (current && current.parent) {
//         path.unshift(current.parent)
//         current = groupsList.find((g) => g.name === current.parent)
//       }
//       return path.join(' > ')
//     },
//     [groups]
//   )

//   const getDescendants = useCallback(
//     (groupName) => {
//       const descendants = []
//       const queue = [groupName]
//       while (queue.length > 0) {
//         const current = queue.shift()
//         const children = groups.filter((g) => g.parent === current && g.status === 'active')
//         children.forEach((child) => {
//           descendants.push(child.name)
//           queue.push(child.name)
//         })
//       }
//       return descendants
//     },
//     [groups]
//   )

//   const hasChildren = useCallback(
//     (groupName) => groups.some((g) => g.parent === groupName),
//     [groups]
//   )

//   const wouldCreateCircularDependency = useCallback(
//     (groupName, newParent) => {
//       if (!newParent) return false
//       if (groupName === newParent) return true
//       let current = newParent
//       const visited = new Set()
//       while (current) {
//         if (current === groupName) return true
//         if (visited.has(current)) return true
//         visited.add(current)
//         const parentGroup = groups.find((g) => g.name === current)
//         current = parentGroup?.parent
//       }
//       return false
//     },
//     [groups]
//   )

//   const checkDuplicateGroupName = useCallback(
//     (name, parent) => {
//       const trimmedName = name.trim().toLowerCase()
//       const trimmedParent = (parent || '').trim().toLowerCase()
//       return groups.some((g) => {
//         if (drawer.mode === 'edit' && g.id === drawer.data.id) return false
//         return (
//           g.name.trim().toLowerCase() === trimmedName &&
//           (g.parent || '').trim().toLowerCase() === trimmedParent
//         )
//       })
//     },
//     [groups, drawer.mode, drawer.data.id]
//   )

//   const hierarchicalDropdownList = useMemo(() => {
//     const availableGroups = groups.filter((g) => g.status === 'active')
//     let excludeNames = []
//     if (drawer.mode === 'edit' && drawer.data.name) {
//       excludeNames = [drawer.data.name, ...getDescendants(drawer.data.name)]
//     }
//     const filtered = availableGroups.filter((g) => !excludeNames.includes(g.name))

//     const buildTree = (parentName = null, level = 0) => {
//       return filtered
//         .filter((g) => (parentName === null ? !g.parent : g.parent === parentName))
//         .sort((a, b) => {
//           if (drawer.data.gst) {
//             const aMatch = a.gst === drawer.data.gst
//             const bMatch = b.gst === drawer.data.gst
//             if (aMatch && !bMatch) return -1
//             if (!aMatch && bMatch) return 1
//           }
//           return a.name.localeCompare(b.name)
//         })
//         .flatMap((g) => {
//           const childCount = filtered.filter((c) => c.parent === g.name).length
//           const row = {
//             name: g.name,
//             hsn: g.hsn,
//             gst: g.gst,
//             level,
//             childCount,
//             hasChildren: childCount > 0,
//             gstMatch: drawer.data.gst ? g.gst === drawer.data.gst : false,
//             path: getGroupPath(g.name)
//           }
//           if (childCount > 0) return [row, ...buildTree(g.name, level + 1)]
//           return [row]
//         })
//     }
//     return buildTree()
//   }, [groups, drawer.mode, drawer.data.name, drawer.data.gst, getDescendants, getGroupPath])

//   const filteredDropdownList = useMemo(() => {
//     if (!drawer.parentSearchTerm) return hierarchicalDropdownList
//     const lowerSearch = drawer.parentSearchTerm.toLowerCase()
//     const availableGroups = groups.filter((g) => g.status === 'active')
//     let excludeNames = []
//     if (drawer.mode === 'edit' && drawer.data.name) {
//       excludeNames = [drawer.data.name, ...getDescendants(drawer.data.name)]
//     }
//     const filtered = availableGroups.filter((g) => !excludeNames.includes(g.name))
//     const matchingNames = new Set()
//     const ancestorNames = new Set()
//     filtered.forEach((g) => {
//       if (
//         // g.name.toLowerCase().includes(lowerSearch) 
//         g.name.toLowerCase().startsWith(lowerSearch)||
//         (g.hsn && g.hsn.toLowerCase().includes(lowerSearch))
//       ) {
//         matchingNames.add(g.name)
//         let current = filtered.find((f) => f.name === g.parent)
//         while (current) {
//           ancestorNames.add(current.name)
//           current = filtered.find((f) => f.name === current.parent)
//         }
//       }
//     })
//     const visibleNames = new Set([...matchingNames, ...ancestorNames])
//     const buildFilteredTree = (parentName = null, level = 0) => {
//       return filtered
//         .filter((g) => (parentName === null ? !g.parent : g.parent === parentName))
//         .filter((g) => visibleNames.has(g.name))
//         .sort((a, b) => a.name.localeCompare(b.name))
//         .flatMap((g) => {
//           const childCount = filtered.filter((c) => c.parent === g.name).length
//           const visibleChildCount = filtered.filter(
//             (c) => c.parent === g.name && visibleNames.has(c.name)
//           ).length
//           const row = {
//             name: g.name,
//             hsn: g.hsn,
//             gst: g.gst,
//             level,
//             childCount,
//             hasChildren: visibleChildCount > 0,
//             gstMatch: drawer.data.gst ? g.gst === drawer.data.gst : false,
//             path: getGroupPath(g.name),
//             isMatch: matchingNames.has(g.name)
//           }
//           if (visibleChildCount > 0) return [row, ...buildFilteredTree(g.name, level + 1)]
//           return [row]
//         })
//     }
//     return buildFilteredTree()
//   }, [
//     drawer.parentSearchTerm,
//     hierarchicalDropdownList,
//     groups,
//     drawer.mode,
//     drawer.data.name,
//     drawer.data.gst,
//     getDescendants,
//     getGroupPath
//   ])

//   const dropdownDisplayList = drawer.parentSearchTerm ? filteredDropdownList : hierarchicalDropdownList

//   const hierarchicalGroups = useMemo(() => {
//     if (isShowingDeleted) {
//       return groups
//         .map((g) => ({ ...g, level: 0, hasChildren: false }))
//         .sort((a, b) => a.name.localeCompare(b.name))
//     }
//     const buildTree = (parentName = null, level = 0) => {
//       return groups
//         .filter((g) => (parentName === null ? !g.parent : g.parent === parentName))
//         .sort((a, b) => a.name.localeCompare(b.name))
//         .flatMap((g) => {
//           const row = { ...g, level, hasChildren: hasChildren(g.name) }
//           return [row, ...buildTree(g.name, level + 1)]
//         })
//     }
//     return buildTree()
//   }, [groups, hasChildren, isShowingDeleted])

//   const filteredAndSortedData = useMemo(() => {
//     let result = [...hierarchicalGroups]
//     if (globalSearch) {
//       const lowerSearch = globalSearch.toLowerCase()
//       result = result.filter((g) =>
//         Object.values(g).some((val) => val && val.toString().toLowerCase().includes(lowerSearch))
//       )
//     }
//     if (filters.name) result = result.filter((g) => g.name.toLowerCase().includes(filters.name.toLowerCase()))
//     if (filters.parent) result = result.filter((g) => (g.parent || 'Primary').toLowerCase().includes(filters.parent.toLowerCase()))
//     if (filters.hsn) result = result.filter((g) => (g.hsn || '').toLowerCase().includes(filters.hsn.toLowerCase()))
//     if (filters.gst) result = result.filter((g) => parseFloat(g.gst) === parseFloat(filters.gst))
//     if (filters.status) result = result.filter((g) => g.status === filters.status)
//     return result
//   }, [hierarchicalGroups, globalSearch, filters])

//   // ─── Columns definition ───────────────────────────────────────────────────────
//   const columns = useMemo(() => [
//     {
//       id: 'name',
//       label: 'Group Name',
//       filter: true
//     },
//     {
//       id: 'parent',
//       label: 'Parent Group',
//       filter: true,
//       w: '160px'
//     },
//     {
//       id: 'hsn',
//       label: 'Def. HSN',
//       w: '100px',
//       filter: true
//     },
//     {
//       id: 'gst',
//       label: 'GST %',
//       w: '80px',
//       right: true,
//       filter: true,
//       isSelect: true,
//       opts: ['0.00', '5.00', '12.00', '18.00', '28.00']
//     },
//     {
//       id: 'status',
//       label: 'Status',
//       w: '90px',
//       center: true,
//       filter: !isShowingDeleted, // ← hide filter icon in deleted view
//       isSelect: true,
//       opts: ['active', 'disabled']
//     }
//   ], [isShowingDeleted])
//   // ─────────────────────────────────────────────────────────────────────────────

//   const handleSort = (key) => {
//     let direction = 'asc'
//     if (sortConfig.key === key && sortConfig.direction === 'asc') direction = 'desc'
//     setSortConfig({ key, direction })
//   }

//   const handleFilterChange = (key, value) => setFilters((prev) => ({ ...prev, [key]: value }))

//   const openDrawer = (mode, groupData = null) => {
//     const defaultData = { id: 0, name: '', parent: '', hsn: '', gst: '', status: 'active' }
//     const data = groupData || defaultData
//     setDrawer({
//       isOpen: true,
//       mode,
//       data,
//       parentSearchTerm: data.parent || '',
//       showParentDropdown: false
//     })
//   }

//   const closeDrawer = useCallback(() => {
//     setDrawer(DRAWER_DEFAULT)
//   }, [])

//   const handleFormChange = (field, value) => {
//     setDrawer((prev) => {
//       const newData = { ...prev.data, [field]: value }
//       if (field === 'parent' && value) {
//         const selectedParent = groups.find((p) => p.name === value)
//         if (selectedParent) {
//           newData.hsn = selectedParent.hsn || ''
//           newData.gst = selectedParent.gst || ''
//         }
//       }
//       if (field === 'hsn') newData.hsn = value.replace(/\s/g, '')
//       return { ...prev, data: newData }
//     })
//   }

//   const handleParentSearch = (value) => {
//     setDrawer((prev) => ({ ...prev, parentSearchTerm: value, showParentDropdown: true }))
//   }

//   const selectParent = (parentName) => {
//     setDrawer((prev) => ({
//       ...prev,
//       parentSearchTerm: parentName || '',
//       showParentDropdown: false,
//       data: { ...prev.data, parent: parentName }
//     }))
//     if (parentName) {
//       const selectedParent = groups.find((p) => p.name === parentName)
//       if (selectedParent) {
//         setDrawer((prev) => ({
//           ...prev,
//           parentSearchTerm: parentName,
//           showParentDropdown: false,
//           data: {
//             ...prev.data,
//             parent: parentName,
//             hsn: selectedParent.hsn || prev.data.hsn,
//             gst: selectedParent.gst || prev.data.gst
//           }
//         }))
//       }
//     }
//   }

//   const saveData = useCallback(async () => {
//     if (!drawer.data.name.trim()) { toast.warn('Group Name is required.'); return }
//     if (!drawer.data.gst) { toast.warn('Please select a GST Rate.'); return }
//     if (drawer.data.hsn && ![4, 6, 8].includes(drawer.data.hsn.trim().length)) {
//       toast.warn('HSN/SAC code must be 4, 6, or 8 digits only.')
//       return
//     }
//     if (wouldCreateCircularDependency(drawer.data.name, drawer.data.parent)) {
//       toast.error('Cannot set this parent: it would create a circular dependency.')
//       return
//     }
//     if (!currentCompany?.id) { toast.warn('No company selected.'); return }
//     if (checkDuplicateGroupName(drawer.data.name, drawer.data.parent)) {
//       const parentDisplay = drawer.data.parent || 'Primary'
//       toast.error(`Group "${drawer.data.name}" already exists under "${parentDisplay}".`)
//       return
//     }
//     setIsSaving(true)
//     try {
//       const payload = { ...drawer.data, companyId: currentCompany.id }
//       if (drawer.mode === 'add') {
//         await createItemGroup(payload)
//         closeDrawer()
//         toast.success('Group created successfully!')
//       } else if (drawer.mode === 'edit') {
//         await updateItemGroup(drawer.data.id, payload)
//         closeDrawer()
//         toast.success('Group updated successfully!')
//       }
//       await fetchGroups()
//     } catch (err) {
//       toast.error(err.message)
//     } finally {
//       setIsSaving(false)
//     }
//   }, [drawer, currentCompany, wouldCreateCircularDependency, checkDuplicateGroupName, closeDrawer, fetchGroups])

//   const deleteData = useCallback(async () => {
//     setIsSaving(true)
//     try {
//       await deleteItemGroup(drawer.data.id, 'Admin')
//       closeDrawer()
//       toast.success('Group deleted successfully.')
//       await fetchGroups()
//     } catch (err) {
//       toast.error(err.message)
//     } finally {
//       setIsSaving(false)
//     }
//   }, [drawer, closeDrawer, fetchGroups])

//   const clearPermanently = (id) => {
//     const group = groups.find((g) => g.id === id)
//     if (!group) return
//     setConfirmModal({ isOpen: true, id, groupName: group.name })
//   }

//   const handleConfirmPermanentDelete = async () => {
//     const { id } = confirmModal
//     setConfirmModal({ isOpen: false, id: null, groupName: '' })
//     try {
//       await permanentDeleteItemGroup(id)
//       toast.success('Group permanently deleted.')
//       await fetchGroups()
//     } catch (err) {
//       toast.error(err.message)
//     }
//   }

//   const handleCancelPermanentDelete = () => {
//     setConfirmModal({ isOpen: false, id: null, groupName: '' })
//   }

//   const toggleStatus = () =>
//     setDrawer((prev) => ({
//       ...prev,
//       data: { ...prev.data, status: prev.data.status === 'active' ? 'disabled' : 'active' }
//     }))

//   useEffect(() => {
//     const handleKeyDown = (e) => {
//       if (e.key === 'Escape' && drawer.isOpen) closeDrawer()
//       if (e.key === 'F2' && drawer.isOpen && (drawer.mode === 'add' || drawer.mode === 'edit')) {
//         e.preventDefault()
//         saveData()
//       }
//     }
//     window.addEventListener('keydown', handleKeyDown)
//     return () => window.removeEventListener('keydown', handleKeyDown)
//   }, [drawer, saveData, closeDrawer])

//   const btnClass = 'px-3.5 py-1 text-xs rounded-[3px] cursor-pointer font-medium inline-flex items-center gap-1.5 transition-all border shadow-sm'
//   const iconBtnClass = 'p-1 text-gray-500 rounded-[3px] cursor-pointer transition-colors hover:bg-gray-200 hover:text-[#005fb8] outline-none'

//   const getEmptyColSpan = () => (isShowingDeleted ? 8 : 8)

//   if (companyLoading) {
//     return (
//       <div className="flex-1 flex items-center justify-center bg-gray-50">
//         <div className="text-center">
//           <svg className="animate-spin w-12 h-12 mx-auto text-[#005fb8] mb-4" fill="none" viewBox="0 0 24 24">
//             <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
//             <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
//           </svg>
//           <p className="text-sm text-gray-500">Loading company...</p>
//         </div>
//       </div>
//     )
//   }

//   if (!currentCompany) {
//     return (
//       <div className="flex-1 flex items-center justify-center bg-gray-50">
//         <div className="text-center">
//           <svg className="w-16 h-16 mx-auto text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
//           </svg>
//           <h3 className="text-lg font-semibold text-gray-700 mb-2">No Company Selected</h3>
//           <p className="text-sm text-gray-500 mb-4">Please open a company from Company Master to manage item groups.</p>
//         </div>
//       </div>
//     )
//   }

//   return (
//     <div className="flex-1 flex flex-col bg-white relative z-10 overflow-hidden w-full h-full">
//       <ToastContainer
//         position="bottom-center"
//         autoClose={3000}
//         hideProgressBar={false}
//         newestOnTop
//         closeOnClick
//         pauseOnHover
//         draggable
//         theme="light"
//       />

//       <ConfirmModal
//         isOpen={confirmModal.isOpen}
//         title="Permanently Delete Group"
//         message={`Warning: This will permanently delete the group "${confirmModal.groupName}". This action cannot be undone. Are you sure?`}
//         confirmText="Delete Permanently"
//         cancelText="Cancel"
//         variant="danger"
//         onConfirm={handleConfirmPermanentDelete}
//         onCancel={handleCancelPermanentDelete}
//       />


//         {/* Header Bar */}
// <div className="px-4 py-3 bg-white flex items-center justify-between shrink-0 border-b border-gray-200">
//   <div className="flex items-center gap-3">
//     <h3 className="text-[15px] font-semibold text-gray-800 tracking-tight whitespace-nowrap mr-2">
//       {isShowingDeleted ? 'Deleted Groups' : 'Item Groups'}
//     </h3>
//     {!isShowingDeleted && (
//       <button
//         className={`${btnClass} bg-[#005fb8] text-white border-transparent transition-all ${
//           drawer.isOpen
//             ? 'opacity-40 cursor-not-allowed pointer-events-none'
//             : 'hover:bg-[#004a91]'
//         }`}
//         onClick={() => openDrawer('add')}
//         disabled={drawer.isOpen}
//       >
//         <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
//         </svg>
//         Add Group
//       </button>
//     )}
//     <button
//       className={`${btnClass} transition-all ${
//         drawer.isOpen
//           ? 'opacity-40 cursor-not-allowed pointer-events-none bg-[#fbfbfb] border-gray-300 text-gray-400'
//           : isShowingDeleted
//             ? 'bg-blue-50 text-[#005fb8] border-blue-200 hover:bg-blue-100'
//             : 'bg-[#fbfbfb] text-red-600 border-gray-300 hover:bg-red-50'
//       }`}
//       onClick={() => {
//         setIsShowingDeleted(!isShowingDeleted)
//         setSortConfig({ key: null, direction: 'asc' })
//         setFilters({ name: '', parent: '', hsn: '', gst: '', status: '' })
//         setActiveFilterBox(null)
//       }}
//       disabled={drawer.isOpen}
//     >
//       {isShowingDeleted ? (
//         <>
//           <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
//           </svg>
//           Active Groups
//         </>
//       ) : (
//         <>
//           <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
//           </svg>
//           Deleted Groups
//         </>
//       )}
//     </button>
//   </div>

//         <div className="flex items-center gap-3 relative">
//           <svg className="w-3 h-3 absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//             <circle cx="11" cy="11" r="8" />
//             <line x1="21" y1="21" x2="16.65" y2="16.65" />
//           </svg>
//           <input
//             type="text"
//             className="w-[220px] border border-gray-300 rounded-[3px] py-1.5 pr-2 pl-7 text-xs outline-none focus:border-[#005fb8]"
//             placeholder="Search groups..."
//             value={globalSearch}
//             onChange={(e) => setGlobalSearch(e.target.value)}
//           />
//         </div>
//       </div>

//       {/* Table Area */}
//       <div
//         className="overflow-y-auto flex-1 transition-all duration-300 ease-in-out"
//         style={{ marginRight: drawer.isOpen ? '360px' : '0px' }}
//       >
//         {isLoading ? (
//           <div className="flex items-center justify-center h-32">
//             <div className="text-sm text-gray-500 flex items-center gap-2">
//               <svg className="animate-spin w-4 h-4 text-[#005fb8]" fill="none" viewBox="0 0 24 24">
//                 <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
//                 <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
//               </svg>
//               Loading groups...
//             </div>
//           </div>
//         ) : error ? (
//           <div className="flex items-center justify-center h-32">
//             <div className="text-sm text-red-500">
//               {error}
//               <button className="ml-2 text-[#005fb8] underline text-xs" onClick={fetchGroups}>Retry</button>
//             </div>
//           </div>
//         ) : (
//           <table className="w-full border-collapse whitespace-nowrap">
//             <thead>
//               <tr>
//                 {/* ── Dynamic columns (filter: !isShowingDeleted for status) ── */}
//                 {columns.map((col) => (
//                   <th
//                     key={col.id}
//                     style={{ width: col.w }}
//                     className="sticky top-0 bg-[#f0f0f0] text-gray-800 text-xs font-semibold text-left border-b border-r border-gray-300 z-10 align-top"
//                   >
//                     <div
//                       className={`p-2 flex items-center justify-between ${col.center ? 'justify-center' : ''} ${col.right ? 'justify-end' : ''}`}
//                     >
//                       <span
//                         className="cursor-pointer flex-1 select-none"
//                         onClick={() => handleSort(col.id)}
//                       >
//                         {col.label}
//                       </span>
//                       {/* filter + sort icons — only rendered when col.filter is true */}
//                       {col.filter && (
//                         <div className="flex items-center gap-1 text-gray-500 ml-1">
//                           <svg
//                             className="w-3 h-3 cursor-pointer hover:text-[#005fb8]"
//                             onClick={() => setActiveFilterBox(activeFilterBox === col.id ? null : col.id)}
//                             fill="none"
//                             stroke="currentColor"
//                             viewBox="0 0 24 24"
//                           >
//                             <path
//                               strokeLinecap="round"
//                               strokeLinejoin="round"
//                               strokeWidth="2"
//                               d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
//                             />
//                           </svg>
//                           <svg
//                             className={`w-3 h-3 cursor-pointer hover:text-[#005fb8] ${sortConfig.key === col.id ? 'text-[#005fb8]' : ''} ${sortConfig.key === col.id && sortConfig.direction === 'desc' ? 'rotate-180' : ''}`}
//                             onClick={() => handleSort(col.id)}
//                             fill="none"
//                             stroke="currentColor"
//                             viewBox="0 0 24 24"
//                           >
//                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 15l7-7 7 7" />
//                           </svg>
//                         </div>
//                       )}
//                     </div>
//                     {/* filter input box — also guarded by col.filter */}
//                     {activeFilterBox === col.id && col.filter && (
//                       <div className="px-2 pb-2 block">
//                         {col.isSelect ? (
//                           <select
//                             className={`w-full border border-gray-300 rounded-[2px] px-1.5 py-[3px] text-[11px] outline-none h-[22px] focus:border-[#005fb8] ${col.right ? 'text-right' : ''}`}
//                             value={filters[col.id]}
//                             onChange={(e) => handleFilterChange(col.id, e.target.value)}
//                           >
//                             <option value="">All</option>
//                             {col.opts.map((o) => (
//                               <option key={o} value={o}>
//                                 {col.id === 'gst' ? `${parseFloat(o)}%` : o}
//                               </option>
//                             ))}
//                           </select>
//                         ) : (
//                           <input
//                             type="text"
//                             className="w-full border border-gray-300 rounded-[2px] px-1.5 py-[3px] text-[11px] outline-none h-[22px] focus:border-[#005fb8]"
//                             placeholder="Filter..."
//                             value={filters[col.id]}
//                             onChange={(e) => handleFilterChange(col.id, e.target.value)}
//                           />
//                         )}
//                       </div>
//                     )}
//                   </th>
//                 ))}

//                 {/* Static action columns */}
//                 <th className="sticky top-0 bg-[#f0f0f0] border-b border-r border-gray-300 z-10 w-[60px]">
//                   <div className="p-2 text-center text-xs font-semibold">View</div>
//                 </th>
//                 {isShowingDeleted && (
//                   <th className="sticky top-0 bg-[#f0f0f0] border-b border-r border-gray-300 z-10 w-[140px]">
//                     <div className="p-2 text-xs font-semibold">Deleted By</div>
//                   </th>
//                 )}
//                 {!isShowingDeleted && (
//                   <th className="sticky top-0 bg-[#f0f0f0] border-b border-r border-gray-300 z-10 w-[60px]">
//                     <div className="p-2 text-center text-xs font-semibold">Edit</div>
//                   </th>
//                 )}
//                 <th className="sticky top-0 bg-[#f0f0f0] border-b border-r border-gray-300 z-10 w-[60px]">
//                   <div className="p-2 text-center text-xs font-semibold">Delete</div>
//                 </th>
//               </tr>
//             </thead>
//             <tbody>
//               {filteredAndSortedData.map((row, idx) => (
//                 <tr key={`${row.id}-${idx}`} className="hover:bg-blue-50/50 group">
//                   <td className={`px-3 py-1.5 text-[13px] border-b border-r border-gray-200 ${row.status !== 'active' ? 'text-gray-500' : 'text-[#005fb8] font-medium'}`}>
//                     <span className="inline-flex items-center gap-1">
//                       <span className="select-text">
//                         {row.name}
//                         {row.status === 'disabled' && (
//                           <span className="text-red-500 ml-1">(Disabled)</span>
//                         )}
//                       </span>
//                     </span>
//                   </td>
//                   <td className={`px-3 py-1.5 text-[13px] border-b border-r border-gray-200 ${row.status !== 'active' ? 'text-gray-400' : 'text-gray-600'} text-xs`}>
//                     {row.parent
//                       ? <span>{row.parent}</span>
//                       : <span className="text-gray-400 italic">Primary</span>
//                     }
//                   </td>
//                   <td className={`px-3 py-1.5 text-[13px] border-b border-r border-gray-200 ${row.status !== 'active' ? 'text-gray-500' : 'text-gray-700'}`}>
//                     {row.hsn}
//                   </td>
//                   <td className={`px-3 py-1.5 text-[13px] text-right border-b border-r border-gray-200 ${row.status !== 'active' ? 'text-gray-500' : 'text-gray-700'}`}>
//                     {parseFloat(row.gst)}%
//                   </td>
//                   <td className="px-3 py-1.5 border-b border-r border-gray-200 text-center">
//                     <span className={`px-1.5 py-0.5 text-[10px] rounded-full font-semibold uppercase border ${row.status === 'active' ? 'bg-green-100 text-green-800 border-green-200' : 'bg-red-100 text-red-800 border-red-200'}`}>
//                       {row.status}
//                     </span>
//                   </td>
//                   <td className="px-3 py-1.5 border-b border-r border-gray-200 text-center">
//                     <button className={`${iconBtnClass} mx-auto block`} onClick={() => openDrawer('view', row)}>
//                       <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
//                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
//                       </svg>
//                     </button>
//                   </td>
//                   {isShowingDeleted && (
//                     <td className="px-3 py-1.5 text-[13px] border-b border-r border-gray-200 text-gray-500">
//                       {row.deletedBy}
//                     </td>
//                   )}
//                   {!isShowingDeleted && (
//                     <td className="px-3 py-1.5 border-b border-r border-gray-200 text-center">
//                       <button className={`${iconBtnClass} mx-auto block`} onClick={() => openDrawer('edit', row)}>
//                         <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
//                         </svg>
//                       </button>
//                     </td>
//                   )}
//                   <td className="px-3 py-1.5 border-b border-r border-gray-200 text-center">
//                     {isShowingDeleted ? (
//                       <button
//                         className={`${iconBtnClass} text-red-500 hover:bg-red-100 hover:text-red-700 mx-auto block`}
//                         title="Clear Permanently"
//                         onClick={() => clearPermanently(row.id)}
//                       >
//                         <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
//                         </svg>
//                       </button>
//                     ) : (
//                       <button
//                         className={`${iconBtnClass} text-red-500 hover:bg-red-50 hover:text-red-700 mx-auto block`}
//                         onClick={() => openDrawer('delete', row)}
//                       >
//                         <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
//                         </svg>
//                       </button>
//                     )}
//                   </td>
//                 </tr>
//               ))}
//               {filteredAndSortedData.length === 0 && !isLoading && (
//                 <tr>
//                   <td colSpan={getEmptyColSpan()} className="p-8 text-center text-sm text-gray-400">
//                     No groups found.
//                   </td>
//                 </tr>
//               )}
//             </tbody>
//           </table>
//         )}
//       </div>

//       {/* Footer */}
//       <div className="px-4 py-2 border-t border-gray-300 bg-[#fbfbfb] text-[11px] text-gray-500 flex justify-between items-center shrink-0">
//         <span>Showing {filteredAndSortedData.length} records</span>
//       </div>

//       {/* Drawer Shell */}
//       {drawer.isOpen && (
//         <div className="absolute top-0 right-0 w-[360px] h-full bg-[#fafafa] border-l border-gray-300 shadow-[-2px_0_8px_rgba(0,0,0,0.05)] z-20 flex flex-col">
//           {drawer.mode === 'add' && (
//             <ItemsGroupMasterAdd
//               data={drawer.data}
//               onChange={handleFormChange}
//               onSave={saveData}
//               onClose={closeDrawer}
//               isSaving={isSaving}
//               parentSearchTerm={drawer.parentSearchTerm}
//               showParentDropdown={drawer.showParentDropdown}
//               onParentSearch={handleParentSearch}
//               onShowDropdown={() => setDrawer((prev) => ({ ...prev, showParentDropdown: true }))}
//               onSelectParent={selectParent}
//               dropdownDisplayList={dropdownDisplayList}
//               dropdownRef={dropdownRef}
//               parentInputRef={parentInputRef}
//               getGroupPath={getGroupPath}
//             />
//           )}
//           {drawer.mode === 'edit' && (
//             <ItemsGroupMasterUpdate
//               data={drawer.data}
//               onChange={handleFormChange}
//               onSave={saveData}
//               onClose={closeDrawer}
//               isSaving={isSaving}
//               onToggleStatus={toggleStatus}
//               parentSearchTerm={drawer.parentSearchTerm}
//               showParentDropdown={drawer.showParentDropdown}
//               onParentSearch={handleParentSearch}
//               onShowDropdown={() => setDrawer((prev) => ({ ...prev, showParentDropdown: true }))}
//               onSelectParent={selectParent}
//               dropdownDisplayList={dropdownDisplayList}
//               dropdownRef={dropdownRef}
//               parentInputRef={parentInputRef}
//               getGroupPath={getGroupPath}
//             />
//           )}
//           {drawer.mode === 'view' && (
//             <ItemsGroupMasterView
//               data={drawer.data}
//               onClose={closeDrawer}
//               getGroupPath={getGroupPath}
//             />
//           )}
//           {drawer.mode === 'delete' && (
//             <ItemsGroupMasterDelete
//               data={drawer.data}
//               onDelete={deleteData}
//               onClose={closeDrawer}
//               isSaving={isSaving}
//             />
//           )}
//         </div>
//       )}
//     </div>
//   )
// }

// export default ItemsGroupMaster


import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { useCompanyStore } from '../../store/companyStore'
import {
  getItemGroups,
  createItemGroup,
  updateItemGroup,
  deleteItemGroup,
  permanentDeleteItemGroup
} from '../../services/itemGroupApi'
import { toast, ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import ItemsGroupMasterAdd from './ItemsGroupMasterAdd'
import ItemsGroupMasterUpdate from './ItemsGroupMasterUpdate'
import ItemsGroupMasterView from './ItemsGroupMasterView'
import ItemsGroupMasterDelete from './ItemsGroupMasterDelete'
import ConfirmModal from '../../components/common/ConfirmModal'
import StockJsonUploadModal from '../../components/common/StockJsonUploadModal'

const DRAWER_DEFAULT = {
  isOpen: false,
  mode: 'add',
  data: { id: 0, name: '', parentId: null, hsn: '', gst: '', displaySettings: null, status: 'active' },
  parentSearchTerm: '',
  showParentDropdown: false
}

const ItemsGroupMaster = () => {
  const { currentCompany, isLoading: companyLoading, fetchCurrentCompany } = useCompanyStore()

  const [groups, setGroups] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)
  const [isShowingDeleted, setIsShowingDeleted] = useState(false)
  const [globalSearch, setGlobalSearch] = useState('')
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' })
  const [filters, setFilters] = useState({ name: '', parent: '', hsn: '', gst: '', status: '' })
  const [activeFilterBox, setActiveFilterBox] = useState(null)

  const [drawer, setDrawer] = useState(DRAWER_DEFAULT)
  const [isSaving, setIsSaving] = useState(false)

  const [confirmModal, setConfirmModal] = useState({ isOpen: false, id: null, groupName: '' })
  const [isPdfUploadOpen, setIsPdfUploadOpen] = useState(false)

  const dropdownRef = useRef(null)
  const parentInputRef = useRef(null)

  useEffect(() => { setDrawer(DRAWER_DEFAULT) }, [])

  useEffect(() => {
    if (!currentCompany) fetchCurrentCompany()
  }, [currentCompany, fetchCurrentCompany])

  const fetchGroups = useCallback(async (overrideShowDeleted) => {
    if (!currentCompany?.id) return
    setIsLoading(true)
    setError(null)
    const showDeleted = overrideShowDeleted !== undefined ? overrideShowDeleted : isShowingDeleted
    try {
      const data = await getItemGroups(currentCompany.id, {
        showDeleted,
        sortKey: sortConfig.key,
        sortDir: sortConfig.direction
      })
      setGroups(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }, [currentCompany, isShowingDeleted, sortConfig])

  useEffect(() => {
    if (currentCompany?.id) fetchGroups()
  }, [currentCompany, isShowingDeleted, sortConfig, fetchGroups])

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target) &&
        parentInputRef.current &&
        !parentInputRef.current.contains(e.target)
      ) {
        setDrawer((prev) => ({ ...prev, showParentDropdown: false }))
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // ── All hierarchy helpers now use id / parentId ───────────────────────────

  const getGroupPath = useCallback(
    (groupId, groupsList = groups) => {
      if (!groupId) return 'Primary'
      const path = []
      let current = groupsList.find((g) => g.id === groupId)
      while (current) {
        path.unshift(current.name)
        current = current.parentId ? groupsList.find((g) => g.id === current.parentId) : null
      }
      return path.length ? path.join(' > ') : 'Primary'
    },
    [groups]
  )

  const getDescendants = useCallback(
    (groupId) => {
      const descendants = []
      const queue = [groupId]
      while (queue.length > 0) {
        const current = queue.shift()
        const children = groups.filter((g) => g.parentId === current && g.status === 'active')
        children.forEach((child) => {
          descendants.push(child.id)
          queue.push(child.id)
        })
      }
      return descendants
    },
    [groups]
  )

  const hasChildren = useCallback(
    (groupId) => groups.some((g) => g.parentId === groupId),
    [groups]
  )

  const wouldCreateCircularDependency = useCallback(
    (groupId, newParentId) => {
      if (!newParentId) return false
      if (groupId === newParentId) return true
      let current = newParentId
      const visited = new Set()
      while (current) {
        if (current === groupId) return true
        if (visited.has(current)) return true
        visited.add(current)
        const parentGroup = groups.find((g) => g.id === current)
        current = parentGroup?.parentId ?? null
      }
      return false
    },
    [groups]
  )

  const checkDuplicateGroupName = useCallback(
    (name, parentId) => {
      const trimmedName = name.trim().toLowerCase()
      const pid = parentId ?? null
      return groups.some((g) => {
        if (drawer.mode === 'edit' && g.id === drawer.data.id) return false
        return (
          g.name.trim().toLowerCase() === trimmedName &&
          (g.parentId ?? null) === pid
        )
      })
    },
    [groups, drawer.mode, drawer.data.id]
  )

  // ── Dropdown list (hierarchical) ─────────────────────────────────────────

  const hierarchicalDropdownList = useMemo(() => {
    const availableGroups = groups.filter((g) => g.status === 'active')
    let excludeIds = []
    if (drawer.mode === 'edit' && drawer.data.id) {
      excludeIds = [drawer.data.id, ...getDescendants(drawer.data.id)]
    }
    const filtered = availableGroups.filter((g) => !excludeIds.includes(g.id))

    const buildTree = (parentId = null, level = 0) => {
      return filtered
        .filter((g) => (g.parentId ?? null) === parentId)
        .sort((a, b) => {
          if (drawer.data.gst) {
            const aMatch = a.gst === drawer.data.gst
            const bMatch = b.gst === drawer.data.gst
            if (aMatch && !bMatch) return -1
            if (!aMatch && bMatch) return 1
          }
          return a.name.localeCompare(b.name)
        })
        .flatMap((g) => {
          const childCount = filtered.filter((c) => (c.parentId ?? null) === g.id).length
          const row = {
            id:          g.id,
            name:        g.name,
            hsn:         g.hsn,
            gst:         g.gst,
            level,
            childCount,
            hasChildren: childCount > 0,
            gstMatch:    drawer.data.gst ? g.gst === drawer.data.gst : false,
            path:        getGroupPath(g.id)
          }
          if (childCount > 0) return [row, ...buildTree(g.id, level + 1)]
          return [row]
        })
    }
    return buildTree()
  }, [groups, drawer.mode, drawer.data.id, drawer.data.gst, getDescendants, getGroupPath])

  const filteredDropdownList = useMemo(() => {
    if (!drawer.parentSearchTerm) return hierarchicalDropdownList
    const lowerSearch = drawer.parentSearchTerm.toLowerCase()
    const availableGroups = groups.filter((g) => g.status === 'active')
    let excludeIds = []
    if (drawer.mode === 'edit' && drawer.data.id) {
      excludeIds = [drawer.data.id, ...getDescendants(drawer.data.id)]
    }
    const filtered = availableGroups.filter((g) => !excludeIds.includes(g.id))

    const matchingIds = new Set()
    const ancestorIds = new Set()
    filtered.forEach((g) => {
      if (
        g.name.toLowerCase().startsWith(lowerSearch) ||
        (g.hsn && g.hsn.toLowerCase().includes(lowerSearch))
      ) {
        matchingIds.add(g.id)
        let current = filtered.find((f) => f.id === g.parentId)
        while (current) {
          ancestorIds.add(current.id)
          current = filtered.find((f) => f.id === current.parentId)
        }
      }
    })
    const visibleIds = new Set([...matchingIds, ...ancestorIds])

    const buildFilteredTree = (parentId = null, level = 0) => {
      return filtered
        .filter((g) => (g.parentId ?? null) === parentId)
        .filter((g) => visibleIds.has(g.id))
        .sort((a, b) => a.name.localeCompare(b.name))
        .flatMap((g) => {
          const childCount      = filtered.filter((c) => (c.parentId ?? null) === g.id).length
          const visChildCount   = filtered.filter((c) => (c.parentId ?? null) === g.id && visibleIds.has(c.id)).length
          const row = {
            id:          g.id,
            name:        g.name,
            hsn:         g.hsn,
            gst:         g.gst,
            level,
            childCount,
            hasChildren: visChildCount > 0,
            gstMatch:    drawer.data.gst ? g.gst === drawer.data.gst : false,
            path:        getGroupPath(g.id),
            isMatch:     matchingIds.has(g.id)
          }
          if (visChildCount > 0) return [row, ...buildFilteredTree(g.id, level + 1)]
          return [row]
        })
    }
    return buildFilteredTree()
  }, [
    drawer.parentSearchTerm,
    hierarchicalDropdownList,
    groups,
    drawer.mode,
    drawer.data.id,
    drawer.data.gst,
    getDescendants,
    getGroupPath
  ])

  const dropdownDisplayList = drawer.parentSearchTerm ? filteredDropdownList : hierarchicalDropdownList

  // ── Main table tree ───────────────────────────────────────────────────────

  const hierarchicalGroups = useMemo(() => {
    if (isShowingDeleted) {
      return groups
        .map((g) => ({ ...g, level: 0, hasChildren: false }))
        .sort((a, b) => a.name.localeCompare(b.name))
    }
    const buildTree = (parentId = null, level = 0) => {
      return groups
        .filter((g) => (g.parentId ?? null) === parentId)
        .sort((a, b) => a.name.localeCompare(b.name))
        .flatMap((g) => {
          const row = { ...g, level, hasChildren: hasChildren(g.id) }
          return [row, ...buildTree(g.id, level + 1)]
        })
    }
    return buildTree()
  }, [groups, hasChildren, isShowingDeleted])

  const filteredAndSortedData = useMemo(() => {
    let result = [...hierarchicalGroups]
    if (globalSearch) {
      const lowerSearch = globalSearch.toLowerCase()
      result = result.filter((g) =>
        Object.values(g).some((val) => val && val.toString().toLowerCase().includes(lowerSearch))
      )
    }
    if (filters.name)   result = result.filter((g) => g.name.toLowerCase().includes(filters.name.toLowerCase()))
    if (filters.parent) result = result.filter((g) => (g.parentName || 'Primary').toLowerCase().includes(filters.parent.toLowerCase()))
    if (filters.hsn)    result = result.filter((g) => (g.hsn || '').toLowerCase().includes(filters.hsn.toLowerCase()))
    if (filters.gst)    result = result.filter((g) => parseFloat(g.gst) === parseFloat(filters.gst))
    if (filters.status) result = result.filter((g) => g.status === filters.status)
    return result
  }, [hierarchicalGroups, globalSearch, filters])

  // ── Columns ───────────────────────────────────────────────────────────────

  const columns = useMemo(() => [
    { id: 'name',   label: 'Group Name',   filter: true },
    { id: 'parent', label: 'Parent Group', filter: true, w: '160px' },
    { id: 'hsn',    label: 'Def. HSN',     w: '100px', filter: true },
    { id: 'gst',    label: 'GST %',        w: '80px',  right: true, filter: true, isSelect: true, opts: ['0.00', '5.00', '12.00', '18.00', '28.00'] },
    { id: 'status', label: 'Status',       w: '90px',  center: true, filter: !isShowingDeleted, isSelect: true, opts: ['active', 'disabled'] }
  ], [isShowingDeleted])

  const handleSort = (key) => {
    let direction = 'asc'
    if (sortConfig.key === key && sortConfig.direction === 'asc') direction = 'desc'
    setSortConfig({ key, direction })
  }

  const handleFilterChange = (key, value) => setFilters((prev) => ({ ...prev, [key]: value }))

  const openDrawer = (mode, groupData = null) => {
    const defaultData = { id: 0, name: '', parentId: null, hsn: '', gst: '', status: 'active' }
    const data = groupData
      ? { ...groupData, parentId: groupData.parentId ?? null }
      : defaultData
    const parentGroup = data.parentId ? groups.find((g) => g.id === data.parentId) : null
    setDrawer({
      isOpen: true,
      mode,
      data,
      parentSearchTerm:    parentGroup?.name ?? '',
      showParentDropdown:  false
    })
  }

  const closeDrawer = useCallback(() => { setDrawer(DRAWER_DEFAULT) }, [])

  const handleFormChange = (field, value) => {
    setDrawer((prev) => {
      const newData = { ...prev.data, [field]: value }
      if (field === 'parentId' && value) {
        const selectedParent = groups.find((p) => p.id === value)
        if (selectedParent) {
          newData.hsn = selectedParent.hsn || ''
          newData.gst = selectedParent.gst || ''
        }
      }
      if (field === 'hsn') newData.hsn = value.replace(/\s/g, '')
      return { ...prev, data: newData }
    })
  }

  const handleParentSearch = (value) => {
    setDrawer((prev) => ({
      ...prev,
      parentSearchTerm: value,
      showParentDropdown: true,
      data: { ...prev.data, parentId: value ? prev.data.parentId : null }
    }))
  }

  const handleQuickCreateParent = useCallback(async (rawName) => {
    const clean = String(rawName || '').trim()
    if (!clean || !currentCompany?.id) return
    try {
      const created = await createItemGroup({
        companyId: currentCompany.id,
        name: clean,
        parentId: null,
        gst: drawer.data.gst || '18.00',
        hsn: drawer.data.hsn || null
      })
      setGroups((prev) => [...prev, created])
      setDrawer((prev) => ({
        ...prev,
        parentSearchTerm: created.name,
        showParentDropdown: false,
        data: { ...prev.data, parentId: created.id }
      }))
      toast.success(`Parent group "${created.name}" created and selected!`)
    } catch (err) {
      toast.error(err.message || 'Failed to create parent group.')
    }
  }, [currentCompany, drawer.data.gst, drawer.data.hsn])

  // selectParent now receives the group id (integer)
  const selectParent = (parentId) => {
    const parentGroup = parentId ? groups.find((p) => p.id === parentId) : null
    setDrawer((prev) => ({
      ...prev,
      parentSearchTerm:   parentGroup?.name ?? '',
      showParentDropdown: false,
      data: {
        ...prev.data,
        parentId: parentId || null,
        hsn: parentGroup?.hsn || prev.data.hsn,
        gst: parentGroup?.gst || prev.data.gst
      }
    }))
  }

  const saveData = useCallback(async () => {
    if (!drawer.data.name.trim()) { toast.warn('Group Name is required.'); return }
    if (!drawer.data.gst)         { toast.warn('Please select a GST Rate.'); return }
    if (drawer.data.hsn && ![4, 6, 8].includes(drawer.data.hsn.trim().length)) {
      toast.warn('HSN/SAC code must be 4, 6, or 8 digits only.')
      return
    }
    if (wouldCreateCircularDependency(drawer.data.id, drawer.data.parentId)) {
      toast.error('Cannot set this parent: it would create a circular dependency.')
      return
    }
    if (!currentCompany?.id) { toast.warn('No company selected.'); return }
    if (checkDuplicateGroupName(drawer.data.name, drawer.data.parentId)) {
      const parentGroup   = drawer.data.parentId ? groups.find((g) => g.id === drawer.data.parentId) : null
      const parentDisplay = parentGroup?.name ?? 'Primary'
      toast.error(`Group "${drawer.data.name}" already exists under "${parentDisplay}".`)
      return
    }
    setIsSaving(true)
    try {
      const matchedParent = !drawer.data.parentId && drawer.parentSearchTerm?.trim()
        ? groups.find((g) => g.name.trim().toLowerCase() === drawer.parentSearchTerm.trim().toLowerCase())
        : null
      const payload = {
        ...drawer.data,
        companyId: currentCompany.id,
        parentId: drawer.data.parentId || matchedParent?.id || null,
        parentName: !drawer.data.parentId && !matchedParent && drawer.parentSearchTerm?.trim()
          ? drawer.parentSearchTerm.trim()
          : undefined
      }
      if (drawer.mode === 'add') {
        await createItemGroup(payload)
        closeDrawer()
        toast.success('Group created successfully!')
      } else if (drawer.mode === 'edit') {
        await updateItemGroup(drawer.data.id, payload)
        closeDrawer()
        toast.success('Group updated successfully!')
      }
      await fetchGroups()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setIsSaving(false)
    }
  }, [drawer, currentCompany, groups, wouldCreateCircularDependency, checkDuplicateGroupName, closeDrawer, fetchGroups])

  const deleteData = useCallback(async () => {
    setIsSaving(true)
    try {
      await deleteItemGroup(drawer.data.id, 'Admin')
      closeDrawer()
      toast.success('Group deleted successfully.')
      await fetchGroups()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setIsSaving(false)
    }
  }, [drawer, closeDrawer, fetchGroups])

  const clearPermanently = (id) => {
    const group = groups.find((g) => g.id === id)
    if (!group) return
    setConfirmModal({ isOpen: true, id, groupName: group.name })
  }

  const handleConfirmPermanentDelete = async () => {
    const { id } = confirmModal
    setConfirmModal({ isOpen: false, id: null, groupName: '' })
    try {
      await permanentDeleteItemGroup(id)
      toast.success('Group permanently deleted.')
      await fetchGroups()
    } catch (err) {
      toast.error(err.message)
    }
  }

  const handleCancelPermanentDelete = () => {
    setConfirmModal({ isOpen: false, id: null, groupName: '' })
  }

  const toggleStatus = () =>
    setDrawer((prev) => ({
      ...prev,
      data: { ...prev.data, status: prev.data.status === 'active' ? 'disabled' : 'active' }
    }))

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && drawer.isOpen) closeDrawer()
      if (e.key === 'F2' && drawer.isOpen && (drawer.mode === 'add' || drawer.mode === 'edit')) {
        e.preventDefault()
        saveData()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [drawer, saveData, closeDrawer])

  const btnClass     = 'px-3.5 py-1 text-xs rounded-[3px] cursor-pointer font-medium inline-flex items-center gap-1.5 transition-all border shadow-sm'
  const iconBtnClass = 'p-1 text-gray-500 rounded-[3px] cursor-pointer transition-colors hover:bg-gray-200 hover:text-[#005fb8] outline-none'

  const getEmptyColSpan = () => 8

  if (companyLoading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <svg className="animate-spin w-12 h-12 mx-auto text-[#005fb8] mb-4" fill="none"           viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
          </svg>
          <p className="text-sm text-gray-500">Loading company...</p>
        </div>
      </div>
    )
  }

  if (!currentCompany) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <svg className="w-16 h-16 mx-auto text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
          </svg>
          <h3 className="text-lg font-semibold text-gray-700 mb-2">No Company Selected</h3>
          <p className="text-sm text-gray-500 mb-4">Please open a company from Company Master to manage item groups.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col bg-white relative z-10 overflow-hidden w-full h-full">
      <ToastContainer
        position="bottom-center"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnHover
        draggable
        theme="light"
      />

      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title="Permanently Delete Group"
        message={`Warning: This will permanently delete the group "${confirmModal.groupName}". This action cannot be undone. Are you sure?`}
        confirmText="Delete Permanently"
        cancelText="Cancel"
        variant="danger"
        onConfirm={handleConfirmPermanentDelete}
        onCancel={handleCancelPermanentDelete}
      />

      {/* Header Bar */}
      <div className="px-4 py-3 bg-white flex items-center justify-between shrink-0 border-b border-gray-200">
        <div className="flex items-center gap-3">
          <h3 className="text-[15px] font-semibold text-gray-800 tracking-tight whitespace-nowrap mr-2">
            {isShowingDeleted ? 'Deleted Groups' : 'Item Groups'}
          </h3>
          {!isShowingDeleted && (
            <>
              <button
                className={`${btnClass} bg-[#005fb8] text-white border-transparent transition-all ${
                  drawer.isOpen
                    ? 'opacity-40 cursor-not-allowed pointer-events-none'
                    : 'hover:bg-[#004a91]'
                }`}
                onClick={() => openDrawer('add')}
                disabled={drawer.isOpen}
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                </svg>
                Add Group
              </button>

              <button
                className={`${btnClass} bg-emerald-600 text-white border-transparent transition-all ${
                  drawer.isOpen
                    ? 'opacity-40 cursor-not-allowed pointer-events-none'
                    : 'hover:bg-emerald-700'
                }`}
                onClick={() => setIsPdfUploadOpen(true)}
                disabled={drawer.isOpen}
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
                Upload Stock JSON
              </button>
            </>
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
              setSortConfig({ key: null, direction: 'asc' })
              setFilters({ name: '', parent: '', hsn: '', gst: '', status: '' })
              setActiveFilterBox(null)
            }}
            disabled={drawer.isOpen}
          >
            {isShowingDeleted ? (
              <>
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                Active Groups
              </>
            ) : (
              <>
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                Deleted Groups
              </>
            )}
          </button>
        </div>

        <div className="flex items-center gap-3 relative">
          <svg className="w-3 h-3 absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            className="w-[220px] border border-gray-300 rounded-[3px] py-1.5 pr-2 pl-7 text-xs outline-none focus:border-[#005fb8]"
            placeholder="Search groups..."
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Table Area */}
      <div
        className="overflow-y-auto flex-1 transition-all duration-300 ease-in-out"
        style={{ marginRight: drawer.isOpen ? '360px' : '0px' }}
      >
        {isLoading ? (
          <div className="flex items-center justify-center h-32">
            <div className="text-sm text-gray-500 flex items-center gap-2">
              <svg className="animate-spin w-4 h-4 text-[#005fb8]" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
              Loading groups...
            </div>
          </div>
        ) : error ? (
          <div className="flex items-center justify-center h-32">
            <div className="text-sm text-red-500">
              {error}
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
                    <div
                      className={`p-2 flex items-center justify-between ${col.center ? 'justify-center' : ''} ${col.right ? 'justify-end' : ''}`}
                    >
                      <span
                        className="cursor-pointer flex-1 select-none"
                        onClick={() => handleSort(col.id)}
                      >
                        {col.label}
                      </span>
                      {col.filter && (
                        <div className="flex items-center gap-1 text-gray-500 ml-1">
                          <svg
                            className="w-3 h-3 cursor-pointer hover:text-[#005fb8]"
                            onClick={() => setActiveFilterBox(activeFilterBox === col.id ? null : col.id)}
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                          </svg>
                          <svg
                            className={`w-3 h-3 cursor-pointer hover:text-[#005fb8] ${sortConfig.key === col.id ? 'text-[#005fb8]' : ''} ${sortConfig.key === col.id && sortConfig.direction === 'desc' ? 'rotate-180' : ''}`}
                            onClick={() => handleSort(col.id)}
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 15l7-7 7 7" />
                          </svg>
                        </div>
                      )}
                    </div>
                    {activeFilterBox === col.id && col.filter && (
                      <div className="px-2 pb-2 block">
                        {col.isSelect ? (
                          <select
                            className={`w-full border border-gray-300 rounded-[2px] px-1.5 py-[3px] text-[11px] outline-none h-[22px] focus:border-[#005fb8] ${col.right ? 'text-right' : ''}`}
                            value={filters[col.id]}
                            onChange={(e) => handleFilterChange(col.id, e.target.value)}
                          >
                            <option value="">All</option>
                            {col.opts.map((o) => (
                              <option key={o} value={o}>
                                {col.id === 'gst' ? `${parseFloat(o)}%` : o}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            className="w-full border border-gray-300 rounded-[2px] px-1.5 py-[3px] text-[11px] outline-none h-[22px] focus:border-[#005fb8]"
                            placeholder="Filter..."
                            value={filters[col.id]}
                            onChange={(e) => handleFilterChange(col.id, e.target.value)}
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
              {filteredAndSortedData.map((row, idx) => (
                <tr key={`${row.id}-${idx}`} className="hover:bg-blue-50/50 group">
                  <td className={`px-3 py-1.5 text-[13px] border-b border-r border-gray-200 ${row.status !== 'active' ? 'text-gray-500' : 'text-[#005fb8] font-medium'}`}>
                    <span className="inline-flex items-center gap-1">
                      <span className="select-text">
                        {row.name}
                        {row.status === 'disabled' && (
                          <span className="text-red-500 ml-1">(Disabled)</span>
                        )}
                      </span>
                    </span>
                  </td>
                  <td className={`px-3 py-1.5 text-[13px] border-b border-r border-gray-200 ${row.status !== 'active' ? 'text-gray-400' : 'text-gray-600'} text-xs`}>
                    {row.parentName
                      ? <span>{row.parentName}</span>
                      : <span className="text-gray-400 italic">Primary</span>
                    }
                  </td>
                  <td className={`px-3 py-1.5 text-[13px] border-b border-r border-gray-200 ${row.status !== 'active' ? 'text-gray-500' : 'text-gray-700'}`}>
                    {row.hsn}
                  </td>
                  <td className={`px-3 py-1.5 text-[13px] text-right border-b border-r border-gray-200 ${row.status !== 'active' ? 'text-gray-500' : 'text-gray-700'}`}>
                    {parseFloat(row.gst)}%
                  </td>
                  <td className="px-3 py-1.5 border-b border-r border-gray-200 text-center">
                    <span className={`px-1.5 py-0.5 text-[10px] rounded-full font-semibold uppercase border ${row.status === 'active' ? 'bg-green-100 text-green-800 border-green-200' : 'bg-red-100 text-red-800 border-red-200'}`}>
                      {row.status}
                    </span>
                  </td>
                  <td className="px-3 py-1.5 border-b border-r border-gray-200 text-center">
                    <button className={`${iconBtnClass} mx-auto block`} onClick={() => openDrawer('view', row)}>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                    </button>
                  </td>
                  {isShowingDeleted && (
                    <td className="px-3 py-1.5 text-[13px] border-b border-r border-gray-200 text-gray-500">
                      {row.deletedBy}
                    </td>
                  )}
                  {!isShowingDeleted && (
                    <td className="px-3 py-1.5 border-b border-r border-gray-200 text-center">
                      <button className={`${iconBtnClass} mx-auto block`} onClick={() => openDrawer('edit', row)}>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                        </svg>
                      </button>
                    </td>
                  )}
                  <td className="px-3 py-1.5 border-b border-r border-gray-200 text-center">
                    {isShowingDeleted ? (
                      <button
                        className={`${iconBtnClass} text-red-500 hover:bg-red-100 hover:text-red-700 mx-auto block`}
                        title="Clear Permanently"
                        onClick={() => clearPermanently(row.id)}
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    ) : (
                      <button
                        className={`${iconBtnClass} text-red-500 hover:bg-red-50 hover:text-red-700 mx-auto block`}
                        onClick={() => openDrawer('delete', row)}
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {filteredAndSortedData.length === 0 && !isLoading && (
                <tr>
                  <td colSpan={getEmptyColSpan()} className="p-8 text-center text-sm text-gray-400">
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
        <span>Showing {filteredAndSortedData.length} records</span>
      </div>

      {/* Drawer Shell */}
      {drawer.isOpen && (
        <div className="absolute top-0 right-0 w-[360px] h-full bg-[#fafafa] border-l border-gray-300 shadow-[-2px_0_8px_rgba(0,0,0,0.05)] z-20 flex flex-col">
          {drawer.mode === 'add' && (
            <ItemsGroupMasterAdd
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
              onQuickCreateParent={handleQuickCreateParent}
              dropdownDisplayList={dropdownDisplayList}
              dropdownRef={dropdownRef}
              parentInputRef={parentInputRef}
              getGroupPath={getGroupPath}
            />
          )}
          {drawer.mode === 'edit' && (
            <ItemsGroupMasterUpdate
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
              onQuickCreateParent={handleQuickCreateParent}
              dropdownDisplayList={dropdownDisplayList}
              dropdownRef={dropdownRef}
              parentInputRef={parentInputRef}
              getGroupPath={getGroupPath}
            />
          )}
          {drawer.mode === 'view' && (
            <ItemsGroupMasterView
              data={drawer.data}
              onClose={closeDrawer}
              getGroupPath={getGroupPath}
            />
          )}
          {drawer.mode === 'delete' && (
            <ItemsGroupMasterDelete
              data={drawer.data}
              onDelete={deleteData}
              onClose={closeDrawer}
              isSaving={isSaving}
            />
          )}
        </div>
      )}

      <StockJsonUploadModal
        isOpen={isPdfUploadOpen}
        onClose={() => setIsPdfUploadOpen(false)}
        companyId={currentCompany?.id}
        itemGroups={groups}
        onImported={() => fetchGroups()}
      />
    </div>
  )
}

export default ItemsGroupMaster
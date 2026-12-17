// import React, { useState, useRef } from 'react'

// const baseInputClass = 'w-full border rounded-[3px] px-2 py-1 text-[13px] outline-none transition-colors bg-white focus:ring-1 disabled:bg-gray-100 disabled:text-gray-500 disabled:cursor-not-allowed'
// const normalInput = `${baseInputClass} border-gray-300 focus:border-[#005fb8] focus:ring-[#005fb8]/20`
// const errorInput = `${baseInputClass} border-red-400 focus:border-red-500 focus:ring-red-200`
// const labelClass = 'block text-[12px] mb-1 font-medium'
// const normalLabel = `${labelClass} text-gray-700`
// const errorLabel = `${labelClass} text-red-500`
// const btnClass = 'px-3.5 py-1 text-xs rounded-[3px] cursor-pointer font-medium inline-flex items-center gap-1.5 transition-all border shadow-sm'

// const ItemsGroupMasterUpdate = ({
//   data,
//   onChange,
//   onSave,
//   onClose,
//   isSaving,
//   onToggleStatus,
//   parentSearchTerm,
//   showParentDropdown,
//   onParentSearch,
//   onShowDropdown,
//   onSelectParent,
//   dropdownDisplayList,
//   dropdownRef,
//   parentInputRef,
//   getGroupPath
// }) => {
//   const [touched, setTouched] = useState({ name: false, gst: false, hsn: false })

//   const nameRef = useRef(null)
//   const hsnRef = useRef(null)
//   const gstRef = useRef(null)

//   const markTouched = (field) => setTouched((prev) => ({ ...prev, [field]: true }))

//   const nameError = touched.name && !data.name.trim()
//   const gstError = touched.gst && !data.gst
//   const hsnError = touched.hsn && data.hsn && ![4, 6, 8].includes(data.hsn.trim().length)

//   const handleKeyDownName = (e) => {
//     if (e.key === 'Enter') {
//       e.preventDefault()
//       parentInputRef.current?.focus()
//     }
//   }

//   const handleKeyDownParent = (e) => {
//     if (e.key === 'Enter') {
//       e.preventDefault()
//       hsnRef.current?.focus()
//     }
//   }

//   const handleKeyDownHsn = (e) => {
//     if (e.key === 'Enter') {
//       e.preventDefault()
//       gstRef.current?.focus()
//     }
//   }

//   const handleKeyDownGst = (e) => {
//     if (e.key === 'Enter') {
//       e.preventDefault()
//       onSave()
//     }
//   }

//   return (
//     <>
//       {/* Drawer Header */}
//       <div className="px-4 py-3 border-b border-gray-300 bg-white flex justify-between items-center shrink-0 shadow-sm">
//         <h2 className="text-[14px] font-semibold text-[#005fb8]">Edit: {data.name}</h2>
//         <span className={`px-1.5 py-0.5 text-[10px] rounded-full font-semibold uppercase border ${data.status === 'active' ? 'bg-green-100 text-green-800 border-green-200' : 'bg-red-100 text-red-800 border-red-200'}`}>
//           {data.status}
//         </span>
//       </div>

//       {/* Drawer Body */}
//       <div className="p-4 flex-1 overflow-y-auto flex flex-col gap-4">

//         {/* Group Name */}
//         <div>
//           <label className={nameError ? errorLabel : `${normalLabel} text-[#005fb8]`}>
//             Group Name *
//             {nameError && <span className="ml-1 font-normal">— Name is required</span>}
//           </label>
//           <input
//             ref={nameRef}
//             type="text"
//             className={nameError ? errorInput : normalInput}
//             placeholder="e.g., Hardware"
//             value={data.name}
//             onChange={(e) => onChange('name', e.target.value)}
//             onBlur={() => markTouched('name')}
//             onKeyDown={handleKeyDownName}
//             autoFocus
//           />
//         </div>

//         {/* Parent Group */}
//         <div>
//           <label className={normalLabel}>
//             Parent Group
//             <span className="text-gray-400 font-normal ml-1">(select any group)</span>
//           </label>
//           <div className="relative">
//             <input
//               ref={parentInputRef}
//               type="text"
//               className={`${normalInput} ${data.parent ? 'border-blue-300 bg-blue-50/30' : ''}`}
//               placeholder="Search parent group or leave empty for primary..."
//               value={parentSearchTerm}
//               onChange={(e) => onParentSearch(e.target.value)}
//               onFocus={onShowDropdown}
//               onKeyDown={handleKeyDownParent}
//             />
//             {data.parent && (
//               <button
//                 className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-red-500 transition-colors"
//                 onClick={() => onSelectParent('')}
//                 title="Clear parent selection"
//               >
//                 <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
//                 </svg>
//               </button>
//             )}

//             {showParentDropdown && (
//               <div
//                 ref={dropdownRef}
//                 className="absolute z-30 w-full mt-1 bg-white border border-gray-300 rounded-[3px] shadow-lg max-h-[320px] overflow-y-auto"
//               >
//                 <div
//                   className={`px-3 py-2 text-[13px] hover:bg-blue-50 cursor-pointer border-b-2 border-blue-200 font-semibold text-[#005fb8] sticky top-0 bg-blue-50/50 backdrop-blur-sm z-10 ${!data.parent ? 'ring-1 ring-inset ring-blue-400' : ''}`}
//                   onClick={() => onSelectParent('')}
//                 >
//                   <span className="flex items-center gap-1.5">
//                     <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
//                     </svg>
//                     Primary (No Parent)
//                     {!data.parent && (
//                       <svg className="w-3.5 h-3.5 text-blue-600 ml-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
//                       </svg>
//                     )}
//                   </span>
//                 </div>

//                 {dropdownDisplayList.length > 0 && (
//                   <>
//                     <div className="px-3 py-1.5 bg-gray-50 border-b border-gray-200">
//                       <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide">
//                         📦 Available Groups ({dropdownDisplayList.length})
//                       </span>
//                     </div>
//                     {dropdownDisplayList.map((p, idx) => {
//                       const isSelected = data.parent === p.name
//                       const isSearchMatch = p.isMatch
//                       return (
//                         <div
//                           key={`dd-${p.name}-${idx}`}
//                           className={`px-3 py-2 text-[13px] hover:bg-blue-50 cursor-pointer border-b border-gray-100 transition-colors ${isSelected ? 'bg-blue-50 border-l-2 border-l-blue-500' : ''} ${p.gstMatch ? 'bg-green-50/30' : ''} ${isSearchMatch === false ? 'opacity-60' : ''}`}
//                           onClick={() => onSelectParent(p.name)}
//                         >
//                           <div className="flex items-center justify-between">
//                             <span className="flex items-center gap-1.5 font-medium text-gray-800">
//                               <svg className={`w-3 h-3 flex-shrink-0 ${p.childCount > 0 ? 'text-blue-500' : 'text-gray-400'}`} fill="currentColor" viewBox="0 0 20 20">
//                                 <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
//                               </svg>
//                               <span className={`select-text ${isSelected ? 'text-[#005fb8]' : ''} ${isSearchMatch ? 'font-semibold' : ''}`}>
//                                 {p.name}
//                               </span>
//                               {isSelected && (
//                                 <svg className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
//                                 </svg>
//                               )}
//                             </span>
//                           </div>
//                           <div className="flex items-center gap-2 mt-1 ml-5">
//                             {p.childCount > 0 ? (
//                               <span className="text-[10px] px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded-full font-medium">
//                                 {p.childCount} sub-group{p.childCount !== 1 ? 's' : ''}
//                               </span>
//                             ) : (
//                               <span className="text-[10px] px-1.5 py-0.5 bg-gray-100 text-gray-400 rounded-full">
//                                 No sub-groups
//                               </span>
//                             )}
//                             {p.hsn && (
//                               <span className="text-[10px] px-1.5 py-0.5 bg-purple-50 text-purple-600 rounded font-mono">
//                                 HSN: {p.hsn}
//                               </span>
//                             )}
//                             {p.gst && (
//                               <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${p.gstMatch ? 'bg-green-100 text-green-700' : 'bg-amber-50 text-amber-600'}`}>
//                                 GST: {parseFloat(p.gst)}%
//                               </span>
//                             )}
//                           </div>
//                         </div>
//                       )
//                     })}
//                   </>
//                 )}

//                 {dropdownDisplayList.length === 0 && !parentSearchTerm && (
//                   <div className="px-3 py-4 text-center">
//                     <p className="text-[13px] text-gray-400">No groups available.</p>
//                     <p className="text-[11px] text-gray-400 mt-1">Use "Add Group" to create one first.</p>
//                   </div>
//                 )}
//                 {dropdownDisplayList.length === 0 && parentSearchTerm && (
//                   <div className="px-3 py-4 text-center">
//                     <svg className="w-8 h-8 mx-auto text-gray-300 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
//                     </svg>
//                     <p className="text-[13px] text-gray-400">
//                       No groups match "<span className="font-medium text-gray-600">{parentSearchTerm}</span>"
//                     </p>
//                     <p className="text-[11px] text-gray-400 mt-1">Try a different search term</p>
//                   </div>
//                 )}
//               </div>
//             )}
//           </div>

//           {data.parent && (
//             <p className="text-[11px] text-gray-500 mt-1.5 flex items-center gap-1">
//               <svg className="w-3 h-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7l5 5m0 0l-5 5m5-5H6" />
//               </svg>
//               Full path:{' '}
//               <span className="text-[#005fb8] font-medium">
//                 {getGroupPath(data.parent)} &gt; {data.name || '...'}
//               </span>
//             </p>
//           )}
//         </div>

//         {/* HSN & GST */}
//         <div className="flex gap-3">
//           <div className="flex-1">
//             <label className={hsnError ? errorLabel : normalLabel}>
//               Default HSN/SAC
//               {hsnError
//                 ? <span className="ml-1 font-normal">— Must be 4, 6, or 8 digits ({data.hsn.trim().length} entered)</span>
//                 : <span className="text-gray-400 font-normal ml-1">(4, 6 or 8 digits)</span>
//               }
//             </label>
//             <input
//               ref={hsnRef}
//               type="text"
//               className={`${hsnError ? errorInput : normalInput} uppercase`}
//               placeholder="e.g., 8443"
//               maxLength="8"
//               value={data.hsn}
//               onChange={(e) => onChange('hsn', e.target.value.replace(/\D/g, ''))}
//               onBlur={() => markTouched('hsn')}
//               onKeyDown={(e) => {
//                 if (e.key === ' ') e.preventDefault()
//                 if (e.key === 'Enter') handleKeyDownHsn(e)
//               }}
//             />
//           </div>
//           <div className="w-28">
//             <label className={gstError ? errorLabel : normalLabel}>
//               GST % *
//               {gstError && <span className="ml-1 font-normal">— Required</span>}
//             </label>
//             <select
//               ref={gstRef}
//               className={gstError ? errorInput : normalInput}
//               value={data.gst}
//               onChange={(e) => onChange('gst', e.target.value)}
//               onBlur={() => markTouched('gst')}
//               onKeyDown={handleKeyDownGst}
//             >
//               <option value="" disabled>Select GST Rate</option>
//               <option value="0.00">0%</option>
//               <option value="5.00">5%</option>
//               <option value="12.00">12%</option>
//               <option value="18.00">18%</option>
//               <option value="28.00">28%</option>
//             </select>
//           </div>
//         </div>
//       </div>

//       {/* Drawer Footer */}
//       <div className="p-3 border-t border-gray-300 bg-white flex justify-between items-center shrink-0 shadow-[0_-2px_10px_rgba(0,0,0,0.02)]">
//         <div className="flex gap-2">
//           <button
//             className={`${btnClass} bg-[#005fb8] text-white hover:bg-[#004a91] border-[#00509e] ${isSaving ? 'opacity-60 cursor-not-allowed' : ''}`}
//             onClick={onSave}
//             disabled={isSaving}
//           >
//             {isSaving ? (
//               <>
//                 <svg className="animate-spin w-3.5 h-3.5" fill="none" viewBox="0 0 24 24">
//                   <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
//                   <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
//                 </svg>
//                 Saving...
//               </>
//             ) : 'Save (F2)'}
//           </button>
//           <button
//             className={`${btnClass} bg-[#fbfbfb] border-gray-300 text-gray-800 hover:bg-[#e5e5e5]`}
//             onClick={onClose}
//             disabled={isSaving}
//           >
//             Cancel
//           </button>
//         </div>

//         <button
//           className={`${btnClass} bg-[#fbfbfb] border-gray-300 ${data.status === 'active' ? 'text-red-600 hover:border-red-300 hover:bg-red-50' : 'text-green-600 hover:border-green-300 hover:bg-green-50'}`}
//           onClick={onToggleStatus}
//         >
//           {data.status === 'active' ? (
//             <>
//               <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
//               </svg>
//               Disable
//             </>
//           ) : (
//             <>
//               <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
//               </svg>
//               Activate
//             </>
//           )}
//         </button>
//       </div>
//     </>
//   )
// }

// export default ItemsGroupMasterUpdate


import React, { useState, useRef } from 'react'
import ItemGroupDisplaySettingsPanel from '../../components/common/ItemGroupDisplaySettingsPanel'
import { useSettingsStore } from '../../store/settingsStore'

const baseInputClass = 'w-full border rounded-[3px] px-2 py-1 text-[13px] outline-none transition-colors bg-white focus:ring-1 disabled:bg-gray-100 disabled:text-gray-500 disabled:cursor-not-allowed'
const normalInput  = `${baseInputClass} border-gray-300 focus:border-[#005fb8] focus:ring-[#005fb8]/20`
const errorInput   = `${baseInputClass} border-red-400 focus:border-red-500 focus:ring-red-200`
const labelClass   = 'block text-[12px] mb-1 font-medium'
const normalLabel  = `${labelClass} text-gray-700`
const errorLabel   = `${labelClass} text-red-500`
const btnClass     = 'px-3.5 py-1 text-xs rounded-[3px] cursor-pointer font-medium inline-flex items-center gap-1.5 transition-all border shadow-sm'

const ItemsGroupMasterUpdate = ({
  data,
  onChange,
  onSave,
  onClose,
  isSaving,
  onToggleStatus,
  parentSearchTerm,
  showParentDropdown,
  onParentSearch,
  onShowDropdown,
  onSelectParent,
  onQuickCreateParent,
  dropdownDisplayList,
  dropdownRef,
  parentInputRef,
  getGroupPath
}) => {
  const [touched, setTouched] = useState({ name: false, gst: false, hsn: false })
  const enableDisplaySettings = useSettingsStore((s) => s.config.enableItemDisplayAndSeries)

  const nameRef = useRef(null)
  const hsnRef  = useRef(null)
  const gstRef  = useRef(null)

  const markTouched = (field) => setTouched((prev) => ({ ...prev, [field]: true }))

  const nameError = touched.name && !data.name.trim()
  const gstError  = touched.gst  && !data.gst
  const hsnError  = touched.hsn  && data.hsn && ![4, 6, 8].includes(data.hsn.trim().length)

  const handleKeyDownName   = (e) => { if (e.key === 'Enter') { e.preventDefault(); parentInputRef.current?.focus() } }
  const handleKeyDownParent = (e) => { if (e.key === 'Enter') { e.preventDefault(); hsnRef.current?.focus() } }
  const handleKeyDownHsn    = (e) => { if (e.key === 'Enter') { e.preventDefault(); gstRef.current?.focus() } }
  const handleKeyDownGst    = (e) => { if (e.key === 'Enter') { e.preventDefault(); onSave() } }

  return (
    <>
      {/* Drawer Header */}
      <div className="px-4 py-3 border-b border-gray-300 bg-white flex justify-between items-center shrink-0 shadow-sm">
        <h2 className="text-[14px] font-semibold text-[#005fb8]">Edit: {data.name}</h2>
        <span className={`px-1.5 py-0.5 text-[10px] rounded-full font-semibold uppercase border ${data.status === 'active' ? 'bg-green-100 text-green-800 border-green-200' : 'bg-red-100 text-red-800 border-red-200'}`}>
          {data.status}
        </span>
      </div>

      {/* Drawer Body */}
      <div className="p-4 flex-1 overflow-y-auto flex flex-col gap-4">

        {/* Group Name */}
        <div>
          <label className={nameError ? errorLabel : `${normalLabel} text-[#005fb8]`}>
            Group Name *
            {nameError && <span className="ml-1 font-normal">— Name is required</span>}
          </label>
          <input
            ref={nameRef}
            type="text"
            className={nameError ? errorInput : normalInput}
            placeholder="e.g., Hardware"
            value={data.name}
            onChange={(e) => onChange('name', e.target.value)}
            onBlur={() => markTouched('name')}
            onKeyDown={handleKeyDownName}
            autoFocus
          />
        </div>

        {/* Parent Group */}
        <div>          <label className={normalLabel}>
            Parent Group
            <span className="text-gray-400 font-normal ml-1">(select any group)</span>
          </label>
          <div className="relative">
            <input
              ref={parentInputRef}
              type="text"
              className={`${normalInput} ${data.parentId ? 'border-blue-300 bg-blue-50/30' : ''}`}
              placeholder="Search parent group or leave empty for primary..."
              value={parentSearchTerm}
              onChange={(e) => onParentSearch(e.target.value)}
              onFocus={onShowDropdown}
              onKeyDown={handleKeyDownParent}
            />
            {data.parentId && (
              <button
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-red-500 transition-colors"
                onClick={() => onSelectParent(null)}
                title="Clear parent selection"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}

            {showParentDropdown && (
              <div
                ref={dropdownRef}
                className="absolute z-30 w-full mt-1 bg-white border border-gray-300 rounded-[3px] shadow-lg max-h-[320px] overflow-y-auto"
              >
                <div
                  className={`px-3 py-2 text-[13px] hover:bg-blue-50 cursor-pointer border-b-2 border-blue-200 font-semibold text-[#005fb8] sticky top-0 bg-blue-50/50 backdrop-blur-sm z-10 ${!data.parentId ? 'ring-1 ring-inset ring-blue-400' : ''}`}
                  onClick={() => onSelectParent(null)}
                >
                  <span className="flex items-center gap-1.5">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                    </svg>
                    Primary (No Parent)
                    {!data.parentId && (
                      <svg className="w-3.5 h-3.5 text-blue-600 ml-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </span>
                </div>

                {parentSearchTerm?.trim() &&
                  onQuickCreateParent &&
                  !dropdownDisplayList.some(
                    (g) => g.name.trim().toLowerCase() === parentSearchTerm.trim().toLowerCase()
                  ) && (
                    <div
                      className="px-3 py-2 text-[13px] bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold cursor-pointer border-b border-emerald-200 flex items-center gap-1.5"
                      onClick={() => onQuickCreateParent(parentSearchTerm.trim())}
                    >
                      <span>+ Create &amp; Select Parent &ldquo;{parentSearchTerm.trim()}&rdquo;</span>
                    </div>
                  )}

                {dropdownDisplayList.length > 0 && (
                  <>
                    <div className="px-3 py-1.5 bg-gray-50 border-b border-gray-200">
                      <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide">
                        📦 Available Groups ({dropdownDisplayList.length})
                      </span>
                    </div>
                    {dropdownDisplayList.map((p, idx) => {
                      const isSelected    = data.parentId === p.id
                      const isSearchMatch = p.isMatch
                      return (
                        <div
                          key={`dd-${p.id}-${idx}`}
                          className={`px-3 py-2 text-[13px] hover:bg-blue-50 cursor-pointer border-b border-gray-100 transition-colors ${isSelected ? 'bg-blue-50 border-l-2 border-l-blue-500' : ''} ${p.gstMatch ? 'bg-green-50/30' : ''} ${isSearchMatch === false ? 'opacity-60' : ''}`}
                          style={{ paddingLeft: `${12 + p.level * 16}px` }}
                          onClick={() => onSelectParent(p.id)}
                        >
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5 font-medium text-gray-800">
                              <svg className={`w-3 h-3 flex-shrink-0 ${p.childCount > 0 ? 'text-blue-500' : 'text-gray-400'}`} fill="currentColor" viewBox="0 0 20 20">
                                <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
                              </svg>
                              <span className={`select-text ${isSelected ? 'text-[#005fb8]' : ''} ${isSearchMatch ? 'font-semibold' : ''}`}>
                                {p.name}
                              </span>
                              {isSelected && (
                                <svg className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                                </svg>
                              )}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 mt-1 ml-5">
                            {p.childCount > 0 ? (
                              <span className="text-[10px] px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded-full font-medium">
                                {p.childCount} sub-group{p.childCount !== 1 ? 's' : ''}
                              </span>
                            ) : (
                              <span className="text-[10px] px-1.5 py-0.5 bg-gray-100 text-gray-400 rounded-full">
                                No sub-groups
                              </span>
                            )}
                            {p.hsn && (
                              <span className="text-[10px] px-1.5 py-0.5 bg-purple-50 text-purple-600 rounded font-mono">
                                HSN: {p.hsn}
                              </span>
                            )}
                            {p.gst && (
                              <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${p.gstMatch ? 'bg-green-100 text-green-700' : 'bg-amber-50 text-amber-600'}`}>
                                GST: {parseFloat(p.gst)}%
                              </span>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </>
                )}

                {dropdownDisplayList.length === 0 && !parentSearchTerm && (
                  <div className="px-3 py-4 text-center">
                    <p className="text-[13px] text-gray-400">No groups available.</p>
                    <p className="text-[11px] text-gray-400 mt-1">Use "Add Group" to create one first.</p>
                  </div>
                )}
                {dropdownDisplayList.length === 0 && parentSearchTerm && (
                  <div className="px-3 py-4 text-center">
                    <svg className="w-8 h-8 mx-auto text-gray-300 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <p className="text-[13px] text-gray-400">
                      No groups match "<span className="font-medium text-gray-600">{parentSearchTerm}</span>"
                    </p>
                    <p className="text-[11px] text-gray-400 mt-1">Try a different search term</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {data.parentId && (
            <p className="text-[11px] text-gray-500 mt-1.5 flex items-center gap-1">
              <svg className="w-3 h-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
              Full path:{' '}
              <span className="text-[#005fb8] font-medium">
                {getGroupPath(data.parentId)} &gt; {data.name || '...'}
              </span>
            </p>
          )}
        </div>

        {/* HSN & GST */}
        <div className="flex gap-3">
          <div className="flex-1">
            <label className={hsnError ? errorLabel : normalLabel}>
              Default HSN/SAC
              {hsnError
                ? <span className="ml-1 font-normal">— Must be 4, 6, or 8 digits ({data.hsn.trim().length} entered)</span>
                : <span className="text-gray-400 font-normal ml-1">(4, 6 or 8 digits)</span>
              }
            </label>
            <input
              ref={hsnRef}
              type="text"
              className={`${hsnError ? errorInput : normalInput} uppercase`}
              placeholder="e.g., 8443"
              maxLength="8"
              value={data.hsn}
              onChange={(e) => onChange('hsn', e.target.value.replace(/\D/g, ''))}
              onBlur={() => markTouched('hsn')}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleKeyDownHsn(e)
              }}
            />
          </div>
          <div className="w-28">
            <label className={gstError ? errorLabel : normalLabel}>
              GST % *
              {gstError && <span className="ml-1 font-normal">— Required</span>}
            </label>
            <select
              ref={gstRef}
              className={gstError ? errorInput : normalInput}
              value={data.gst}
              onChange={(e) => onChange('gst', e.target.value)}
              onBlur={() => markTouched('gst')}
              onKeyDown={handleKeyDownGst}
            >
              <option value="" disabled>Select GST Rate</option>
              <option value="0.00">0%</option>
              <option value="0.25">0.25%</option>
              <option value="3.00">3%</option>
              <option value="5.00">5%</option>
              <option value="18.00">18%</option>
              <option value="40.00">40%</option>
              {(data.gst === '12.00' || data.gst === '12') && (
                <option value="12.00">12% (Legacy Pre-Sep 2025 - Needs Review)</option>
              )}
              {(data.gst === '28.00' || data.gst === '28') && (
                <option value="28.00">28% (Legacy Pre-Sep 2025 - Needs Review)</option>
              )}
            </select>
          </div>
        </div>

        {enableDisplaySettings && (
          <ItemGroupDisplaySettingsPanel
            value={data.displaySettings}
            onChange={(val) => onChange('displaySettings', val)}
            groupName={data.name || ''}
            parentName={parentSearchTerm || ''}
          />
        )}
      </div>

      {/* Drawer Footer */}
      <div className="p-3 border-t border-gray-300 bg-white flex justify-between items-center shrink-0 shadow-[0_-2px_10px_rgba(0,0,0,0.02)]">
        <div className="flex gap-2">
          <button
            className={`${btnClass} bg-[#005fb8] text-white hover:bg-[#004a91] border-[#00509e] ${isSaving ? 'opacity-60 cursor-not-allowed' : ''}`}
            onClick={onSave}
            disabled={isSaving}
          >
            {isSaving ? (
              <>
                <svg className="animate-spin w-3.5 h-3.5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
                Saving...
              </>
            ) : 'Save (F2)'}
          </button>
          <button
            className={`${btnClass} bg-[#fbfbfb] border-gray-300 text-gray-800 hover:bg-[#e5e5e5]`}
            onClick={onClose}
            disabled={isSaving}
          >
            Cancel
          </button>
        </div>

        <button
          className={`${btnClass} bg-[#fbfbfb] border-gray-300 ${data.status === 'active' ? 'text-red-600 hover:border-red-300 hover:bg-red-50' : 'text-green-600 hover:border-green-300 hover:bg-green-50'}`}
          onClick={onToggleStatus}
        >
          {data.status === 'active' ? (
            <>
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
              </svg>
              Disable
            </>
          ) : (
            <>
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Activate
            </>
          )}
        </button>
      </div>
    </>
  )
}

export default ItemsGroupMasterUpdate
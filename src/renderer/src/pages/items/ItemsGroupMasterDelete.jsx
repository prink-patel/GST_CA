// import React from 'react'

// const btnClass = 'px-3.5 py-1 text-xs rounded-[3px] cursor-pointer font-medium inline-flex items-center gap-1.5 transition-all border shadow-sm'
// const inputClass = 'w-full border border-gray-300 rounded-[3px] px-2 py-1 text-[13px] outline-none bg-gray-100 text-gray-500 cursor-not-allowed'

// const ItemsGroupMasterDelete = ({ data, onDelete, onClose, isSaving }) => {
//   return (
//     <>
//       {/* Drawer Header */}
//       <div className="px-4 py-3 border-b border-gray-300 bg-white flex justify-between items-center shrink-0 shadow-sm">
//         <h2 className="text-[14px] font-semibold text-[#005fb8]">Delete: {data.name}</h2>
//         <span className={`px-1.5 py-0.5 text-[10px] rounded-full font-semibold uppercase border ${data.status === 'active' ? 'bg-green-100 text-green-800 border-green-200' : 'bg-red-100 text-red-800 border-red-200'}`}>
//           {data.status}
//         </span>
//       </div>

//       {/* Drawer Body */}
//       <div className="p-4 flex-1 overflow-y-auto flex flex-col gap-4">

//         {/* Warning */}
//         <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-[4px] flex items-start gap-3">
//           <svg className="w-5 h-5 text-red-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
//           </svg>
//           <div>
//             <p className="text-sm font-semibold text-red-700">Delete Group</p>
//             <p className="text-xs text-red-600 mt-0.5">
//               This group will be moved to the deleted list. You can restore it later.
//             </p>
//           </div>
//         </div>

//         {/* Group Name */}
//         <div>
//           <label className="block text-[12px] text-gray-700 mb-1 font-medium text-[#005fb8]">Group Name</label>
//           <input type="text" className={inputClass} value={data.name} disabled />
//         </div>

//         {/* Parent Group */}
//         <div>
//           <label className="block text-[12px] text-gray-700 mb-1 font-medium">Parent Group</label>
//           <input
//             type="text"
//             className={inputClass}
//             value={data.parent || 'Primary (No Parent)'}
//             disabled
//           />
//         </div>

//         {/* HSN & GST */}
//         <div className="flex gap-3">
//           <div className="flex-1">
//             <label className="block text-[12px] text-gray-700 mb-1 font-medium">Default HSN/SAC</label>
//             <input
//               type="text"
//               className={`${inputClass} uppercase`}
//               value={data.hsn || '—'}
//               disabled
//             />
//           </div>
//           <div className="w-28">
//             <label className="block text-[12px] text-gray-700 mb-1 font-medium">GST %</label>
//             <input
//               type="text"
//               className={inputClass}
//               value={data.gst ? `${parseFloat(data.gst)}%` : '—'}
//               disabled
//             />
//           </div>
//         </div>

//         {/* Status */}
//         <div>
//           <label className="block text-[12px] text-gray-700 mb-1 font-medium">Status</label>
//           <div className="mt-1">
//             <span className={`px-2 py-0.5 text-[11px] rounded-full font-semibold uppercase border ${data.status === 'active' ? 'bg-green-100 text-green-800 border-green-200' : 'bg-red-100 text-red-800 border-red-200'}`}>
//               {data.status}
//             </span>
//           </div>
//         </div>
//       </div>

//       {/* Drawer Footer */}
//       <div className="p-3 border-t border-gray-300 bg-white flex justify-between items-center shrink-0 shadow-[0_-2px_10px_rgba(0,0,0,0.02)]">
//         <div className="flex gap-2">
//           <button
//             className={`${btnClass} text-red-600 hover:border-red-300 bg-[#fbfbfb] border-gray-300 hover:bg-red-50 ${isSaving ? 'opacity-60 cursor-not-allowed' : ''}`}
//             onClick={onDelete}
//             disabled={isSaving}
//           >
//             {isSaving ? (
//               <>
//                 <svg className="animate-spin w-3.5 h-3.5" fill="none" viewBox="0 0 24 24">
//                   <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
//                   <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
//                 </svg>
//                 Deleting...
//               </>
//             ) : 'Confirm Delete'}
//           </button>
//           <button
//             className={`${btnClass} bg-[#fbfbfb] border-gray-300 text-gray-800 hover:bg-[#e5e5e5]`}
//             onClick={onClose}
//             disabled={isSaving}
//           >
//             Cancel
//           </button>
//         </div>
//       </div>
//     </>
//   )
// }

// export default ItemsGroupMasterDelete


import React from 'react'

const btnClass    = 'px-3.5 py-1 text-xs rounded-[3px] cursor-pointer font-medium inline-flex items-center gap-1.5 transition-all border shadow-sm'
const inputClass  = 'w-full border border-gray-300 rounded-[3px] px-2 py-1 text-[13px] outline-none bg-gray-100 text-gray-500 cursor-not-allowed'

const ItemsGroupMasterDelete = ({ data, onDelete, onClose, isSaving }) => {
  return (
    <>
      {/* Drawer Header */}
      <div className="px-4 py-3 border-b border-gray-300 bg-white flex justify-between items-center shrink-0 shadow-sm">
        <h2 className="text-[14px] font-semibold text-[#005fb8]">Delete: {data.name}</h2>
        <span className={`px-1.5 py-0.5 text-[10px] rounded-full font-semibold uppercase border ${data.status === 'active' ? 'bg-green-100 text-green-800 border-green-200' : 'bg-red-100 text-red-800 border-red-200'}`}>
          {data.status}
        </span>
      </div>

      {/* Drawer Body */}
      <div className="p-4 flex-1 overflow-y-auto flex flex-col gap-4">

        {/* Warning */}
        <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-[4px] flex items-start gap-3">
          <svg className="w-5 h-5 text-red-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <div>
            <p className="text-sm font-semibold text-red-700">Delete Group</p>
            <p className="text-xs text-red-600 mt-0.5">
              This group will be moved to the deleted list. You can restore it later.
            </p>
          </div>
        </div>

        {/* Group Name */}
        <div>
          <label className="block text-[12px] text-gray-700 mb-1 font-medium text-[#005fb8]">Group Name</label>
          <input type="text" className={inputClass} value={data.name} disabled />
        </div>

        {/* Parent Group */}
        <div>
          <label className="block text-[12px] text-gray-700 mb-1 font-medium">Parent Group</label>
          <input
            type="text"
            className={inputClass}
            value={data.parentName || 'Primary (No Parent)'}
            disabled
          />
        </div>

        {/* HSN & GST */}
        <div className="flex gap-3">
          <div className="flex-1">
            <label className="block text-[12px] text-gray-700 mb-1 font-medium">Default HSN/SAC</label>
            <input
              type="text"
              className={`${inputClass} uppercase`}
              value={data.hsn || '—'}
              disabled
            />
          </div>
          <div className="w-28">
            <label className="block text-[12px] text-gray-700 mb-1 font-medium">GST %</label>
            <input
              type="text"
              className={inputClass}
              value={data.gst ? `${parseFloat(data.gst)}%` : '—'}
              disabled
            />
          </div>
        </div>

        {/* Status */}
        <div>
          <label className="block text-[12px] text-gray-700 mb-1 font-medium">Status</label>
          <div className="mt-1">
            <span className={`px-2 py-0.5 text-[11px] rounded-full font-semibold uppercase border ${data.status === 'active' ? 'bg-green-100 text-green-800 border-green-200' : 'bg-red-100 text-red-800 border-red-200'}`}>
              {data.status}
            </span>
          </div>
        </div>
      </div>

      {/* Drawer Footer */}
      <div className="p-3 border-t border-gray-300 bg-white flex justify-between items-center shrink-0 shadow-[0_-2px_10px_rgba(0,0,0,0.02)]">
        <div className="flex gap-2">
          <button
            className={`${btnClass} text-red-600 hover:border-red-300 bg-[#fbfbfb] border-gray-300 hover:bg-red-50 ${isSaving ? 'opacity-60 cursor-not-allowed' : ''}`}
            onClick={onDelete}
            disabled={isSaving}
          >
            {isSaving ? (
              <>
                <svg className="animate-spin w-3.5 h-3.5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
                Deleting...
              </>
            ) : 'Confirm Delete'}
          </button>
          <button
            className={`${btnClass} bg-[#fbfbfb] border-gray-300 text-gray-800 hover:bg-[#e5e5e5]`}
            onClick={onClose}
            disabled={isSaving}
          >
            Cancel
          </button>
        </div>
      </div>
    </>
  )
}

export default ItemsGroupMasterDelete
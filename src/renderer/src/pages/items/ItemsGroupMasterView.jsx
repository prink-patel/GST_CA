// import React from 'react'

// const btnClass = 'px-3.5 py-1 text-xs rounded-[3px] cursor-pointer font-medium inline-flex items-center gap-1.5 transition-all border shadow-sm'

// const ItemsGroupMasterView = ({ data, onClose, getGroupPath }) => {
//   return (
//     <>
//       {/* Drawer Header */}
//       <div className="px-4 py-3 border-b border-gray-300 bg-white flex justify-between items-center shrink-0 shadow-sm">
//         <h2 className="text-[14px] font-semibold text-[#005fb8]">View: {data.name}</h2>
//         <span className={`px-1.5 py-0.5 text-[10px] rounded-full font-semibold uppercase border ${data.status === 'active' ? 'bg-green-100 text-green-800 border-green-200' : 'bg-red-100 text-red-800 border-red-200'}`}>
//           {data.status}
//         </span>
//       </div>

//       {/* Drawer Body */}
//       <div className="p-4 flex-1 overflow-y-auto flex flex-col gap-4">

//         {/* Group Name */}
//         <div>
//           <label className="block text-[12px] text-gray-700 mb-1 font-medium text-[#005fb8]">Group Name</label>
//           <input
//             type="text"
//             className="w-full border border-gray-300 rounded-[3px] px-2 py-1 text-[13px] outline-none bg-gray-100 text-gray-500 cursor-not-allowed"
//             value={data.name}
//             disabled
//           />
//         </div>

//         {/* Parent Group */}
//         <div>
//           <label className="block text-[12px] text-gray-700 mb-1 font-medium">
//             Parent Group
//           </label>
//           <input
//             type="text"
//             className="w-full border border-gray-300 rounded-[3px] px-2 py-1 text-[13px] outline-none bg-gray-100 text-gray-500 cursor-not-allowed"
//             value={data.parent || 'Primary (No Parent)'}
//             disabled
//           />
//           {data.parent && (
//             <p className="text-[11px] text-gray-500 mt-1.5 flex items-center gap-1">
//               <svg className="w-3 h-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7l5 5m0 0l-5 5m5-5H6" />
//               </svg>
//               Full path:{' '}
//               <span className="text-[#005fb8] font-medium">
//                 {getGroupPath(data.parent)} &gt; {data.name}
//               </span>
//             </p>
//           )}
//         </div>

//         {/* HSN & GST */}
//         <div className="flex gap-3">
//           <div className="flex-1">
//             <label className="block text-[12px] text-gray-700 mb-1 font-medium">
//               Default HSN/SAC
//             </label>
//             <input
//               type="text"
//               className="w-full border border-gray-300 rounded-[3px] px-2 py-1 text-[13px] outline-none bg-gray-100 text-gray-500 cursor-not-allowed uppercase"
//               value={data.hsn || '—'}
//               disabled
//             />
//           </div>
//           <div className="w-28">
//             <label className="block text-[12px] text-gray-700 mb-1 font-medium">GST %</label>
//             <input
//               type="text"
//               className="w-full border border-gray-300 rounded-[3px] px-2 py-1 text-[13px] outline-none bg-gray-100 text-gray-500 cursor-not-allowed"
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
//             className={`${btnClass} bg-[#fbfbfb] border-gray-300 text-gray-800 hover:bg-[#e5e5e5]`}
//             onClick={onClose}
//           >
//             <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
//             </svg>
//             Back
//           </button>
//         </div>
//       </div>
//     </>
//   )
// }

// export default ItemsGroupMasterView



import React from 'react'

const btnClass = 'px-3.5 py-1 text-xs rounded-[3px] cursor-pointer font-medium inline-flex items-center gap-1.5 transition-all border shadow-sm'

const ItemsGroupMasterView = ({ data, onClose, getGroupPath }) => {
  return (
    <>
      {/* Drawer Header */}
      <div className="px-4 py-3 border-b border-gray-300 bg-white flex justify-between items-center shrink-0 shadow-sm">
        <h2 className="text-[14px] font-semibold text-[#005fb8]">View: {data.name}</h2>
        <span className={`px-1.5 py-0.5 text-[10px] rounded-full font-semibold uppercase border ${data.status === 'active' ? 'bg-green-100 text-green-800 border-green-200' : 'bg-red-100 text-red-800 border-red-200'}`}>
          {data.status}
        </span>
      </div>

      {/* Drawer Body */}
      <div className="p-4 flex-1 overflow-y-auto flex flex-col gap-4">

        {/* Group Name */}
        <div>
          <label className="block text-[12px] text-gray-700 mb-1 font-medium text-[#005fb8]">Group Name</label>
          <input
            type="text"
            className="w-full border border-gray-300 rounded-[3px] px-2 py-1 text-[13px] outline-none bg-gray-100 text-gray-500 cursor-not-allowed"
            value={data.name}
            disabled
          />
        </div>

        {/* Parent Group */}
        <div>
          <label className="block text-[12px] text-gray-700 mb-1 font-medium">Parent Group</label>
          <input
            type="text"
            className="w-full border border-gray-300 rounded-[3px] px-2 py-1 text-[13px] outline-none bg-gray-100 text-gray-500 cursor-not-allowed"
            value={data.parentName || 'Primary (No Parent)'}
            disabled
          />
          {data.parentId && (
            <p className="text-[11px] text-gray-500 mt-1.5 flex items-center gap-1">
              <svg className="w-3 h-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
              Full path:{' '}
              <span className="text-[#005fb8] font-medium">
                {getGroupPath(data.parentId)} &gt; {data.name}
              </span>
            </p>
          )}
        </div>

        {/* HSN & GST */}
        <div className="flex gap-3">
          <div className="flex-1">
            <label className="block text-[12px] text-gray-700 mb-1 font-medium">Default HSN/SAC</label>
            <input
              type="text"
              className="w-full border border-gray-300 rounded-[3px] px-2 py-1 text-[13px] outline-none bg-gray-100 text-gray-500 cursor-not-allowed uppercase"
              value={data.hsn || '—'}
              disabled
            />
          </div>
          <div className="w-28">
            <label className="block text-[12px] text-gray-700 mb-1 font-medium">GST %</label>
            <input
              type="text"
              className="w-full border border-gray-300 rounded-[3px] px-2 py-1 text-[13px] outline-none bg-gray-100 text-gray-500 cursor-not-allowed"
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
            className={`${btnClass} bg-[#fbfbfb] border-gray-300 text-gray-800 hover:bg-[#e5e5e5]`}
            onClick={onClose}
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back
          </button>
        </div>
      </div>
    </>
  )
}

export default ItemsGroupMasterView
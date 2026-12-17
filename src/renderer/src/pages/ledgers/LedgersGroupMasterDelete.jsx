import React from 'react'

const inputClass = 'w-full border border-gray-300 rounded-[3px] py-[5px] px-2 text-[13px] outline-none bg-[#f5f5f5] text-gray-500 cursor-not-allowed'
const labelClass = 'block text-[12px] mb-1 font-medium'
const btnClass = 'py-[5px] px-3.5 text-[12px] rounded-[3px] font-medium inline-flex items-center gap-1.5 border shadow-sm cursor-default'

const LedgersGroupMasterDelete = ({ data, onDelete, onClose, saving }) => {
  return (
    <>
      {/* Drawer Header */}
      <div className="px-4 py-3 border-b border-[#d1d1d1] bg-white flex justify-between items-center shrink-0 shadow-sm z-10">
        <h2 className="text-[14px] font-semibold text-[#005fb8]">Delete Ledger Group: {data?.name || ''}</h2>
        <span className="px-1.5 py-0.5 text-[10px] rounded-xl font-semibold uppercase bg-[#fee2e2] text-[#991b1b] border border-[#fecaca]">
          Deleting
        </span>
      </div>

      {/* Drawer Body */}
      <div className="p-4 flex-1 overflow-y-auto flex flex-col gap-4">
        {/* Warning Banner */}
        <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-[4px] flex items-start gap-3">
          <svg className="w-5 h-5 text-red-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
          <div>
            <p className="text-sm font-semibold text-red-700">Delete Ledger Group</p>
            <p className="text-xs text-red-600 mt-0.5">This group will be moved to the deleted list. You can restore it later.</p>
          </div>
        </div>

        {/* Group Name */}
        <div>
          <label className={`${labelClass} text-[#005fb8]`}>Group Name</label>
          <input type="text" className={inputClass} value={data?.name || ''} disabled />
        </div>

        {/* Parent Group */}
        <div>
          <label className={`${labelClass} text-gray-600`}>Parent Group</label>
          <input type="text" className={inputClass} value={data?.parent || ''} disabled />
        </div>
      </div>

      {/* Drawer Footer */}
      <div
        className="p-3 border-t border-[#d1d1d1] bg-white flex justify-between items-center shrink-0 z-10"
        style={{ boxShadow: '0 -2px 10px rgba(0,0,0,0.05)' }}
      >
        <div className="flex gap-2">
          <button
            className={`${btnClass} bg-[#fbfbfb] text-red-600 border-gray-300 hover:border-red-300 hover:bg-red-50 font-semibold disabled:opacity-50`}
            onClick={onDelete}
            disabled={saving}
          >
            {saving ? 'Deleting...' : 'Confirm Delete'}
          </button>
          <button className={`${btnClass} bg-[#fbfbfb] text-gray-800 border-gray-300 hover:bg-gray-200`} onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </>
  )
}

export default LedgersGroupMasterDelete

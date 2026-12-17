import React from 'react'

const DeleteConfirmSection = ({
  title = 'Delete Record',
  message = 'This record will be moved to deleted list.',
}) => {
  return (
    <div className="mx-4 mt-3 px-4 py-3 bg-red-50 border border-red-200 rounded-[4px] flex items-start gap-3 shrink-0">
      <svg
        className="w-5 h-5 text-red-500 shrink-0 mt-0.5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
        ></path>
      </svg>
      <div>
        <p className="text-sm font-semibold text-red-700">{title}</p>
        <p className="text-xs text-red-600 mt-0.5">{message}</p>
      </div>
    </div>
  )
}

export default DeleteConfirmSection

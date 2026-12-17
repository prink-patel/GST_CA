import React from 'react'

const PageHeader = ({
  title,
  showAddButton = true,
  addButtonLabel = 'Add',
  onAdd,
  isShowingDeleted = false,
  onToggleDeleted,
  deletedToggleLabels = { active: 'Active Records', deleted: 'Deleted Records' },
  searchValue = '',
  onSearchChange,
  searchPlaceholder = 'Search...',
  extraButtons = null,
}) => {
  const btnClass =
    'px-3.5 py-1 text-xs rounded-[3px] cursor-pointer font-medium inline-flex items-center gap-1.5 transition-all h-[28px] border shadow-sm'

  return (
    <div className="px-4 py-3 bg-white flex items-center justify-between shrink-0 border-b border-gray-200">
      <div className="flex items-center gap-3">
        <h3 className="text-[15px] font-semibold text-gray-800 tracking-tight whitespace-nowrap mr-2">
          {title}
        </h3>

        {showAddButton && !isShowingDeleted && (
          <button
            className={`${btnClass} bg-[#005fb8] text-white hover:bg-[#004a91] border-transparent`}
            onClick={onAdd}
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 4v16m8-8H4"
              ></path>
            </svg>
            {addButtonLabel}
          </button>
        )}

        {extraButtons}

        {onToggleDeleted && (
          <button
            className={`${btnClass} ${
              isShowingDeleted
                ? 'bg-blue-50 text-[#005fb8] border-blue-200 hover:bg-blue-100'
                : 'bg-white text-red-600 border-gray-300 hover:bg-red-50'
            }`}
            onClick={onToggleDeleted}
          >
            {isShowingDeleted ? (
              <>
                <svg
                  className="w-3.5 h-3.5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M10 19l-7-7m0 0l7-7m-7 7h18"
                  ></path>
                </svg>
                {deletedToggleLabels.active}
              </>
            ) : (
              <>
                <svg
                  className="w-3.5 h-3.5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  ></path>
                </svg>
                {deletedToggleLabels.deleted}
              </>
            )}
          </button>
        )}
      </div>

      <div className="flex items-center gap-3 relative">
        <svg
          className="w-3 h-3 absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <circle cx="11" cy="11" r="8"></circle>
          <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
        </svg>
        <input
          type="text"
          className="w-[220px] border border-gray-300 rounded-[3px] py-1.5 pr-2 pl-7 text-[13px] outline-none focus:border-[#005fb8] h-[28px]"
          placeholder={searchPlaceholder}
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>
    </div>
  )
}

export default PageHeader

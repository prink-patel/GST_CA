import React from 'react'

const DataGrid = ({
  columns = [],
  data = [],
  isLoading = false,
  loadingText = 'Loading...',
  error = null,
  onRetry,
  sortConfig = { key: null, direction: 'asc' },
  onSort,
  filters = {},
  onFilterChange,
  activeFilterBox = null,
  onToggleFilter,
  renderRow,
  emptyMessage = 'No records found.',
  emptyColSpan = 6,
}) => {
  return (
    <div className="overflow-y-auto flex-1 border-t border-gray-300">
      {isLoading ? (
        <div className="flex items-center justify-center h-32">
          <div className="text-sm text-gray-500 flex items-center gap-2">
            <svg
              className="animate-spin w-4 h-4 text-[#005fb8]"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              ></circle>
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8v8z"
              ></path>
            </svg>
            {loadingText}
          </div>
        </div>
      ) : error ? (
        <div className="flex items-center justify-center h-32">
          <div className="text-sm text-red-500 flex items-center gap-2">
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              ></path>
            </svg>
            {error}
            {onRetry && (
              <button
                className="ml-2 text-[#005fb8] underline text-xs"
                onClick={onRetry}
              >
                Retry
              </button>
            )}
          </div>
        </div>
      ) : (
        <table className="w-full border-collapse whitespace-nowrap">
          <thead>
            <tr>
              {columns.map((col) => (
                <th
                  key={col.id}
                  style={{
                    minWidth: col.minWidth,
                    width: col.width,
                  }}
                  className="sticky top-0 bg-[#f0f0f0] text-gray-800 text-xs font-semibold text-left border-b border-r border-gray-300 z-[5] align-top"
                >
                  <div
                    className={`px-3 py-2 flex items-center justify-between ${
                      col.center ? 'justify-center' : ''
                    } ${col.right ? 'justify-end' : ''}`}
                  >
                    <span
                      className="cursor-pointer flex-1 select-none"
                      onClick={() => onSort && onSort(col.id)}
                    >
                      {col.label}
                    </span>

                    {col.filter && (
                      <div className="flex items-center gap-1 text-gray-500">
                        <svg
                          className="w-3 h-3 cursor-pointer hover:text-[#005fb8] transition-colors"
                          onClick={() =>
                            onToggleFilter &&
                            onToggleFilter(
                              activeFilterBox === col.id ? null : col.id
                            )
                          }
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
                          ></path>
                        </svg>
                        <svg
                          className={`w-3 h-3 cursor-pointer hover:text-[#005fb8] transition-all ${
                            sortConfig.key === col.id
                              ? 'text-[#005fb8]'
                              : ''
                          } ${
                            sortConfig.key === col.id &&
                            sortConfig.direction === 'desc'
                              ? 'rotate-180'
                              : ''
                          }`}
                          onClick={() => onSort && onSort(col.id)}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M5 15l7-7 7 7"
                          ></path>
                        </svg>
                      </div>
                    )}
                  </div>

                  {activeFilterBox === col.id && col.filter && (
                    <div className="px-2 pb-2 block">
                      {col.isSelect ? (
                        <select
                          className="w-full border border-gray-300 rounded-[2px] px-1.5 py-[3px] text-[11px] outline-none h-[24px] focus:border-[#005fb8]"
                          value={filters[col.id] || ''}
                          onChange={(e) => {
                            onFilterChange &&
                              onFilterChange(col.id, e.target.value)
                            if (!e.target.value)
                              onToggleFilter && onToggleFilter(null)
                          }}
                        >
                          <option value="">All</option>
                          {(col.selectOptions || []).map((o) => (
                            <option key={o} value={o}>
                              {o}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          className="w-full border border-gray-300 rounded-[2px] px-1.5 py-[3px] text-[11px] outline-none h-[24px] focus:border-[#005fb8]"
                          placeholder="Filter..."
                          value={filters[col.id] || ''}
                          onChange={(e) =>
                            onFilterChange &&
                            onFilterChange(col.id, e.target.value)
                          }
                          onBlur={(e) => {
                            if (!e.target.value)
                              onToggleFilter && onToggleFilter(null)
                          }}
                        />
                      )}
                    </div>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.length > 0
              ? data.map((row, index) => renderRow(row, index))
              : !isLoading && (
                  <tr>
                    <td
                      colSpan={emptyColSpan}
                      className="p-8 text-center text-sm text-gray-400"
                    >
                      {emptyMessage}
                    </td>
                  </tr>
                )}
          </tbody>
        </table>
      )}
    </div>
  )
}

export default DataGrid

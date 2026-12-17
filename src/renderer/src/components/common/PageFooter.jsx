import React from 'react'

const PageFooter = ({ recordCount, children }) => {
  return (
    <div className="px-4 py-2 border-t border-gray-300 bg-[#fbfbfb] text-[11px] text-gray-500 flex justify-between items-center shrink-0">
      <span>Showing {recordCount} records</span>
      {children && <div>{children}</div>}
    </div>
  )
}

export default PageFooter

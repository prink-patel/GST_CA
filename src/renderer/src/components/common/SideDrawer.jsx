import React, { useState, useEffect } from 'react'

const SideDrawer = ({ isOpen, width = '560px', children }) => {
  const [shouldRender, setShouldRender] = useState(isOpen)

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true)
    } else {
      const timer = setTimeout(() => setShouldRender(false), 300)
      return () => clearTimeout(timer)
    }
  }, [isOpen])

  return (
    <>
      {/* Overlay Backdrop */}
      {shouldRender && (
        <div
          className="fixed inset-0 bg-black/0 z-10 transition-colors"
          style={{
            backgroundColor: isOpen ? 'rgba(0, 0, 0, 0.4)' : 'rgba(0, 0, 0, 0)',
            transitionDuration: '300ms',
            transitionTimingFunction: 'cubic-bezier(0.4, 0, 0.2, 1)',
            pointerEvents: isOpen ? 'auto' : 'none'
          }}
        />
      )}

      {/* Drawer Panel */}
      <div
        className="fixed top-0 right-0 h-full border-l border-gray-300 z-20 flex flex-col"
        style={{
          width,
          transform: `translateX(${isOpen ? '0%' : '100%'})`,
          transition: 'transform 300ms cubic-bezier(0.4, 0, 0.2, 1)',
          backgroundColor: '#fafafa',
          boxShadow: isOpen ? '-2px 0 12px rgba(0,0,0,0.15)' : 'none',
          transitionProperty: 'transform, box-shadow',
          visibility: shouldRender ? 'visible' : 'hidden'
        }}
      >
        {children}
      </div>
    </>
  )
}

export default SideDrawer

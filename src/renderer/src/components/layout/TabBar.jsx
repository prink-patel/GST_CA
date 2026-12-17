import React, { useState, useRef, useEffect } from 'react';
import { useUIStore } from '../../store/uiStore';
import ConfirmModal from '../common/ConfirmModal';

const TabBar = () => {
  const {
    tabs,
    activeTabId,
    setActiveTab,
    closeTab,
    addEmptyTab,
    isTabDirty,
    markTabClean
  } = useUIStore();

  const [confirmClose, setConfirmClose] = useState({
    isOpen: false,
    tabId: null,
    tabTitle: ''
  });

  const scrollContainerRef = useRef(null);

  const handleTabClose = (e, tab) => {
    e.stopPropagation();

    // Check if tab has unsaved changes
    if (isTabDirty(tab.id)) {
      setConfirmClose({
        isOpen: true,
        tabId: tab.id,
        tabTitle: tab.title
      });
    } else {
      closeTab(tab.id);
    }
  };

  const handleConfirmDiscard = () => {
    markTabClean(confirmClose.tabId);
    closeTab(confirmClose.tabId);
    setConfirmClose({ isOpen: false, tabId: null, tabTitle: '' });
  };

  const handleCancelClose = () => {
    setConfirmClose({ isOpen: false, tabId: null, tabTitle: '' });
  };

  // Use useEffect to add wheel event listener with passive: false
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const handleWheel = (e) => {
      e.preventDefault();
      container.scrollLeft += e.deltaY;
    };

    container.addEventListener('wheel', handleWheel, { passive: false });

    return () => {
      container.removeEventListener('wheel', handleWheel);
    };
  }, []);

  return (
    <>
      <style>
        {`
          .tab-scrollbar::-webkit-scrollbar {
            height: 3px;
          }

          .tab-scrollbar::-webkit-scrollbar-track {
            background: transparent;
          }

          .tab-scrollbar::-webkit-scrollbar-thumb {
            background: transparent;
            border-radius: 10px;
          }

          .tab-scrollbar {
            -ms-overflow-style: none;
            scrollbar-width: none;
          }
        `}
      </style>

      <div className="h-[34px] bg-[#f3f4f6] flex items-end px-2 border-b border-gray-300 shrink-0">
        {/* Scrollable Tabs Area */}
        <div
          ref={scrollContainerRef}
          className="flex-1 flex items-end overflow-x-auto tab-scrollbar"
        >
          {/* Tabs */}
          {tabs.map((tab) => {
            const isDirty = isTabDirty(tab.id);
            const isEmpty = tab.type === 'empty';

            return (
              <div
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`
                  h-[28px] border border-gray-300 border-b-0 rounded-t-md px-3 mr-1 flex items-center text-xs min-w-[120px] max-w-[200px] cursor-default relative shrink-0
                  ${activeTabId === tab.id
                    ? 'bg-white text-[#005fb8] font-medium h-[30px] border-b-2 border-b-white z-10 -mb-[1px] border-t-2 border-t-[#005fb8]'
                    : 'bg-gray-200 text-gray-600 hover:bg-gray-100'
                  }
                  ${isEmpty ? 'italic text-gray-400' : ''}
                `}
              >
                {/* Dashboard Icon */}
                {tab.id === 'dashboard' && (
                  <svg className={`w-3.5 h-3.5 mr-2 ${activeTabId === 'dashboard' ? 'text-[#005fb8]' : 'text-gray-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path>
                  </svg>
                )}

                {/* Dirty Indicator */}
                {isDirty && !isEmpty && (
                  <span className="w-1.5 h-1.5 rounded-full bg-orange-500 mr-1.5"></span>
                )}

                {/* Tab Title */}
                <span className="truncate">{tab.title}</span>

                {/* Close Button */}
                {tab.closable && (
                  <div
                    className="ml-auto w-4 h-4 flex items-center justify-center rounded-[3px] text-[14px] opacity-60 hover:bg-gray-300 hover:opacity-100 hover:text-red-500 cursor-pointer"
                    onClick={(e) => handleTabClose(e, tab)}
                  >
                    &times;
                  </div>
                )}
              </div>
            );
          })}

          {/* Add New Tab Button */}
          <div
            className="w-[28px] h-[26px] flex items-center justify-center rounded mb-[2px] cursor-pointer text-gray-600 hover:bg-gray-300 shrink-0 ml-1"
            title="New Tab"
            onClick={addEmptyTab}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path>
            </svg>
          </div>
        </div>

        {/* Universal Search - fixed right */}
        <div className="shrink-0 mb-1 pl-3 flex items-center">
          <div className="relative">
            <svg className="w-3 h-3 absolute left-1.5 top-1.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input
              type="text"
              className="w-[180px] border border-gray-300 rounded-[4px] py-[3px] pr-2 pl-[22px] text-[11px] outline-none bg-white focus:border-[#005fb8] transition-colors"
              placeholder="Universal Search..."
              maxLength="20"
            />
          </div>
        </div>
      </div>

      {/* Confirm Modal */}
      <ConfirmModal
        isOpen={confirmClose.isOpen}
        title="Unsaved Changes"
        message={`You have unsaved changes in "${confirmClose.tabTitle}". Discard changes?`}
        confirmText="Discard"
        cancelText="Cancel"
        variant="warning"
        onConfirm={handleConfirmDiscard}
        onCancel={handleCancelClose}
      />
    </>
  );
};

export default TabBar;

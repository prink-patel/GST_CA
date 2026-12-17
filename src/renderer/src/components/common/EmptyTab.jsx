import React from 'react';
import { useUIStore } from '../../store/uiStore';

const EmptyTab = () => {
  const addTab = useUIStore(state => state.addTab);

  const quickLinks = [
    { id: 'company-master', title: 'Company Master', icon: '🏢' },
    { id: 'item-group-master', title: 'Item Groups', icon: '📦' },
    { id: 'item-master', title: 'Item Master', icon: '📋' }
  ];

  return (
    <div className="flex-1 flex items-center justify-center bg-gradient-to-br from-gray-50 to-blue-50/30">
      <div className="text-center max-w-md px-8">
        {/* Icon */}
        <div className="mb-6">
          <svg className="w-24 h-24 mx-auto text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
          </svg>
        </div>

        {/* Heading */}
        <h2 className="text-2xl font-semibold text-gray-700 mb-3">
          No Module Selected
        </h2>

        {/* Description */}
        <p className="text-gray-500 mb-8 leading-relaxed">
          Choose a module from the sidebar menu or select a quick action below to get started
        </p>
        </div>
    </div>
  );
};

export default EmptyTab;

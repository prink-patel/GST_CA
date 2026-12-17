import React from 'react';
import { useUIStore } from '../../store/uiStore';
import { getComponent } from '../../config/componentRegistry';
import EmptyTab from '../common/EmptyTab';

const TabContent = () => {
  const { tabs, activeTabId } = useUIStore();

  return (
    <div className="flex-1 relative bg-white flex flex-col overflow-hidden">
      {tabs.map((tab) => {
        const isActive = tab.id === activeTabId;

        // Empty tab
        if (tab.type === 'empty') {
          return (
            <div
              key={tab.id}
              className={`flex-1 h-full w-full ${isActive ? 'flex flex-col' : 'hidden'}`}
            >
              <EmptyTab />
            </div>
          );
        }

        // Dashboard
        if (tab.id === 'dashboard') {
          return (
            <div
              key={tab.id}
              className={`flex-1 h-full w-full ${isActive ? 'flex flex-col' : 'hidden'}`}
            >
              <div className="flex-1 flex items-center justify-center flex-col text-gray-400 h-full bg-white">
                <svg className="w-20 h-20 mb-4 opacity-50 text-[#005fb8]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"></path>
                </svg>
                <h2 className="text-xl font-medium text-gray-600 mb-2">Welcome to TGGT Billing</h2>
                <p className="text-sm">Search for a module or open a menu item from the left to begin.</p>
              </div>
            </div>
          );
        }

        // Use componentId if available (for Ctrl+click tabs with unique ids),
        // otherwise fall back to tab.id itself
        const componentKey = tab.componentId || tab.id;
        const Component = getComponent(componentKey);

        if (Component) {
          return (
            <div
              key={tab.id}
              className={`flex-1 h-full w-full ${isActive ? 'flex flex-col' : 'hidden'}`}
            >
              <Component />
            </div>
          );
        }

        // Not found
        return (
          <div
            key={tab.id}
            className={`flex-1 h-full w-full ${isActive ? 'flex flex-col' : 'hidden'}`}
          >
            <div className="flex-1 flex items-center justify-center flex-col text-gray-400 h-full bg-slate-50">
              <h2 className="text-lg font-medium mb-4 text-[#005fb8]">{tab.title}</h2>
              <p className="text-sm text-gray-500">This module has not been built yet.</p>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default TabContent;

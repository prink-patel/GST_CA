import React, { useState, useMemo } from 'react';
import { useUIStore } from '../../store/uiStore';
import { MENU_STRUCTURE, getMenuIcons } from '../../config/menuStructure';

const Sidebar = () => {
  const { isSidebarCollapsed, toggleSidebar, activeTabId, tabs } = useUIStore();
  const { addTab } = useUIStore();
  const [expandedMenus, setExpandedMenus] = useState({ settings: true, inventory: true, transactions: true });
  const [sidebarSearch, setSidebarSearch] = useState('');

  const toggleAccordion = (menu) => {
    if (isSidebarCollapsed) toggleSidebar();
    setExpandedMenus(prev => ({ ...prev, [menu]: !prev[menu] }));
  };

  const handleMenuClick = (e, item) => {
    const isCtrl = e.ctrlKey || e.metaKey;

    if (isCtrl) {
      const uniqueId = `${item.id}-${Date.now()}`;
      addTab({
        id: uniqueId,
        componentId: item.id,
        title: item.tabTitle || item.label,
        route: item.route,
        forceNew: true
      });
    } else {
      addTab({
        id: item.id,
        componentId: item.id,
        title: item.tabTitle || item.label,
        route: item.route
      });
    }
  };

  const filteredMenu = useMemo(() => {
    if (!sidebarSearch.trim()) return MENU_STRUCTURE;
    const search = sidebarSearch.toLowerCase();
    return MENU_STRUCTURE.map(section => {
      const matchingChildren = section.children.filter(child =>
        child.label.toLowerCase().includes(search)
      );
      if (matchingChildren.length > 0) {
        return { ...section, children: matchingChildren };
      }
      return null;
    }).filter(Boolean);
  }, [sidebarSearch]);

  const effectiveExpandedMenus = useMemo(() => {
    if (sidebarSearch.trim()) {
      const expanded = {};
      filteredMenu.forEach(section => {
        expanded[section.id] = true;
      });
      return expanded;
    }
    return expandedMenus;
  }, [sidebarSearch, filteredMenu, expandedMenus]);

  const clearSearch = () => setSidebarSearch('');

  return (
    <aside className={`${isSidebarCollapsed ? 'w-[52px]' : 'w-[240px]'} bg-[#fafafa] border-r border-gray-200 flex flex-col transition-all duration-200 overflow-x-hidden shrink-0`}>

      <div className="p-2.5 flex items-center justify-between border-b border-gray-100 shrink-0">
        <span className={`font-bold text-[13px] text-gray-700 tracking-wide uppercase transition-opacity duration-200 ${isSidebarCollapsed ? 'opacity-0 hidden' : 'opacity-100'}`}>
          Menu
        </span>
        <div className="w-7 h-7 rounded flex items-center justify-center text-gray-600 hover:bg-gray-200 cursor-pointer" onClick={toggleSidebar}>
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"></path>
          </svg>
        </div>
      </div>

      {!isSidebarCollapsed && (
        <div className="px-2.5 py-2 border-b border-gray-100 shrink-0">
          <div className="relative">
            <svg className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input
              type="text"
              className="w-full border border-gray-300 rounded-[4px] py-1.5 pr-7 pl-8 text-[11px] outline-none bg-white focus:border-[#005fb8] transition-colors"
              placeholder="Search modules..."
              value={sidebarSearch}
              onChange={(e) => setSidebarSearch(e.target.value)}
            />
            {sidebarSearch && (
              <button onClick={clearSearch} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                </svg>
              </button>
            )}
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto pt-2 no-scrollbar">
        {filteredMenu.length === 0 && sidebarSearch ? (
          <div className="px-3 py-8 text-center text-xs text-gray-400">No modules found</div>
        ) : (
          filteredMenu.map(section => (
            <div key={section.id} className="font-medium">
              <div
                className="px-3 py-1.5 flex items-center text-[13px] text-gray-700 cursor-pointer hover:bg-gray-200 border-l-4 border-transparent"
                onClick={() => toggleAccordion(section.id)}
              >
                <div className={`w-7 flex justify-center shrink-0 ${section.color === 'blue' ? 'text-[#005fb8]' : 'text-gray-500'}`}>
                  {getMenuIcons(section.icon)}
                </div>
                <span className={`flex-1 ml-2 transition-opacity duration-200 ${isSidebarCollapsed ? 'opacity-0 hidden' : 'opacity-100'}`}>
                  {section.label}
                </span>
                {!isSidebarCollapsed && (
                  <svg
                    className={`w-3.5 h-3.5 text-gray-400 transition-transform duration-200 ${effectiveExpandedMenus[section.id] ? 'rotate-90' : ''}`}
                    fill="none" stroke="currentColor" viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path>
                  </svg>
                )}
              </div>

              {effectiveExpandedMenus[section.id] && !isSidebarCollapsed && (
                <div className="bg-gray-100 border-l-2 border-gray-300 ml-5 block">
                  {section.children.map(item => (
                    <div
                      key={item.id}
                      className="py-1.5 pl-6 pr-3 text-xs text-gray-600 block border-l-2 border-transparent cursor-pointer hover:text-[#005fb8] hover:bg-gray-200 hover:border-[#005fb8]"
                      onClick={(e) => handleMenuClick(e, item)}
                    >
                      {item.label}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </aside>
  );
};

export default Sidebar;

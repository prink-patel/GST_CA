import { create } from 'zustand'

export const useUIStore = create((set, get) => ({
  isSidebarCollapsed: false,
  toggleSidebar: () => set((state) => ({ isSidebarCollapsed: !state.isSidebarCollapsed })),

  tabs: [{ id: 'dashboard', title: 'Dashboard', closable: false, route: '/dashboard' }],
  activeTabId: 'dashboard',
  emptyTabCounter: 0,

  setActiveTab: (id) => set({ activeTabId: id }),

  addTab: (tab) =>
    set((state) => {
      // FIRST: Check if this component already exists in ANY tab (for both single and ctrl+click)
      const existingTabWithSameComponent = state.tabs.find(
        (t) =>
          t.componentId === tab.componentId ||
          t.id === tab.id ||
          (t.componentId && t.componentId === tab.id) ||
          (tab.componentId && t.id === tab.componentId)
      )

      if (existingTabWithSameComponent) {
        // Component already open - just switch to it
        return { ...state, activeTabId: existingTabWithSameComponent.id }
      }

      // forceNew: create a new tab (Ctrl+click)
      if (tab.forceNew) {
        return {
          ...state,
          tabs: [...state.tabs, { ...tab, closable: true }],
          activeTabId: tab.id
        }
      }

      // Get the current active tab
      const activeTab = state.tabs.find((t) => t.id === state.activeTabId)

      // If active tab is closable (empty tab or any regular tab) -> replace it
      if (activeTab && activeTab.closable) {
        return {
          ...state,
          tabs: state.tabs.map((t) =>
            t.id === state.activeTabId ? { ...tab, closable: true } : t
          ),
          activeTabId: tab.id
        }
      }

      // Active tab is dashboard or non-closable -> append new tab
      return {
        ...state,
        tabs: [...state.tabs, { ...tab, closable: true }],
        activeTabId: tab.id
      }
    }),

  addEmptyTab: () =>
    set((state) => {
      const id = `empty-${state.emptyTabCounter + 1}`
      const tab = { id, title: 'New Tab', type: 'empty', closable: true }
      return {
        tabs: [...state.tabs, tab],
        activeTabId: id,
        emptyTabCounter: state.emptyTabCounter + 1
      }
    }),

  replaceTab: (oldId, newTab) =>
    set((state) => ({
      tabs: state.tabs.map((t) => (t.id === oldId ? { ...newTab, closable: true } : t)),
      activeTabId: newTab.id
    })),

  closeTab: (id) =>
    set((state) => {
      const newTabs = state.tabs.filter((t) => t.id !== id)
      let newActiveId = state.activeTabId

      if (state.activeTabId === id) {
        const closedTabIndex = state.tabs.findIndex((t) => t.id === id)
        if (closedTabIndex > 0) {
          newActiveId = state.tabs[closedTabIndex - 1].id
        } else {
          newActiveId = 'dashboard'
        }
      }

      const newTabsWithChanges = state.tabsWithChanges.filter((tabId) => tabId !== id)

      return {
        tabs: newTabs,
        activeTabId: newActiveId,
        tabsWithChanges: newTabsWithChanges
      }
    }),

  tabsWithChanges: [],

  markTabDirty: (tabId) =>
    set((state) => {
      if (!state.tabsWithChanges.includes(tabId)) {
        return { tabsWithChanges: [...state.tabsWithChanges, tabId] }
      }
      return state
    }),

  markTabClean: (tabId) =>
    set((state) => ({
      tabsWithChanges: state.tabsWithChanges.filter((id) => id !== tabId)
    })),

  isTabDirty: (tabId) => {
    const state = get()
    return state.tabsWithChanges.includes(tabId)
  }
}))

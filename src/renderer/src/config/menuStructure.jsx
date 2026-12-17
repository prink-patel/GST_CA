import React from 'react'

export const MENU_STRUCTURE = [
  {
    id: 'inventory',
    label: 'Inventory',
    icon: 'box',
    color: 'blue',
    children: [
      {
        id: 'item-group-master',
        label: 'Item Groups',
        tabTitle: 'Item Group',
        route: '/items/groups'
      },
      {
        id: 'item-master',
        label: 'Item Master',
        tabTitle: 'Item Master',
        route: '/items'
      },
      {
        id: 'unit-master',
        label: 'Unit Master (UQC)',
        tabTitle: 'Unit Master',
        route: '/items/units'
      },
      {
        id: 'stock-summary',
        label: 'Stock Summary',
        tabTitle: 'Stock Summary',
        route: '/items/stock'
      }
    ]
  },
  {
    id: 'accounts',
    label: 'Accounts',
    icon: 'ledger',
    color: 'blue',
    children: [
      {
        id: 'ledger-group-master',
        label: 'Ledger Groups',
        tabTitle: 'Ledger Group Master',
        route: '/ledgers/groups'
      },
      {
        id: 'ledger-master',
        label: 'Ledger Master',
        tabTitle: 'Ledger Master',
        route: '/ledgers'
      }
    ]
  },
  {
    id: 'transactions',
    label: 'Transactions',
    icon: 'receipt',
    color: 'blue',
    children: [
      {
        id: 'purchase-master',
        label: 'Purchase Master',
        tabTitle: 'Purchase Master',
        route: '/transactions/purchase'
      },
      {
        id: 'purchase-return',
        label: 'Purchase Return',
        tabTitle: 'Purchase Return',
        route: '/transactions/purchase-return'
      },
      {
        id: 'sales-master',
        label: 'Sales Master',
        tabTitle: 'Sales Master',
        route: '/transactions/sales'
      },
      {
        id: 'sales-return',
        label: 'Sales Return',
        tabTitle: 'Sales Return',
        route: '/transactions/sales-return'
      },
      {
        id: 'payment',
        label: 'Payment',
        tabTitle: 'Payment',
        route: '/transactions/payment'
      },
      {
        id: 'receipt',
        label: 'Receipt',
        tabTitle: 'Receipt',
        route: '/transactions/receipt'
      },
      {
        id: 'expense-master',
        label: 'Expense Master',
        tabTitle: 'Expense Master',
        route: '/transactions/expense'
      }
    ]
  },
  {
    id: 'reports',
    label: 'Reports & CA Advisor',
    icon: 'receipt',
    color: 'blue',
    children: [
      {
        id: 'business-analytics',
        label: 'Sales, Profit & CA Advisor',
        tabTitle: 'CA Analytics',
        route: '/reports/analytics'
      }
    ]
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: 'settings',
    color: 'gray',
    children: [
      {
        id: 'app-settings',
        label: 'Settings',
        tabTitle: 'Settings',
        route: '/settings'
      }
    ]
  },
]

export const getMenuIcons = (iconName) => {
  const icons = {
    settings: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
      </svg>
    ),
    ledger: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path>
      </svg>
    ),
    box: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"></path>
      </svg>
    ),
    receipt: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z"></path>
      </svg>
    )
  }
  return icons[iconName] || null
}

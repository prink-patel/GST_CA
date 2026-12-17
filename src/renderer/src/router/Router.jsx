// import React, { useEffect } from 'react'
// import {
//   Routes,
//   Route,
//   useLocation,
//   useNavigate,
//   useParams,
//   useSearchParams,
// } from 'react-router-dom'
// import Layout from '../components/layout/Layout'
// import { useUIStore } from '../store/uiStore'

// // Route wrapper components that handle tab operations
// const TabRoute = ({ tabId, title }) => {
//   const { addTab, setActiveTab } = useUIStore()
//   const location = useLocation()
//   const params = useParams()
//   const [searchParams] = useSearchParams()

//   useEffect(() => {
//     const tab = {
//       id: tabId,
//       title,
//       route: location.pathname,
//       params,
//       searchParams: Object.fromEntries(searchParams),
//     }

//     addTab(tab)
//     setActiveTab(tabId)
//   }, [tabId, title, location.pathname, addTab, setActiveTab, params, searchParams])

//   return null
// }

// // Specific route components
// const CompanyMasterRoute = () => {
//   const params = useParams()
//   const [searchParams] = useSearchParams()
//   const mode = params.id ? 'edit' : searchParams.get('mode') === 'add' ? 'add' : 'list'

//   return (
//     <TabRoute
//       tabId="company-master"
//       title={`Company ${mode === 'edit' ? 'Edit' : mode === 'add' ? 'Add' : 'Master'}`}
//     />
//   )
// }

// const ItemMasterRoute = () => {
//   const params = useParams()
//   const [searchParams] = useSearchParams()
//   const mode = params.id ? 'edit' : searchParams.get('mode') === 'add' ? 'add' : 'list'

//   return (
//     <TabRoute
//       tabId="item-master"
//       title={`Item ${mode === 'edit' ? 'Edit' : mode === 'add' ? 'Add' : 'Master'}`}
//     />
//   )
// }

// const ItemGroupMasterRoute = () => {
//   const params = useParams()
//   const [searchParams] = useSearchParams()
//   const mode = params.id ? 'edit' : searchParams.get('mode') === 'add' ? 'add' : 'list'

//   return (
//     <TabRoute
//       tabId="item-group-master"
//       title={`Item Group ${mode === 'edit' ? 'Edit' : mode === 'add' ? 'Add' : ''}`}
//     />
//   )
// }

// const LedgerGroupMasterRoute = () => {
//   const params = useParams()
//   const [searchParams] = useSearchParams()
//   const mode = params.id ? 'edit' : searchParams.get('mode') === 'add' ? 'add' : 'list'

//   return (
//     <TabRoute
//       tabId="ledger-group-master"
//       title={`Ledger Group ${mode === 'edit' ? 'Edit' : mode === 'add' ? 'Add' : 'Master'}`}
//     />
//   )
// }

// const LedgerMasterRoute = () => {
//   const params = useParams()
//   const [searchParams] = useSearchParams()
//   const mode = params.id ? 'edit' : searchParams.get('mode') === 'add' ? 'add' : 'list'

//   return (
//     <TabRoute
//       tabId="ledger-master"
//       title={`Ledger ${mode === 'edit' ? 'Edit' : mode === 'add' ? 'Add' : 'Master'}`}
//     />
//   )
// }

// const PurchaseRoute = () => {
//   const params = useParams()
//   const mode = params.id ? 'edit' : 'add'

//   return (
//     <TabRoute
//       tabId="purchase-master"
//       title={`Purchase ${mode === 'edit' ? 'Edit' : 'Master'}`}
//     />
//   )
// }

// const PurchaseReturnRoute = () => {
//   const params = useParams()
//   const mode = params.id ? 'edit' : 'add'

//   return (
//     <TabRoute
//       tabId="purchase-return"
//       title={`Purchase Return ${mode === 'edit' ? 'Edit' : ''}`}
//     />
//   )
// }

// const SalesRoute = () => {
//   const params = useParams()
//   const mode = params.id ? 'edit' : 'add'

//   return (
//     <TabRoute
//       tabId="sales-master"
//       title={`Sales ${mode === 'edit' ? 'Edit' : 'Master'}`}
//     />
//   )
// }

// const SalesReturnRoute = () => {
//   const params = useParams()
//   const mode = params.id ? 'edit' : 'add'

//   return (
//     <TabRoute
//       tabId="sales-return"
//       title={`Sales Return ${mode === 'edit' ? 'Edit' : ''}`}
//     />
//   )
// }

// const PaymentRoute = () => {
//   const params = useParams()
//   const mode = params.id ? 'edit' : 'add'

//   return (
//     <TabRoute
//       tabId="payment"
//       title={`Payment ${mode === 'edit' ? 'Edit' : 'Receipt'}`}
//     />
//   )
// }

// // URL Synchronizer - keeps URL in sync with active tab
// const URLSynchronizer = () => {
//   const { activeTabId, tabs } = useUIStore()
//   const navigate = useNavigate()
//   const location = useLocation()

//   useEffect(() => {
//     const activeTab = tabs.find((tab) => tab.id === activeTabId)

//     if (activeTab && activeTab.route && activeTab.route !== location.pathname) {
//       navigate(activeTab.route, { replace: true })
//     } else if (activeTabId === 'dashboard' && location.pathname !== '/dashboard') {
//       navigate('/dashboard', { replace: true })
//     }
//   }, [activeTabId, tabs, navigate, location.pathname])

//   return null
// }

// // Main Router Component
// const Router = () => {
//   return (
//     <Routes>
//       <Route path="/" element={<Layout />}>
//         {/* Dashboard */}
//         <Route index element={<URLSynchronizer />} />
//         <Route path="dashboard" element={<URLSynchronizer />} />

//         {/* Companies */}
//         <Route path="companies" element={<CompanyMasterRoute />} />
//         <Route path="companies/add" element={<CompanyMasterRoute />} />
//         <Route path="companies/edit/:id" element={<CompanyMasterRoute />} />

//         {/* Items */}
//         <Route path="items" element={<ItemMasterRoute />} />
//         <Route path="items/add" element={<ItemMasterRoute />} />
//         <Route path="items/edit/:id" element={<ItemMasterRoute />} />

//         {/* Item Groups */}
//         <Route path="items/groups" element={<ItemGroupMasterRoute />} />
//         <Route path="items/groups/add" element={<ItemGroupMasterRoute />} />
//         <Route path="items/groups/edit/:id" element={<ItemGroupMasterRoute />} />

//         {/* Ledger Groups */}
//         <Route path="ledgers/groups" element={<LedgerGroupMasterRoute />} />
//         <Route path="ledgers/groups/add" element={<LedgerGroupMasterRoute />} />
//         <Route path="ledgers/groups/edit/:id" element={<LedgerGroupMasterRoute />} />

//         {/* Ledgers */}
//         <Route path="ledgers" element={<LedgerMasterRoute />} />
//         <Route path="ledgers/add" element={<LedgerMasterRoute />} />
//         <Route path="ledgers/edit/:id" element={<LedgerMasterRoute />} />

//         {/* Purchase */}
//         <Route path="transactions/purchase" element={<PurchaseRoute />} />
//         <Route path="transactions/purchase/add" element={<PurchaseRoute />} />
//         <Route path="transactions/purchase/edit/:id" element={<PurchaseRoute />} />

//         {/* Purchase Return */}
//         <Route path="transactions/purchase-return" element={<PurchaseReturnRoute />} />
//         <Route path="transactions/purchase-return/add" element={<PurchaseReturnRoute />} />
//         <Route path="transactions/purchase-return/edit/:id" element={<PurchaseReturnRoute />} />

//         {/* Sales */}
//         <Route path="transactions/sales" element={<SalesRoute />} />
//         <Route path="transactions/sales/add" element={<SalesRoute />} />
//         <Route path="transactions/sales/edit/:id" element={<SalesRoute />} />

//         {/* Sales Return */}
//         <Route path="transactions/sales-return" element={<SalesReturnRoute />} />
//         <Route path="transactions/sales-return/add" element={<SalesReturnRoute />} />
//         <Route path="transactions/sales-return/edit/:id" element={<SalesReturnRoute />} />

//         {/* Payment */}
//         <Route path="transactions/payment" element={<PaymentRoute />} />
//         <Route path="transactions/payment/add" element={<PaymentRoute />} />
//         <Route path="transactions/payment/edit/:id" element={<PaymentRoute />} />

//         {/* Settings */}
//         <Route path="settings" element={<URLSynchronizer />} />

//         {/* Fallback route */}
//         <Route path="*" element={<URLSynchronizer />} />
//       </Route>
//     </Routes>
//   )
// }

// export default Router



import { useEffect } from 'react'
import {
    Navigate,
    Route,
    Routes,
    useLocation,
    useNavigate,
    useParams,
    useSearchParams,
} from 'react-router-dom'
import Layout from '../components/layout/Layout'
import AuthPage from '../pages/auth/AuthPage'
import { useAuthStore } from '../store/authStore'
import { useUIStore } from '../store/uiStore'

// Protected Route wrapper
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuthStore()
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <svg className="animate-spin h-8 w-8 mx-auto text-[#005fb8]" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <p className="mt-2 text-gray-500 text-sm">Loading...</p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth" state={{ from: location }} replace />
  }

  return children
}

const TabRoute = ({ tabId, title }) => {
  const { addTab, setActiveTab } = useUIStore()
  const location = useLocation()
  const params = useParams()
  const [searchParams] = useSearchParams()

  useEffect(() => {
    const tab = {
      id: tabId,
      title,
      route: location.pathname,
      params,
      searchParams: Object.fromEntries(searchParams),
    }
    addTab(tab)
    setActiveTab(tabId)
  }, [tabId, title, location.pathname, addTab, setActiveTab, params, searchParams])

  return null
}

const CompanyMasterRoute = () => {
  const params = useParams()
  const [searchParams] = useSearchParams()
  const mode = params.id ? 'edit' : searchParams.get('mode') === 'add' ? 'add' : 'list'
  return (
    <TabRoute
      tabId="company-master"
      title={`Company ${mode === 'edit' ? 'Edit' : mode === 'add' ? 'Add' : 'Master'}`}
    />
  )
}

const ItemMasterRoute = () => {
  const params = useParams()
  const [searchParams] = useSearchParams()
  const mode = params.id ? 'edit' : searchParams.get('mode') === 'add' ? 'add' : 'list'
  return (
    <TabRoute
      tabId="item-master"
      title={`Item ${mode === 'edit' ? 'Edit' : mode === 'add' ? 'Add' : 'Master'}`}
    />
  )
}

const ItemGroupMasterRoute = () => {
  const params = useParams()
  const [searchParams] = useSearchParams()
  const mode = params.id ? 'edit' : searchParams.get('mode') === 'add' ? 'add' : 'list'
  return (
    <TabRoute
      tabId="item-group-master"
      title={`Item Group ${mode === 'edit' ? 'Edit' : mode === 'add' ? 'Add' : ''}`}
    />
  )
}

const LedgerGroupMasterRoute = () => {
  const params = useParams()
  const [searchParams] = useSearchParams()
  const mode = params.id ? 'edit' : searchParams.get('mode') === 'add' ? 'add' : 'list'
  return (
    <TabRoute
      tabId="ledger-group-master"
      title={`Ledger Group ${mode === 'edit' ? 'Edit' : mode === 'add' ? 'Add' : 'Master'}`}
    />
  )
}

const LedgerMasterRoute = () => {
  const params = useParams()
  const [searchParams] = useSearchParams()
  const mode = params.id ? 'edit' : searchParams.get('mode') === 'add' ? 'add' : 'list'
  return (
    <TabRoute
      tabId="ledger-master"
      title={`Ledger ${mode === 'edit' ? 'Edit' : mode === 'add' ? 'Add' : 'Master'}`}
    />
  )
}

const PurchaseRoute = () => {
  const params = useParams()
  const mode = params.id ? 'edit' : 'add'
  return (
    <TabRoute
      tabId="purchase-master"
      title={`Purchase ${mode === 'edit' ? 'Edit' : 'Master'}`}
    />
  )
}

const PurchaseReturnRoute = () => {
  const params = useParams()
  const mode = params.id ? 'edit' : 'add'
  return (
    <TabRoute
      tabId="purchase-return"
      title={`Purchase Return ${mode === 'edit' ? 'Edit' : ''}`}
    />
  )
}

const SalesRoute = () => {
  const params = useParams()
  const mode = params.id ? 'edit' : 'add'
  return (
    <TabRoute
      tabId="sales-master"
      title={`Sales ${mode === 'edit' ? 'Edit' : 'Master'}`}
    />
  )
}

const SalesReturnRoute = () => {
  const params = useParams()
  const mode = params.id ? 'edit' : 'add'
  return (
    <TabRoute
      tabId="sales-return"
      title={`Sales Return ${mode === 'edit' ? 'Edit' : ''}`}
    />
  )
}

// ADD THESE 2 NEW ROUTE COMPONENTS
const PaymentRoute = () => {
  const params = useParams()
  const mode = params.id ? 'edit' : 'add'
  return (
    <TabRoute
      tabId="payment"
      title={`Payment ${mode === 'edit' ? 'Edit' : ''}`}
    />
  )
}

const ReceiptRoute = () => {
  const params = useParams()
  const mode = params.id ? 'edit' : 'add'
  return (
    <TabRoute
      tabId="receipt"
      title={`Receipt ${mode === 'edit' ? 'Edit' : ''}`}
    />
  )
}

const URLSynchronizer = () => {
  const { activeTabId, tabs } = useUIStore()
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    const activeTab = tabs.find((tab) => tab.id === activeTabId)
    if (activeTab && activeTab.route && activeTab.route !== location.pathname) {
      navigate(activeTab.route, { replace: true })
    } else if (activeTabId === 'dashboard' && location.pathname !== '/dashboard') {
      navigate('/dashboard', { replace: true })
    }
  }, [activeTabId, tabs, navigate, location.pathname])

  return null
}

const ExpenseRoute = () => (
  <TabRoute tabId="expense-master" title="Expense Master" />
)


const Router = () => {
  return (
    <Routes>
      {/* Auth Route - Public */}
      <Route path="/auth" element={<AuthPage />} />

      {/* Protected Routes */}
      <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        {/* Dashboard */}
        <Route index element={<URLSynchronizer />} />
        <Route path="dashboard" element={<URLSynchronizer />} />

        {/* Companies */}
        <Route path="companies" element={<CompanyMasterRoute />} />
        <Route path="companies/add" element={<CompanyMasterRoute />} />
        <Route path="companies/edit/:id" element={<CompanyMasterRoute />} />

        {/* Items */}
        <Route path="items" element={<ItemMasterRoute />} />
        <Route path="items/add" element={<ItemMasterRoute />} />
        <Route path="items/edit/:id" element={<ItemMasterRoute />} />

        {/* Item Groups */}
        <Route path="items/groups" element={<ItemGroupMasterRoute />} />
        <Route path="items/groups/add" element={<ItemGroupMasterRoute />} />
        <Route path="items/groups/edit/:id" element={<ItemGroupMasterRoute />} />

        {/* Ledger Groups */}
        <Route path="ledgers/groups" element={<LedgerGroupMasterRoute />} />
        <Route path="ledgers/groups/add" element={<LedgerGroupMasterRoute />} />
        <Route path="ledgers/groups/edit/:id" element={<LedgerGroupMasterRoute />} />

        {/* Ledgers */}
        <Route path="ledgers" element={<LedgerMasterRoute />} />
        <Route path="ledgers/add" element={<LedgerMasterRoute />} />
        <Route path="ledgers/edit/:id" element={<LedgerMasterRoute />} />

        {/* Purchase */}
        <Route path="transactions/purchase" element={<PurchaseRoute />} />
        <Route path="transactions/purchase/add" element={<PurchaseRoute />} />
        <Route path="transactions/purchase/edit/:id" element={<PurchaseRoute />} />

        {/* Purchase Return */}
        <Route path="transactions/purchase-return" element={<PurchaseReturnRoute />} />
        <Route path="transactions/purchase-return/add" element={<PurchaseReturnRoute />} />
        <Route path="transactions/purchase-return/edit/:id" element={<PurchaseReturnRoute />} />

        {/* Sales */}
        <Route path="transactions/sales" element={<SalesRoute />} />
        <Route path="transactions/sales/add" element={<SalesRoute />} />
        <Route path="transactions/sales/edit/:id" element={<SalesRoute />} />

        {/* Sales Return */}
        <Route path="transactions/sales-return" element={<SalesReturnRoute />} />
        <Route path="transactions/sales-return/add" element={<SalesReturnRoute />} />
        <Route path="transactions/sales-return/edit/:id" element={<SalesReturnRoute />} />

        {/* Payment - ADD THESE */}
        <Route path="transactions/payment" element={<PaymentRoute />} />
        <Route path="transactions/payment/add" element={<PaymentRoute />} />
        <Route path="transactions/payment/edit/:id" element={<PaymentRoute />} />

        {/* Receipt - ADD THESE */}
        <Route path="transactions/receipt" element={<ReceiptRoute />} />
        <Route path="transactions/receipt/add" element={<ReceiptRoute />} />
        <Route path="transactions/receipt/edit/:id" element={<ReceiptRoute />} />

        {/* Expense */}
        <Route path="transactions/expense" element={<ExpenseRoute />} />

        {/* Settings */}
        <Route path="settings" element={<URLSynchronizer />} />

        {/* Fallback */}
        <Route path="*" element={<URLSynchronizer />} />
      </Route>
    </Routes>
  )
}

export default Router

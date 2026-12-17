// import CompanyMaster from '../pages/companies/CompanyMaster'
// import ItemsGroupMaster from '../pages/items/ItemsGroupMaster'
// import ItemsMaster from '../pages/items/ItemsMaster'
// import LedgersGroupMaster from '../pages/ledgers/LedgersGroupMaster'
// import LedgersMaster from '../pages/ledgers/LedgersMaster'
// import PurchaseMaster from '../pages/transactions/PurchaseMaster'
// import Settings from '../pages/settings/Settings'
// import PurchaseReturn from '../pages/transactions/PurchaseReturn'
// import SalesMaster from '../pages/transactions/SalesMaster'
// import SalesReturn from '../pages/transactions/SalesReturn'

// export const COMPONENT_REGISTRY = {
//   'company-master': CompanyMaster,
//   'item-group-master': ItemsGroupMaster,
//   'item-master': ItemsMaster,
//   'ledger-group-master': LedgersGroupMaster,
//   'ledger-master': LedgersMaster,
//   'purchase-master': PurchaseMaster,
//   'app-settings': Settings,
//   'purchase-return': PurchaseReturn,
//   'sales-master': SalesMaster,
//   'sales-return': SalesReturn
// }

// export const getComponent = (tabId) => {
//   return COMPONENT_REGISTRY[tabId] || null
// }




import CompanyMaster from '../pages/companies/CompanyMaster'
import ItemsGroupMaster from '../pages/items/ItemsGroupMaster'
import ItemsMaster from '../pages/items/ItemsMaster'
import UnitMaster from '../pages/items/UnitMaster'
import StockSummary from '../pages/items/StockSummary'
import LedgersGroupMaster from '../pages/ledgers/LedgersGroupMaster'
import LedgersMaster from '../pages/ledgers/LedgersMaster'
import PurchaseMaster from '../pages/transactions/PurchaseMaster'
import Settings from '../pages/settings/Settings'
import PurchaseReturn from '../pages/transactions/PurchaseReturn'
import SalesMaster from '../pages/transactions/SalesMaster'
import SalesReturn from '../pages/transactions/SalesReturn'
import Payment from '../pages/transactions/Payment'
import Receipt from '../pages/transactions/Receipt'
import ExpenseMaster from '../pages/transactions/ExpenseMaster'
import BusinessAnalytics from '../pages/reports/BusinessAnalytics'

export const COMPONENT_REGISTRY = {
  'company-master': CompanyMaster,
  'item-group-master': ItemsGroupMaster,
  'item-master': ItemsMaster,
  'unit-master': UnitMaster,
  'stock-summary': StockSummary,
  'ledger-group-master': LedgersGroupMaster,
  'ledger-master': LedgersMaster,
  'purchase-master': PurchaseMaster,
  'app-settings': Settings,
  'purchase-return': PurchaseReturn,
  'sales-master': SalesMaster,
  'sales-return': SalesReturn,
  'payment': Payment,
  'receipt': Receipt,
  'expense-master': ExpenseMaster,
  'business-analytics': BusinessAnalytics,
}

export const getComponent = (tabId) => {
  return COMPONENT_REGISTRY[tabId] || null
}
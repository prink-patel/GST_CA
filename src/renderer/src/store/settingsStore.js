// import { create } from 'zustand'
// import { persist } from 'zustand/middleware'

// const DEFAULT_CONFIG = {
//   showSku: true,
//   showBatch: true,
//   showExpiry: true,
//   showRemark: true,
//   allowNegativeStock: false,
//   negativeStockWarning: false,
//   mergeSimilarItems: true,
//   autoOpenItemDetails: true,
//   debitNotePrefix: 'DN-',
//   inwardPrefix: 'P-',
// }

// export const useSettingsStore = create(
//   persist(
//     (set, get) => ({
//       config: { ...DEFAULT_CONFIG },

//       toggle: (key) =>
//         set((state) => ({
//           config: { ...state.config, [key]: !state.config[key] }
//         })),

//       setConfig: (key, value) =>
//         set((state) => ({
//           config: { ...state.config, [key]: value }
//         })),

//       getPurchaseConfig: () => {
//         const c = get().config
//         return {
//           sku: c.showSku,
//           batch: c.showBatch,
//           expiry: c.showExpiry,
//           remark: c.showRemark,
//           negStock: c.allowNegativeStock,
//           negStockWarn: c.negativeStockWarning,
//           merge: c.mergeSimilarItems,
//           autoOpen: c.autoOpenItemDetails,
//           roundOff: true
//         }
//       }
//     }),
//     {
//       name: 'gst-settings'
//     }
//   )
// )

// // src/renderer/src/store/settingsStore.js

// import { create } from 'zustand'
// import { persist } from 'zustand/middleware'
// import { getSettings as fetchSettingsApi, saveSettings as saveSettingsApi } from '../services/settingsApi'

// const DEFAULT_CONFIG = {
//   showSku: true,
//   showBatch: true,
//   showExpiry: true,
//   showRemark: true,
//   allowNegativeStock: false,
//   negativeStockWarning: false,
//   mergeSimilarItems: true,
//   autoOpenItemDetails: true,
//   debitNotePrefix: 'DN-',
//   inwardPrefix: 'P-',
//   inwardStartSeq: '1001',
// }

// export const useSettingsStore = create(
//   persist(
//     (set, get) => ({
//       config: { ...DEFAULT_CONFIG },
//       _companyId: null,
//       _loading: false,

//       toggle: (key) => {
//         set((state) => ({
//           config: { ...state.config, [key]: !state.config[key] }
//         }))
//         // Persist to API
//         const s = get()
//         if (s._companyId) {
//           saveSettingsApi(s._companyId, { [key]: !get().config[key] === undefined ? get().config[key] : get().config[key] }).catch(() => {})
//         }
//       },

//       setConfig: (key, value) => {
//         set((state) => ({
//           config: { ...state.config, [key]: value }
//         }))
//         // Persist to API
//         const s = get()
//         if (s._companyId) {
//           saveSettingsApi(s._companyId, { [key]: value }).catch(() => {})
//         }
//       },

//       // Bulk update config and persist
//       setBulkConfig: (updates) => {
//         set((state) => ({
//           config: { ...state.config, ...updates }
//         }))
//         const s = get()
//         if (s._companyId) {
//           saveSettingsApi(s._companyId, updates).catch(() => {})
//         }
//       },

//       // Load settings from API for a company
//       loadFromApi: async (companyId) => {
//         if (!companyId) return
//         set({ _loading: true, _companyId: companyId })
//         try {
//           const apiConfig = await fetchSettingsApi(companyId)
//           // Merge with defaults (API may not have all keys)
//           set((state) => ({
//             config: { ...DEFAULT_CONFIG, ...state.config, ...apiConfig },
//             _loading: false,
//           }))
//         } catch {
//           // If API fails, keep local/persisted config
//           set({ _loading: false })
//         }
//       },

//       // Save all current settings to API
//       saveToApi: async (companyId) => {
//         const cid = companyId || get()._companyId
//         if (!cid) return
//         try {
//           await saveSettingsApi(cid, get().config)
//         } catch {
//           // silent fail
//         }
//       },

//       setCompanyId: (companyId) => set({ _companyId: companyId }),

//       getPurchaseConfig: () => {
//         const c = get().config
//         return {
//           sku: c.showSku,
//           batch: c.showBatch,
//           expiry: c.showExpiry,
//           remark: c.showRemark,
//           negStock: c.allowNegativeStock,
//           negStockWarn: c.negativeStockWarning,
//           merge: c.mergeSimilarItems,
//           autoOpen: c.autoOpenItemDetails,
//           roundOff: true
//         }
//       }
//     }),
//     {
//       name: 'gst-settings'
//     }
//   )
// )

// // src/renderer/src/store/settingsStore.js

// import { create } from 'zustand'
// import { persist } from 'zustand/middleware'
// import {
//   getSettings as fetchSettingsApi,
//   saveSettings as saveSettingsApi
// } from '../services/settingsApi'

// const DEFAULT_CONFIG = {
//   showSku: true,
//   showBatch: true,
//   showExpiry: true,
//   showRemark: true,
//   allowNegativeStock: false,
//   negativeStockWarning: false,
//   mergeSimilarItems: true,
//   autoOpenItemDetails: true,
//   debitNotePrefix: 'DN-',
//   inwardPrefix: 'P-',
//   inwardStartSeq: '1001'
// }

// export const useSettingsStore = create(
//   persist(
//     (set, get) => ({
//       config: { ...DEFAULT_CONFIG },
//       _companyId: null,
//       _loading: false,

//       toggle: (key) => {
//         const currentVal = get().config[key]
//         const newVal = !currentVal
//         set((state) => ({
//           config: { ...state.config, [key]: newVal }
//         }))
//         // Persist to API
//         const cid = get()._companyId
//         if (cid) {
//           saveSettingsApi(cid, { [key]: newVal }).catch(() => {})
//         }
//       },

//       setConfig: (key, value) => {
//         set((state) => ({
//           config: { ...state.config, [key]: value }
//         }))
//         // Persist to API
//         const cid = get()._companyId
//         if (cid) {
//           saveSettingsApi(cid, { [key]: value }).catch(() => {})
//         }
//       },

//       setBulkConfig: (updates) => {
//         set((state) => ({
//           config: { ...state.config, ...updates }
//         }))
//         const cid = get()._companyId
//         if (cid) {
//           saveSettingsApi(cid, updates).catch(() => {})
//         }
//       },

//       loadFromApi: async (companyId) => {
//         if (!companyId) return
//         set({ _loading: true, _companyId: companyId })
//         try {
//           const apiConfig = await fetchSettingsApi(companyId)
//           set((state) => ({
//             config: { ...DEFAULT_CONFIG, ...apiConfig },
//             _loading: false
//           }))
//         } catch {
//           set({ _loading: false })
//         }
//       },

//       saveToApi: async (companyId) => {
//         const cid = companyId || get()._companyId
//         if (!cid) return
//         try {
//           await saveSettingsApi(cid, get().config)
//         } catch {
//           // silent fail
//         }
//       },

//       setCompanyId: (companyId) => set({ _companyId: companyId }),

//       getPurchaseConfig: () => {
//         const c = get().config
//         return {
//           sku: c.showSku,
//           batch: c.showBatch,
//           expiry: c.showExpiry,
//           remark: c.showRemark,
//           negStock: c.allowNegativeStock,
//           negStockWarn: c.negativeStockWarning,
//           merge: c.mergeSimilarItems,
//           autoOpen: c.autoOpenItemDetails,
//           roundOff: true
//         }
//       }
//     }),
//     {
//       name: 'gst-settings'
//     }
//   )
// )

// // src/renderer/src/store/settingsStore.js

// import { create } from 'zustand'
// import { persist } from 'zustand/middleware'
// import {
//   getSettings as fetchSettingsApi,
//   saveSettings as saveSettingsApi
// } from '../services/settingsApi'

// const DEFAULT_CONFIG = {
//   showSku: true,
//   showBatch: true,
//   showExpiry: true,
//   showRemark: true,
//   allowNegativeStock: false,
//   negativeStockWarning: false,
//   mergeSimilarItems: true,
//   autoOpenItemDetails: true,
//   debitNotePrefix: 'DN-',
//   inwardPrefix: 'P-',
//   inwardStartSeq: '1001'
// }

// export const useSettingsStore = create(
//   persist(
//     (set, get) => ({
//       config: { ...DEFAULT_CONFIG },
//       _companyId: null,
//       _loading: false,

//       toggle: (key) => {
//         const currentVal = get().config[key]
//         const newVal = !currentVal
//         set((state) => ({
//           config: { ...state.config, [key]: newVal }
//         }))
//         const cid = get()._companyId
//         if (cid) {
//           saveSettingsApi(cid, { [key]: newVal }).catch(() => {})
//         }
//       },

//       setConfig: (key, value) => {
//         set((state) => ({
//           config: { ...state.config, [key]: value }
//         }))
//         const cid = get()._companyId
//         if (cid) {
//           saveSettingsApi(cid, { [key]: value }).catch(() => {})
//         }
//       },

//       setBulkConfig: (updates) => {
//         set((state) => ({
//           config: { ...state.config, ...updates }
//         }))
//         const cid = get()._companyId
//         if (cid) {
//           saveSettingsApi(cid, updates).catch(() => {})
//         }
//       },

//       loadFromApi: async (companyId) => {
//         if (!companyId) return
//         set({ _loading: true, _companyId: companyId })
//         try {
//           const apiConfig = await fetchSettingsApi(companyId)
//           set({
//             config: { ...DEFAULT_CONFIG, ...apiConfig },
//             _loading: false
//           })
//         } catch {
//           set({ _loading: false })
//         }
//       },

//       saveToApi: async (companyId) => {
//         const cid = companyId || get()._companyId
//         if (!cid) return
//         try {
//           await saveSettingsApi(cid, get().config)
//         } catch {
//           // silent fail
//         }
//       },

//       setCompanyId: (companyId) => set({ _companyId: companyId }),

//       getPurchaseConfig: () => {
//         const c = get().config
//         return {
//           sku: c.showSku,
//           batch: c.showBatch,
//           expiry: c.showExpiry,
//           remark: c.showRemark,
//           negStock: c.allowNegativeStock,
//           negStockWarn: c.negativeStockWarning,
//           merge: c.mergeSimilarItems,
//           autoOpen: c.autoOpenItemDetails,
//           roundOff: true
//         }
//       }
//     }),
//     {
//       name: 'gst-settings'
//     }
//   )
// )

// // src/renderer/src/store/settingsStore.js

// import { create } from 'zustand'
// import { persist } from 'zustand/middleware'
// import {
//   getSettings as fetchSettingsApi,
//   saveSettings as saveSettingsApi
// } from '../services/settingsApi'

// const DEFAULT_CONFIG = {
//   showSku: true,
//   showBatch: true,
//   showExpiry: true,
//   showRemark: true,
//   allowNegativeStock: false,
//   negativeStockWarning: false,
//   mergeSimilarItems: true,
//   autoOpenItemDetails: true,
//   debitNotePrefix: 'DN-',
//   inwardPrefix: 'P-',
//   inwardStartSeq: '1001',

//   // New isolated fields specifically for Purchase Returns
//   showReturnSku: true,
//   showReturnBatch: true,
//   showReturnExpiry: true,
//   showReturnRemark: true
// }

// export const useSettingsStore = create(
//   persist(
//     (set, get) => ({
//       config: { ...DEFAULT_CONFIG },
//       _companyId: null,
//       _loading: false,

//       toggle: (key) => {
//         const currentVal = get().config[key]
//         const newVal = !currentVal
//         set((state) => ({
//           config: { ...state.config, [key]: newVal }
//         }))
//         const cid = get()._companyId
//         if (cid) {
//           saveSettingsApi(cid, { [key]: newVal }).catch(() => {})
//         }
//       },

//       setConfig: (key, value) => {
//         set((state) => ({
//           config: { ...state.config, [key]: value }
//         }))
//         const cid = get()._companyId
//         if (cid) {
//           saveSettingsApi(cid, { [key]: value }).catch(() => {})
//         }
//       },

//       setBulkConfig: (updates) => {
//         set((state) => ({
//           config: { ...state.config, ...updates }
//         }))
//         const cid = get()._companyId
//         if (cid) {
//           saveSettingsApi(cid, updates).catch(() => {})
//         }
//       },

//       loadFromApi: async (companyId) => {
//         if (!companyId) return
//         set({ _loading: true, _companyId: companyId })
//         try {
//           const apiConfig = await fetchSettingsApi(companyId)
//           set({
//             config: { ...DEFAULT_CONFIG, ...apiConfig },
//             _loading: false
//           })
//         } catch {
//           set({ _loading: false })
//         }
//       },

//       saveToApi: async (companyId) => {
//         const cid = companyId || get()._companyId
//         if (!cid) return
//         try {
//           await saveSettingsApi(cid, get().config)
//         } catch {
//           // silent fail
//         }
//       },

//       setCompanyId: (companyId) => set({ _companyId: companyId }),

//       getPurchaseConfig: () => {
//         const c = get().config
//         return {
//           sku: c.showSku,
//           batch: c.showBatch,
//           expiry: c.showExpiry,
//           remark: c.showRemark,
//           negStock: c.allowNegativeStock,
//           negStockWarn: c.negativeStockWarning,
//           merge: c.mergeSimilarItems,
//           autoOpen: c.autoOpenItemDetails,
//           roundOff: true
//         }
//       },

//       // Diagnostic utility helper explicitly pulling out the new configurations
//       getPurchaseReturnConfig: () => {
//         const c = get().config
//         return {
//           sku: c.showReturnSku ?? true,
//           batch: c.showReturnBatch ?? true,
//           expiry: c.showReturnExpiry ?? true,
//           remark: c.showReturnRemark ?? true,
//           merge: c.mergeSimilarItems,
//           autoOpen: c.autoOpenItemDetails,
//           debitNotePrefix: c.debitNotePrefix || 'DN-'
//         }
//       }
//     }),
//     {
//       name: 'gst-settings'
//     }
//   )
// )




// import { create } from 'zustand'
// import { persist } from 'zustand/middleware'
// import {
//   getSettings as fetchSettingsApi,
//   saveSettings as saveSettingsApi,
// } from '../services/settingsApi'

// const DEFAULT_CONFIG = {
//   // Purchase
//   showSku:                    true,
//   showBatch:                  true,
//   showExpiry:                 true,
//   showRemark:                 true,
//   allowNegativeStock:         false,
//   negativeStockWarning:       false,
//   mergeSimilarItems:          true,
//   autoOpenItemDetails:        true,
//   debitNotePrefix:            'DN-',
//   inwardPrefix:               'P-',
//   inwardStartSeq:             '1001',

//   // Purchase Return
//   showReturnSku:              true,
//   showReturnBatch:            true,
//   showReturnExpiry:           true,
//   showReturnRemark:           true,

//   // Sales
//   showSalesSku:               true,
//   showSalesBatch:             true,
//   showSalesExpiry:            true,
//   showSalesRemark:            true,
//   mergeSalesSimilarItems:     true,
//   autoOpenSalesItemDetails:   true,
//   allowSalesNegativeStock:    false,
//   showSalesNegativeStockWarning: true,
//   salesInvoicePrefix:         'SAL-',
//   salesInvoiceStartSeq:       '10001',
// }

// export const useSettingsStore = create(
//   persist(
//     (set, get) => ({
//       config:     { ...DEFAULT_CONFIG },
//       _companyId: null,
//       _loading:   false,

//       toggle: (key) => {
//         const newVal = !get().config[key]
//         set((state) => ({ config: { ...state.config, [key]: newVal } }))
//         const cid = get()._companyId
//         if (cid) saveSettingsApi(cid, { [key]: newVal }).catch(() => {})
//       },

//       setConfig: (key, value) => {
//         set((state) => ({ config: { ...state.config, [key]: value } }))
//         const cid = get()._companyId
//         if (cid) saveSettingsApi(cid, { [key]: value }).catch(() => {})
//       },

//       setBulkConfig: (updates) => {
//         set((state) => ({ config: { ...state.config, ...updates } }))
//         const cid = get()._companyId
//         if (cid) saveSettingsApi(cid, updates).catch(() => {})
//       },

//       loadFromApi: async (companyId) => {
//         if (!companyId) return
//         set({ _loading: true, _companyId: companyId })
//         try {
//           const apiConfig = await fetchSettingsApi(companyId)
//           set({ config: { ...DEFAULT_CONFIG, ...apiConfig }, _loading: false })
//         } catch {
//           set({ _loading: false })
//         }
//       },

//       saveToApi: async (companyId) => {
//         const cid = companyId || get()._companyId
//         if (!cid) return
//         try { await saveSettingsApi(cid, get().config) } catch {}
//       },

//       setCompanyId: (companyId) => set({ _companyId: companyId }),

//       getPurchaseConfig: () => {
//         const c = get().config
//         return {
//           sku:          c.showSku,
//           batch:        c.showBatch,
//           expiry:       c.showExpiry,
//           remark:       c.showRemark,
//           negStock:     c.allowNegativeStock,
//           negStockWarn: c.negativeStockWarning,
//           merge:        c.mergeSimilarItems,
//           autoOpen:     c.autoOpenItemDetails,
//           roundOff:     true,
//         }
//       },

//       getPurchaseReturnConfig: () => {
//         const c = get().config
//         return {
//           sku:              c.showReturnSku    ?? true,
//           batch:            c.showReturnBatch  ?? true,
//           expiry:           c.showReturnExpiry ?? true,
//           remark:           c.showReturnRemark ?? true,
//           merge:            c.mergeSimilarItems,
//           autoOpen:         c.autoOpenItemDetails,
//           debitNotePrefix:  c.debitNotePrefix || 'DN-',
//         }
//       },

//       getSalesConfig: () => {
//         const c = get().config
//         return {
//           sku:          c.showSalesSku              ?? true,
//           batch:        c.showSalesBatch            ?? true,
//           expiry:       c.showSalesExpiry           ?? true,
//           remark:       c.showSalesRemark           ?? true,
//           merge:        c.mergeSalesSimilarItems     ?? true,
//           autoOpen:     c.autoOpenSalesItemDetails   ?? true,
//           negStock:     c.allowSalesNegativeStock    ?? false,
//           negStockWarn: c.showSalesNegativeStockWarning ?? true,
//           roundOff:     true,
//           invoicePrefix:   c.salesInvoicePrefix    || 'SAL-',
//           invoiceStartSeq: c.salesInvoiceStartSeq  || '10001',
//         }
//       },
//     }),
//     { name: 'gst-settings' }
//   )
// )



// import { create } from 'zustand'
// import { persist } from 'zustand/middleware'
// import {
//   getSettings as fetchSettingsApi,
//   saveSettings as saveSettingsApi,
// } from '../services/settingsApi'

// const DEFAULT_CONFIG = {
//   // Purchase
//   showSku:                    true,
//   showBatch:                  true,
//   showExpiry:                 true,
//   showRemark:                 true,
//   allowNegativeStock:         false,
//   negativeStockWarning:       false,
//   mergeSimilarItems:          true,
//   autoOpenItemDetails:        true,
//   debitNotePrefix:            'DN-',
//   inwardPrefix:               'P-',
//   inwardStartSeq:             '1001',

//   // Purchase Return
//   showReturnSku:              true,
//   showReturnBatch:            true,
//   showReturnExpiry:           true,
//   showReturnRemark:           true,

//   // Sales
//   showSalesSku:               true,
//   showSalesBatch:             true,
//   showSalesExpiry:            true,
//   showSalesRemark:            true,
//   mergeSalesSimilarItems:     true,
//   autoOpenSalesItemDetails:   true,
//   allowSalesNegativeStock:    false,
//   showSalesNegativeStockWarning: true,
//   salesInvoicePrefix:         'SAL-',
//   salesInvoiceStartSeq:       '10001',

//   // Sales Return
//   showSalesReturnSku:         true,
//   showSalesReturnBatch:       true,
//   showSalesReturnExpiry:      true,
//   showSalesReturnRemark:      true,
//   creditNotePrefix:           'CN-',
//   creditNoteStartSeq:         '1001',
// }

// export const useSettingsStore = create(
//   persist(
//     (set, get) => ({
//       config:     { ...DEFAULT_CONFIG },
//       _companyId: null,
//       _loading:   false,

//       toggle: (key) => {
//         const newVal = !get().config[key]
//         set((state) => ({ config: { ...state.config, [key]: newVal } }))
//         const cid = get()._companyId
//         if (cid) saveSettingsApi(cid, { [key]: newVal }).catch(() => {})
//       },

//       setConfig: (key, value) => {
//         set((state) => ({ config: { ...state.config, [key]: value } }))
//         const cid = get()._companyId
//         if (cid) saveSettingsApi(cid, { [key]: value }).catch(() => {})
//       },

//       setBulkConfig: (updates) => {
//         set((state) => ({ config: { ...state.config, ...updates } }))
//         const cid = get()._companyId
//         if (cid) saveSettingsApi(cid, updates).catch(() => {})
//       },

//       loadFromApi: async (companyId) => {
//         if (!companyId) return
//         set({ _loading: true, _companyId: companyId })
//         try {
//           const apiConfig = await fetchSettingsApi(companyId)
//           set({ config: { ...DEFAULT_CONFIG, ...apiConfig }, _loading: false })
//         } catch {
//           set({ _loading: false })
//         }
//       },

//       saveToApi: async (companyId) => {
//         const cid = companyId || get()._companyId
//         if (!cid) return
//         try { await saveSettingsApi(cid, get().config) } catch {}
//       },

//       setCompanyId: (companyId) => set({ _companyId: companyId }),

//       getPurchaseConfig: () => {
//         const c = get().config
//         return {
//           sku:          c.showSku,
//           batch:        c.showBatch,
//           expiry:       c.showExpiry,
//           remark:       c.showRemark,
//           negStock:     c.allowNegativeStock,
//           negStockWarn: c.negativeStockWarning,
//           merge:        c.mergeSimilarItems,
//           autoOpen:     c.autoOpenItemDetails,
//           roundOff:     true,
//         }
//       },

//       getPurchaseReturnConfig: () => {
//         const c = get().config
//         return {
//           sku:              c.showReturnSku    ?? true,
//           batch:            c.showReturnBatch  ?? true,
//           expiry:           c.showReturnExpiry ?? true,
//           remark:           c.showReturnRemark ?? true,
//           merge:            c.mergeSimilarItems,
//           autoOpen:         c.autoOpenItemDetails,
//           debitNotePrefix:  c.debitNotePrefix || 'DN-',
//         }
//       },

//       getSalesConfig: () => {
//         const c = get().config
//         return {
//           sku:          c.showSalesSku              ?? true,
//           batch:        c.showSalesBatch            ?? true,
//           expiry:       c.showSalesExpiry           ?? true,
//           remark:       c.showSalesRemark           ?? true,
//           merge:        c.mergeSalesSimilarItems     ?? true,
//           autoOpen:     c.autoOpenSalesItemDetails   ?? true,
//           negStock:     c.allowSalesNegativeStock    ?? false,
//           negStockWarn: c.showSalesNegativeStockWarning ?? true,
//           roundOff:     true,
//           invoicePrefix:   c.salesInvoicePrefix    || 'SAL-',
//           invoiceStartSeq: c.salesInvoiceStartSeq  || '10001',
//         }
//       },

//       getSalesReturnConfig: () => {
//         const c = get().config
//         return {
//           sku:              c.showSalesReturnSku    ?? true,
//           batch:            c.showSalesReturnBatch  ?? true,
//           expiry:           c.showSalesReturnExpiry ?? true,
//           remark:           c.showSalesReturnRemark ?? true,
//           merge:            c.mergeSalesSimilarItems ?? true,
//           autoOpen:         c.autoOpenSalesItemDetails ?? true,
//           creditNotePrefix: c.creditNotePrefix || 'CN-',
//           creditNoteStartSeq: c.creditNoteStartSeq || '1001',
//         }
//       },
//     }),
//     { name: 'gst-settings' }
//   )
// )



// import { create } from 'zustand'
// import { persist } from 'zustand/middleware'
// import {
//   getSettings as fetchSettingsApi,
//   saveSettings as saveSettingsApi,
// } from '../services/settingsApi'

// const DEFAULT_CONFIG = {
//   // Purchase
//   showSku:                    true,
//   showBatch:                  true,
//   showExpiry:                 true,
//   showRemark:                 true,
//   allowNegativeStock:         false,
//   negativeStockWarning:       false,
//   mergeSimilarItems:          true,
//   autoOpenItemDetails:        true,
//   debitNotePrefix:            'DN-',
//   inwardPrefix:               'P-',
//   inwardStartSeq:             '1001',

//   // Purchase Return
//   showReturnSku:              true,
//   showReturnBatch:            true,
//   showReturnExpiry:           true,
//   showReturnRemark:           true,

//   // Sales
//   showSalesSku:               true,
//   showSalesBatch:             true,
//   showSalesExpiry:            true,
//   showSalesRemark:            true,
//   mergeSalesSimilarItems:     true,
//   autoOpenSalesItemDetails:   true,
//   allowSalesNegativeStock:    false,
//   showSalesNegativeStockWarning: true,
//   salesInvoicePrefix:         'SAL-',
//   salesInvoiceStartSeq:       '10001',

//   // Sales Return
//   showSalesReturnSku:         true,
//   showSalesReturnBatch:       true,
//   showSalesReturnExpiry:      true,
//   showSalesReturnRemark:      true,
//   creditNotePrefix:           'CN-',
//   creditNoteStartSeq:         '1001',
// }

// export const useSettingsStore = create(
//   persist(
//     (set, get) => ({
//       config:     { ...DEFAULT_CONFIG },
//       _companyId: null,
//       _loading:   false,

//       toggle: (key) => {
//         const newVal = !get().config[key]
//         set((state) => ({ config: { ...state.config, [key]: newVal } }))
//         const cid = get()._companyId
//         if (cid) saveSettingsApi(cid, { [key]: newVal }).catch(() => {})
//       },

//       setConfig: (key, value) => {
//         set((state) => ({ config: { ...state.config, [key]: value } }))
//         const cid = get()._companyId
//         if (cid) saveSettingsApi(cid, { [key]: value }).catch(() => {})
//       },

//       setBulkConfig: (updates) => {
//         set((state) => ({ config: { ...state.config, ...updates } }))
//         const cid = get()._companyId
//         if (cid) saveSettingsApi(cid, updates).catch(() => {})
//       },

//       loadFromApi: async (companyId) => {
//         if (!companyId) return
//         set({ _loading: true, _companyId: companyId })
//         try {
//           const apiConfig = await fetchSettingsApi(companyId)
//           set({ config: { ...DEFAULT_CONFIG, ...apiConfig }, _loading: false })
//         } catch {
//           set({ _loading: false })
//         }
//       },

//       saveToApi: async (companyId) => {
//         const cid = companyId || get()._companyId
//         if (!cid) return
//         try { await saveSettingsApi(cid, get().config) } catch {}
//       },

//       setCompanyId: (companyId) => set({ _companyId: companyId }),

//       getPurchaseConfig: () => {
//         const c = get().config
//         return {
//           sku:          c.showSku,
//           batch:        c.showBatch,
//           expiry:       c.showExpiry,
//           remark:       c.showRemark,
//           negStock:     c.allowNegativeStock,
//           negStockWarn: c.negativeStockWarning,
//           merge:        c.mergeSimilarItems,
//           autoOpen:     c.autoOpenItemDetails,
//           roundOff:     true,
//         }
//       },

//       getPurchaseReturnConfig: () => {
//         const c = get().config
//         return {
//           sku:              c.showReturnSku    ?? true,
//           batch:            c.showReturnBatch  ?? true,
//           expiry:           c.showReturnExpiry ?? true,
//           remark:           c.showReturnRemark ?? true,
//           merge:            c.mergeSimilarItems,
//           autoOpen:         c.autoOpenItemDetails,
//           debitNotePrefix:  c.debitNotePrefix || 'DN-',
//         }
//       },

//       getSalesConfig: () => {
//         const c = get().config
//         return {
//           sku:          c.showSalesSku              ?? true,
//           batch:        c.showSalesBatch            ?? true,
//           expiry:       c.showSalesExpiry           ?? true,
//           remark:       c.showSalesRemark           ?? true,
//           merge:        c.mergeSalesSimilarItems     ?? true,
//           autoOpen:     c.autoOpenSalesItemDetails   ?? true,
//           negStock:     c.allowSalesNegativeStock    ?? false,
//           negStockWarn: c.showSalesNegativeStockWarning ?? true,
//           roundOff:     true,
//           invoicePrefix:   c.salesInvoicePrefix    || 'SAL-',
//           invoiceStartSeq: c.salesInvoiceStartSeq  || '10001',
//         }
//       },

//       getSalesReturnConfig: () => {
//         const c = get().config
//         return {
//           sku:              c.showSalesReturnSku    ?? true,
//           batch:            c.showSalesReturnBatch  ?? true,
//           expiry:           c.showSalesReturnExpiry ?? true,
//           remark:           c.showSalesReturnRemark ?? true,
//           merge:            c.mergeSalesSimilarItems ?? true,
//           autoOpen:         c.autoOpenSalesItemDetails ?? true,
//           creditNotePrefix: c.creditNotePrefix || 'CN-',
//           creditNoteStartSeq: c.creditNoteStartSeq || '1001',
//         }
//       },
//     }),
//     { name: 'gst-settings' }
//   )
// )



// import { create } from 'zustand'
// import { persist } from 'zustand/middleware'
// import {
//   getSettings as fetchSettingsApi,
//   saveSettings as saveSettingsApi,
// } from '../services/settingsApi'

// const DEFAULT_CONFIG = {
//   // Purchase
//   showSku:                    true,
//   showBatch:                  true,
//   showExpiry:                 true,
//   showRemark:                 true,
//   allowNegativeStock:         false,
//   negativeStockWarning:       false,
//   mergeSimilarItems:          true,
//   autoOpenItemDetails:        true,
//   debitNotePrefix:            'DN-',
//   inwardPrefix:               'P-',
//   inwardStartSeq:             '1001',

//   // Purchase Return
//   showReturnSku:              true,
//   showReturnBatch:            true,
//   showReturnExpiry:           true,
//   showReturnRemark:           true,

//   // Sales
//   showSalesSku:               true,
//   showSalesBatch:             true,
//   showSalesExpiry:            true,
//   showSalesRemark:            true,
//   mergeSalesSimilarItems:     true,
//   autoOpenSalesItemDetails:   true,
//   allowSalesNegativeStock:    false,
//   showSalesNegativeStockWarning: true,
//   salesInvoicePrefix:         'SAL-',
//   salesInvoiceStartSeq:       '10001',

//   // Sales Return
//   showSalesReturnSku:         true,
//   showSalesReturnBatch:       true,
//   showSalesReturnExpiry:      true,
//   showSalesReturnRemark:      true,
//   creditNotePrefix:           'CN-',
//   creditNoteStartSeq:         '1001',

//   // Payment / Receipt
//   paymentVoucherPrefix:       'PMT-',
//   paymentVoucherStartSeq:     '26001',
// }

// export const useSettingsStore = create(
//   persist(
//     (set, get) => ({
//       config:     { ...DEFAULT_CONFIG },
//       _companyId: null,
//       _loading:   false,

//       toggle: (key) => {
//         const newVal = !get().config[key]
//         set((state) => ({ config: { ...state.config, [key]: newVal } }))
//         const cid = get()._companyId
//         if (cid) saveSettingsApi(cid, { [key]: newVal }).catch(() => {})
//       },

//       setConfig: (key, value) => {
//         set((state) => ({ config: { ...state.config, [key]: value } }))
//         const cid = get()._companyId
//         if (cid) saveSettingsApi(cid, { [key]: value }).catch(() => {})
//       },

//       setBulkConfig: (updates) => {
//         set((state) => ({ config: { ...state.config, ...updates } }))
//         const cid = get()._companyId
//         if (cid) saveSettingsApi(cid, updates).catch(() => {})
//       },

//       loadFromApi: async (companyId) => {
//         if (!companyId) return
//         set({ _loading: true, _companyId: companyId })
//         try {
//           const apiConfig = await fetchSettingsApi(companyId)
//           set({ config: { ...DEFAULT_CONFIG, ...apiConfig }, _loading: false })
//         } catch {
//           set({ _loading: false })
//         }
//       },

//       saveToApi: async (companyId) => {
//         const cid = companyId || get()._companyId
//         if (!cid) return
//         try { await saveSettingsApi(cid, get().config) } catch {}
//       },

//       setCompanyId: (companyId) => set({ _companyId: companyId }),

//       getPurchaseConfig: () => {
//         const c = get().config
//         return {
//           sku:          c.showSku,
//           batch:        c.showBatch,
//           expiry:       c.showExpiry,
//           remark:       c.showRemark,
//           negStock:     c.allowNegativeStock,
//           negStockWarn: c.negativeStockWarning,
//           merge:        c.mergeSimilarItems,
//           autoOpen:     c.autoOpenItemDetails,
//           roundOff:     true,
//         }
//       },

//       getPurchaseReturnConfig: () => {
//         const c = get().config
//         return {
//           sku:              c.showReturnSku    ?? true,
//           batch:            c.showReturnBatch  ?? true,
//           expiry:           c.showReturnExpiry ?? true,
//           remark:           c.showReturnRemark ?? true,
//           merge:            c.mergeSimilarItems,
//           autoOpen:         c.autoOpenItemDetails,
//           debitNotePrefix:  c.debitNotePrefix || 'DN-',
//         }
//       },

//       getSalesConfig: () => {
//         const c = get().config
//         return {
//           sku:          c.showSalesSku              ?? true,
//           batch:        c.showSalesBatch            ?? true,
//           expiry:       c.showSalesExpiry           ?? true,
//           remark:       c.showSalesRemark           ?? true,
//           merge:        c.mergeSalesSimilarItems     ?? true,
//           autoOpen:     c.autoOpenSalesItemDetails   ?? true,
//           negStock:     c.allowSalesNegativeStock    ?? false,
//           negStockWarn: c.showSalesNegativeStockWarning ?? true,
//           roundOff:     true,
//           invoicePrefix:   c.salesInvoicePrefix    || 'SAL-',
//           invoiceStartSeq: c.salesInvoiceStartSeq  || '10001',
//         }
//       },

//       getSalesReturnConfig: () => {
//         const c = get().config
//         return {
//           sku:              c.showSalesReturnSku    ?? true,
//           batch:            c.showSalesReturnBatch  ?? true,
//           expiry:           c.showSalesReturnExpiry ?? true,
//           remark:           c.showSalesReturnRemark ?? true,
//           merge:            c.mergeSalesSimilarItems ?? true,
//           autoOpen:         c.autoOpenSalesItemDetails ?? true,
//           creditNotePrefix: c.creditNotePrefix || 'CN-',
//           creditNoteStartSeq: c.creditNoteStartSeq || '1001',
//         }
//       },

//       getPaymentConfig: () => {
//         const c = get().config
//         return {
//           voucherPrefix:   c.paymentVoucherPrefix   || 'PMT-',
//           voucherStartSeq: c.paymentVoucherStartSeq || '26001',
//         }
//       },
//     }),
//     { name: 'gst-settings' }
//   )
// )



// import { create } from 'zustand'
// import { persist } from 'zustand/middleware'
// import {
//   getSettings as fetchSettingsApi,
//   saveSettings as saveSettingsApi,
// } from '../services/settingsApi'

// const DEFAULT_CONFIG = {
//   // Purchase
//   showSku:                    true,
//   showBatch:                  true,
//   showExpiry:                 true,
//   showRemark:                 true,
//   allowNegativeStock:         false,
//   negativeStockWarning:       false,
//   mergeSimilarItems:          true,
//   autoOpenItemDetails:        true,
//   debitNotePrefix:            'DN-',
//   inwardPrefix:               'P-',
//   inwardStartSeq:             '1001',

//   // Purchase Return
//   showReturnSku:              true,
//   showReturnBatch:            true,
//   showReturnExpiry:           true,
//   showReturnRemark:           true,

//   // Sales
//   showSalesSku:               true,
//   showSalesBatch:             true,
//   showSalesExpiry:            true,
//   showSalesRemark:            true,
//   mergeSalesSimilarItems:     true,
//   autoOpenSalesItemDetails:   true,
//   allowSalesNegativeStock:    false,
//   showSalesNegativeStockWarning: true,
//   salesInvoicePrefix:         'SAL-',
//   salesInvoiceStartSeq:       '10001',

//   // Sales Return
//   showSalesReturnSku:         true,
//   showSalesReturnBatch:       true,
//   showSalesReturnExpiry:      true,
//   showSalesReturnRemark:      true,
//   creditNotePrefix:           'CN-',
//   creditNoteStartSeq:         '1001',

//   // Payment
//   paymentVoucherPrefix:       'PMT-',
//   paymentVoucherStartSeq:     '26001',

//   // Receipt
//   receiptVoucherPrefix:       'RCT-',
//   receiptVoucherStartSeq:     '26001',
// }

// export const useSettingsStore = create(
//   persist(
//     (set, get) => ({
//       config:     { ...DEFAULT_CONFIG },
//       _companyId: null,
//       _loading:   false,

//       toggle: (key) => {
//         const newVal = !get().config[key]
//         set((state) => ({ config: { ...state.config, [key]: newVal } }))
//         const cid = get()._companyId
//         if (cid) saveSettingsApi(cid, { [key]: newVal }).catch(() => {})
//       },

//       setConfig: (key, value) => {
//         set((state) => ({ config: { ...state.config, [key]: value } }))
//         const cid = get()._companyId
//         if (cid) saveSettingsApi(cid, { [key]: value }).catch(() => {})
//       },

//       setBulkConfig: (updates) => {
//         set((state) => ({ config: { ...state.config, ...updates } }))
//         const cid = get()._companyId
//         if (cid) saveSettingsApi(cid, updates).catch(() => {})
//       },

//       loadFromApi: async (companyId) => {
//         if (!companyId) return
//         set({ _loading: true, _companyId: companyId })
//         try {
//           const apiConfig = await fetchSettingsApi(companyId)
//           set({ config: { ...DEFAULT_CONFIG, ...apiConfig }, _loading: false })
//         } catch {
//           set({ _loading: false })
//         }
//       },

//       saveToApi: async (companyId) => {
//         const cid = companyId || get()._companyId
//         if (!cid) return
//         try { await saveSettingsApi(cid, get().config) } catch {}
//       },

//       setCompanyId: (companyId) => set({ _companyId: companyId }),

//       getPurchaseConfig: () => {
//         const c = get().config
//         return {
//           sku:          c.showSku,
//           batch:        c.showBatch,
//           expiry:       c.showExpiry,
//           remark:       c.showRemark,
//           negStock:     c.allowNegativeStock,
//           negStockWarn: c.negativeStockWarning,
//           merge:        c.mergeSimilarItems,
//           autoOpen:     c.autoOpenItemDetails,
//           roundOff:     true,
//         }
//       },

//       getPurchaseReturnConfig: () => {
//         const c = get().config
//         return {
//           sku:              c.showReturnSku    ?? true,
//           batch:            c.showReturnBatch  ?? true,
//           expiry:           c.showReturnExpiry ?? true,
//           remark:           c.showReturnRemark ?? true,
//           merge:            c.mergeSimilarItems,
//           autoOpen:         c.autoOpenItemDetails,
//           debitNotePrefix:  c.debitNotePrefix || 'DN-',
//         }
//       },

//       getSalesConfig: () => {
//         const c = get().config
//         return {
//           sku:          c.showSalesSku              ?? true,
//           batch:        c.showSalesBatch            ?? true,
//           expiry:       c.showSalesExpiry           ?? true,
//           remark:       c.showSalesRemark           ?? true,
//           merge:        c.mergeSalesSimilarItems     ?? true,
//           autoOpen:     c.autoOpenSalesItemDetails   ?? true,
//           negStock:     c.allowSalesNegativeStock    ?? false,
//           negStockWarn: c.showSalesNegativeStockWarning ?? true,
//           roundOff:     true,
//           invoicePrefix:   c.salesInvoicePrefix    || 'SAL-',
//           invoiceStartSeq: c.salesInvoiceStartSeq  || '10001',
//         }
//       },

//       getSalesReturnConfig: () => {
//         const c = get().config
//         return {
//           sku:              c.showSalesReturnSku    ?? true,
//           batch:            c.showSalesReturnBatch  ?? true,
//           expiry:           c.showSalesReturnExpiry ?? true,
//           remark:           c.showSalesReturnRemark ?? true,
//           merge:            c.mergeSalesSimilarItems ?? true,
//           autoOpen:         c.autoOpenSalesItemDetails ?? true,
//           creditNotePrefix: c.creditNotePrefix || 'CN-',
//           creditNoteStartSeq: c.creditNoteStartSeq || '1001',
//         }
//       },

//       getPaymentConfig: () => {
//         const c = get().config
//         return {
//           voucherPrefix:   c.paymentVoucherPrefix   || 'PMT-',
//           voucherStartSeq: c.paymentVoucherStartSeq || '26001',
//         }
//       },

//       getReceiptConfig: () => {
//         const c = get().config
//         return {
//           voucherPrefix:   c.receiptVoucherPrefix   || 'RCT-',
//           voucherStartSeq: c.receiptVoucherStartSeq || '26001',
//         }
//       },
//     }),
//     { name: 'gst-settings' }
//   )
// )



// src/renderer/src/store/settingsStore.js

import { create } from 'zustand'
import { getSettings, saveSettings } from '../services/settingsApi'

const DEFAULT_CONFIG = {
  // Purchase
  showSku: false,
  showBatch: false,
  showExpiry: false,
  showRemark: false,
  allowNegativeStock: false,
  negativeStockWarning: true,
  mergeSimilarItems: false,
  autoOpenItemDetails: false,
  inwardPrefix: 'P-',
  inwardPrefixes: ['P-', 'PUR/', 'IN-'],
  inwardStartSeq: '1001',

  // Purchase Return
  showReturnSku: false,
  showReturnBatch: false,
  showReturnExpiry: false,
  showReturnRemark: false,
  debitNotePrefix: 'DN-',
  debitNotePrefixes: ['DN-', 'PR/', 'RET-'],

  // Sales
  showSalesSku: false,
  showSalesBatch: false,
  showSalesExpiry: false,
  showSalesRemark: false,
  mergeSalesSimilarItems: false,
  autoOpenSalesItemDetails: false,
  allowSalesNegativeStock: false,
  showSalesNegativeStockWarning: true,
  salesInvoicePrefix: 'SAL-',
  salesInvoicePrefixes: ['SAL-', 'TAX-', 'INV-', 'SRV-'],
  salesInvoiceStartSeq: '10001',

  // Sales Return
  showSalesReturnSku: false,
  showSalesReturnBatch: false,
  showSalesReturnExpiry: false,
  showSalesReturnRemark: false,
  creditNotePrefix: 'CN-',
  creditNotePrefixes: ['CN-', 'CN/26-27/', 'RET-', 'CR-'],
  creditNoteStartSeq: '1001',

  // Receipt Voucher (NEW - SEPARATE)
  receiptVoucherPrefix: 'RCT-',
  receiptVoucherPrefixes: ['RCT-', 'VCH-', 'ADV-'],
  receiptVoucherStartSeq: '26001',

  // Payment Voucher (NEW - SEPARATE)
  paymentVoucherPrefix: 'PMT-',
  paymentVoucherPrefixes: ['PMT-', 'VCH-', 'ADV-'],
  paymentVoucherStartSeq: '27001',

  // Item Master & Display Naming
  enableItemDisplayAndSeries: false,
}

export const useSettingsStore = create((set, get) => ({
  config: { ...DEFAULT_CONFIG },

  // Toggle boolean config
  toggle: (key, companyId = null) => {
    const nextVal = !get().config[key]
    set((state) => ({
      config: { ...state.config, [key]: nextVal },
    }))
    if (companyId) {
      saveSettings(companyId, { [key]: nextVal }).catch(console.error)
    }
  },

  // Set any config value
  setConfig: (key, value, companyId = null) => {
    set((state) => ({
      config: { ...state.config, [key]: value },
    }))
    if (companyId) {
      saveSettings(companyId, { [key]: value }).catch(console.error)
    }
  },

  // Load from API
  loadFromApi: async (companyId) => {
    if (!companyId) return
    try {
      const data = await getSettings(companyId)
      if (data && typeof data === 'object') {
        set({ config: { ...DEFAULT_CONFIG, ...data } })
      }
    } catch (error) {
      console.error('Failed to load settings:', error)
    }
  },

  // Save to API
  saveToApi: async (companyId, customConfig = null) => {
    if (!companyId) return
    try {
      const conf = customConfig || get().config
      await saveSettings(companyId, conf)
    } catch (error) {
      console.error('Failed to save settings:', error)
    }
  },

  // Helper: Normalize prefix array ensuring default prefix is always included
  getPrefixList: (listKey, defaultKey) => {
    const { config } = get()
    const def = config[defaultKey] || DEFAULT_CONFIG[defaultKey] || ''
    const raw = config[listKey]
    const arr = Array.isArray(raw)
      ? raw
      : typeof raw === 'string'
      ? raw.split(',').map((s) => s.trim()).filter(Boolean)
      : DEFAULT_CONFIG[listKey] || []
    const merged = Array.from(new Set([def, ...arr].filter(Boolean)))
    return merged
  },

  // Helper: Get Purchase Config
  getPurchaseConfig: () => {
    const { config, getPrefixList } = get()
    return {
      showSku: config.showSku,
      showBatch: config.showBatch,
      showExpiry: config.showExpiry,
      showRemark: config.showRemark,
      allowNegativeStock: config.allowNegativeStock,
      negativeStockWarning: config.negativeStockWarning,
      mergeSimilarItems: config.mergeSimilarItems,
      autoOpenItemDetails: config.autoOpenItemDetails,
      inwardPrefix: config.inwardPrefix || 'P-',
      inwardPrefixes: getPrefixList('inwardPrefixes', 'inwardPrefix'),
      inwardStartSeq: config.inwardStartSeq || '1001',
    }
  },

  // Helper: Get Sales Config
  getSalesConfig: () => {
    const { config, getPrefixList } = get()
    return {
      showSku: config.showSalesSku,
      showBatch: config.showSalesBatch,
      showExpiry: config.showSalesExpiry,
      showRemark: config.showSalesRemark,
      mergeSimilarItems: config.mergeSalesSimilarItems,
      autoOpenItemDetails: config.autoOpenSalesItemDetails,
      allowNegativeStock: config.allowSalesNegativeStock,
      negativeStockWarning: config.showSalesNegativeStockWarning,
      invoicePrefix: config.salesInvoicePrefix || 'SAL-',
      invoicePrefixes: getPrefixList('salesInvoicePrefixes', 'salesInvoicePrefix'),
      invoiceStartSeq: config.salesInvoiceStartSeq || '10001',
    }
  },

  // Helper: Get Receipt Config (NEW - UPDATED)
  getReceiptConfig: () => {
    const { config, getPrefixList } = get()
    return {
      voucherPrefix: config.receiptVoucherPrefix || 'RCT-',
      voucherPrefixes: getPrefixList('receiptVoucherPrefixes', 'receiptVoucherPrefix'),
      voucherStartSeq: config.receiptVoucherStartSeq || '26001',
    }
  },

  // Helper: Get Payment Config (NEW)
  getPaymentConfig: () => {
    const { config, getPrefixList } = get()
    return {
      voucherPrefix: config.paymentVoucherPrefix || 'PMT-',
      voucherPrefixes: getPrefixList('paymentVoucherPrefixes', 'paymentVoucherPrefix'),
      voucherStartSeq: config.paymentVoucherStartSeq || '27001',
    }
  },
}))
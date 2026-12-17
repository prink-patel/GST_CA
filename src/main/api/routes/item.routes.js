import { Router } from 'express'
import {
  getItems,
  getItem,
  createItem,
  updateItem,
  deleteItem,
  permanentDelete,
  auditCatalog,
  bulkImportItems,
  getVariantOptions,
  createVariantOption,
  renameVariantOption,
  deleteVariantOption,
  reorderVariantOptions,
  getOllamaModels,
  getImportHistory
} from '../controllers/item.controller.js'

const router = Router()

router.post('/audit-catalog', auditCatalog)
router.post('/bulk-import', bulkImportItems)
router.get('/import-history', getImportHistory)
router.get('/variant-options', getVariantOptions)
router.post('/variant-options', createVariantOption)
router.put('/variant-options/reorder', reorderVariantOptions)
router.put('/variant-options/:id', renameVariantOption)
router.delete('/variant-options/:id', deleteVariantOption)
router.get('/ollama-models', getOllamaModels)
router.get('/', getItems)
router.get('/:id', getItem)
router.post('/', createItem)
router.put('/:id', updateItem)
router.delete('/:id', deleteItem)
router.delete('/:id/permanent', permanentDelete)

export default router

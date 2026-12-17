import { Router } from 'express'
import {
  getPurchases,
  getPurchaseById,
  createPurchase,
  updatePurchase,
  deletePurchase,
  permanentDeletePurchase,
  getNextInwardNo,
  checkInwardNoExists,
  scanPurchaseBillPdf,
} from '../controllers/purchase.controller.js'


const router = Router()

// Inward No & Scan routes — must come BEFORE /:id
router.get('/next-inward',   getNextInwardNo)
router.get('/check-inward',  checkInwardNoExists)
router.post('/scan-bill',    scanPurchaseBillPdf)

router.get('/',              getPurchases)
router.get('/:id',           getPurchaseById)
router.post('/',             createPurchase)
router.put('/:id',           updatePurchase)
router.delete('/:id',        deletePurchase)
router.delete('/:id/permanent', permanentDeletePurchase)

export default router

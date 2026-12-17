// // src/main/api/routes/receipt.routes.js

// import { Router } from 'express'
// import {
//   getNextReceiptVoucherNo,
//   checkReceiptVoucherNoExists,
//   getReceiptPendingInvoices,
//   getReceiptSummary,
//   getReceipts,
//   getReceiptById,
//   createReceipt,
//   updateReceipt,
//   softDeleteReceipt,
//   permanentDeleteReceipt,
// } from '../controllers/receipt.controller.js'

// const router = Router()

// // Utility routes — MUST come before /:id
// router.get('/next-voucher', getNextReceiptVoucherNo)
// router.get('/check-voucher', checkReceiptVoucherNoExists)
// router.get('/pending-invoices', getReceiptPendingInvoices)
// router.get('/summary', getReceiptSummary)

// // CRUD
// router.get('/', getReceipts)
// router.get('/:id', getReceiptById)
// router.post('/', createReceipt)
// router.put('/:id', updateReceipt)
// router.delete('/:id', softDeleteReceipt)
// router.delete('/:id/permanent', permanentDeleteReceipt)

// export default router

import { Router } from 'express'
import {
  getReceipts,
  getReceiptById,
  createReceipt,
  updateReceipt,
  deleteReceipt,
  permanentDeleteReceipt,
  getReceiptSummary,
  getNextReceiptVoucherNo,
  checkReceiptVoucherNoExists,
  getReceiptPendingInvoices,
} from '../controllers/receipt.controller.js'

const router = Router()

// Named routes — must come BEFORE /:id
router.get('/summary',         getReceiptSummary)
router.get('/next-voucher',    getNextReceiptVoucherNo)
router.get('/check-voucher',   checkReceiptVoucherNoExists)
router.get('/pending-invoices', getReceiptPendingInvoices)

router.get('/',                getReceipts)
router.get('/:id',             getReceiptById)
router.post('/',               createReceipt)
router.put('/:id',             updateReceipt)
router.delete('/:id',          deleteReceipt)
router.delete('/:id/permanent', permanentDeleteReceipt)

export default router
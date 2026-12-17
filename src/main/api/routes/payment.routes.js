// import { Router } from 'express'
// import {
//   getNextVoucherNo,
//   checkVoucherNoExists,
//   createPayment,
//   getPayments,
//   getPaymentById,
//   updatePayment,
//   softDeletePayment,
//   permanentDeletePayment,
// } from '../controllers/payment.controller.js'

// const router = Router()

// router.get('/next-voucher', getNextVoucherNo)
// router.get('/check-voucher', checkVoucherNoExists)
// router.get('/', getPayments)
// router.get('/:id', getPaymentById)
// router.post('/', createPayment)
// router.put('/:id', updatePayment)
// router.delete('/:id', softDeletePayment)
// router.delete('/:id/permanent', permanentDeletePayment)

// export default router


// src/main/api/routes/payment.routes.js

import { Router } from 'express'
import {
  getNextVoucherNo,
  checkVoucherNoExists,
  getPendingInvoices,
  createPayment,
  getPayments,
  getPaymentById,
  updatePayment,
  softDeletePayment,
  permanentDeletePayment,
  getPaymentSummary,
} from '../controllers/payment.controller.js'

const router = Router()

// Utility routes — MUST come before /:id
router.get('/next-voucher',     getNextVoucherNo)
router.get('/check-voucher',    checkVoucherNoExists)
router.get('/pending-invoices', getPendingInvoices)
router.get('/summary',          getPaymentSummary)

// CRUD
router.get('/',                 getPayments)
router.get('/:id',             getPaymentById)
router.post('/',                createPayment)
router.put('/:id',             updatePayment)
router.delete('/:id',          softDeletePayment)
router.delete('/:id/permanent', permanentDeletePayment)

export default router
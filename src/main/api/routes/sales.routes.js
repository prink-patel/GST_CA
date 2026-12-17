// import { Router } from 'express'
// import {
//   getSales,
//   getSaleById,
//   createSale,
//   updateSale,
//   softDeleteSale,
//   permanentDeleteSale,
//   getNextInvoiceNo,
//   checkInvoiceNoExists,
// } from '../controllers/sales.controller.js'

// const router = Router()

// // Must come BEFORE /:id
// router.get('/next-invoice',   getNextInvoiceNo)
// router.get('/check-invoice',  checkInvoiceNoExists)

// router.get('/',               getSales)
// router.get('/:id',            getSaleById)
// router.post('/',              createSale)
// router.put('/:id',            updateSale)
// router.delete('/:id',         softDeleteSale)
// router.delete('/:id/permanent', permanentDeleteSale)

// export default router

import { Router } from 'express'
import {
  getSales,
  getSaleById,
  createSale,
  updateSale,
  softDeleteSale,
  permanentDeleteSale,
  getNextInvoiceNo,
  checkInvoiceNoExists,
  getNextCreditNoteNo,
  checkCreditNoteNoExists,
} from '../controllers/sales.controller.js'

const router = Router()

router.get('/next-invoice',      getNextInvoiceNo)
router.get('/check-invoice',     checkInvoiceNoExists)
router.get('/next-credit-note',  getNextCreditNoteNo)
router.get('/check-credit-note', checkCreditNoteNoExists)

router.get('/',           getSales)
router.get('/:id',       getSaleById)
router.post('/',          createSale)
router.put('/:id',       updateSale)
router.delete('/:id',    softDeleteSale)
router.delete('/:id/permanent', permanentDeleteSale)

export default router
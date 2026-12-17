import { Router } from 'express'
import {
  getLedgers,
  getLedger,
  createLedger,
  updateLedger,
  deleteLedger,
  permanentDeleteLedger,
  getLedgerStatement,
  scanPartyPdf
} from '../controllers/ledger.controller.js'

const router = Router()

router.post('/scan-party', scanPartyPdf)
router.get('/', getLedgers)
router.get('/:id/statement', getLedgerStatement)
router.get('/:id', getLedger)
router.post('/', createLedger)
router.put('/:id', updateLedger)
router.delete('/:id', deleteLedger)
router.delete('/:id/permanent', permanentDeleteLedger)

export default router

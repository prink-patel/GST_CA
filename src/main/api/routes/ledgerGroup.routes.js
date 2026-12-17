import { Router } from 'express'
import {
  getLedgerGroups,
  getLedgerGroup,
  createLedgerGroup,
  updateLedgerGroup,
  deleteLedgerGroup,
  permanentDeleteLedgerGroup
} from '../controllers/ledgerGroup.controller.js'

const router = Router()

router.get('/', getLedgerGroups)
router.get('/:id', getLedgerGroup)
router.post('/', createLedgerGroup)
router.put('/:id', updateLedgerGroup)
router.delete('/:id', deleteLedgerGroup)
router.delete('/:id/permanent', permanentDeleteLedgerGroup)

export default router

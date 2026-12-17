import express from 'express'
import { getStockSummary, getItemStockLedger } from '../controllers/stock.controller.js'

const router = express.Router()

router.get('/', getStockSummary)
router.get('/:itemId/ledger', getItemStockLedger)

export default router

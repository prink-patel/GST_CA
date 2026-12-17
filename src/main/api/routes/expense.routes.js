import express from 'express'
import {
  getExpenses,
  getExpenseById,
  getNextExpenseVoucherNo,
  createExpense,
  updateExpense,
  deleteExpense,
  permanentDeleteExpense
} from '../controllers/expense.controller.js'

const router = express.Router()

router.get('/', getExpenses)
router.get('/next-voucher', getNextExpenseVoucherNo)
router.get('/:id', getExpenseById)
router.post('/', createExpense)
router.put('/:id', updateExpense)
router.delete('/:id', deleteExpense)
router.delete('/:id/permanent', permanentDeleteExpense)

export default router

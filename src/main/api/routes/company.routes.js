import { Router } from 'express'
import {
  getCompanies,
  getCompany,
  createCompany,
  updateCompany,
  toggleStatus,
  openCompany,
  deleteCompany,
  permanentDelete,
  getCurrentCompany // ADD THIS
} from '../controllers/company.controller.js'

const router = Router()

router.get('/current', getCurrentCompany) // ADD THIS - Must be before /:id
router.get('/', getCompanies)
router.get('/:id', getCompany)
router.post('/', createCompany)
router.put('/:id', updateCompany)
router.patch('/:id/status', toggleStatus)
router.patch('/:id/open', openCompany)
router.delete('/:id', deleteCompany)
router.delete('/:id/permanent', permanentDelete)

export default router

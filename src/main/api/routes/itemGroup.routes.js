import { Router } from 'express'
import {
  getItemGroups,
  getItemGroup,
  createItemGroup,
  updateItemGroup,
  deleteItemGroup,
  permanentDelete
} from '../controllers/itemGroup.controller.js'

const router = Router()

router.get('/', getItemGroups)
router.get('/:id', getItemGroup)
router.post('/', createItemGroup)
router.put('/:id', updateItemGroup)
router.delete('/:id/permanent', permanentDelete)
router.delete('/:id', deleteItemGroup)

export default router

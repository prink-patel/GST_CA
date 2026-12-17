import { Router } from 'express'
import { getBusinessAnalytics } from '../controllers/analytics.controller.js'

const router = Router()

router.get('/summary', getBusinessAnalytics)

export default router

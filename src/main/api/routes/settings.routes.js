// src/main/api/routes/settings.routes.js

import { Router } from 'express'
import { getSettings, saveSettings } from '../controllers/settings.controller.js'

const router = Router()

router.get('/', getSettings)
router.put('/', saveSettings)

export default router

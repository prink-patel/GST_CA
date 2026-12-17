import { Router } from 'express'
import { defaultRulePack } from '../../../shared/gstRules.js'
import prisma from '../../database/client.js'

const router = Router()

router.get('/current', async (req, res, next) => {
  try {
    const active = await prisma.rulePackVersion.findFirst({
      where: { isActive: true },
      orderBy: { id: 'desc' }
    })
    if (active) {
      return res.status(200).json({
        success: true,
        data: JSON.parse(active.payload),
        version: active.version
      })
    }
    return res.status(200).json({
      success: true,
      data: defaultRulePack,
      version: defaultRulePack.version
    })
  } catch (err) {
    next(err)
  }
})

export default router

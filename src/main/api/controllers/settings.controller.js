// src/main/api/controllers/settings.controller.js

import prisma from '../../database/client.js'

// ── GET ALL SETTINGS FOR A COMPANY ──────────────────────────────────────────

export const getSettings = async (req, res, next) => {
  try {
    const { companyId } = req.query

    if (!companyId) {
      return res.status(400).json({ success: false, error: 'Company ID is required.' })
    }

    const cid = parseInt(companyId)
    if (isNaN(cid) || cid <= 0) {
      return res.status(400).json({ success: false, error: 'Invalid Company ID.' })
    }

    const settings = await prisma.appSetting.findMany({
      where: { companyId: cid },
    })

    // Convert array to key-value object
    const configObj = {}
    settings.forEach((s) => {
      try {
        configObj[s.key] = JSON.parse(s.value)
      } catch {
        configObj[s.key] = s.value
      }
    })

    return res.status(200).json({ success: true, data: configObj })
  } catch (err) {
    next(err)
  }
}

// ── BULK UPSERT SETTINGS ────────────────────────────────────────────────────

export const saveSettings = async (req, res, next) => {
  try {
    const { companyId, settings } = req.body

    if (!companyId) {
      return res.status(400).json({ success: false, error: 'Company ID is required.' })
    }
    if (!settings || typeof settings !== 'object') {
      return res.status(400).json({ success: false, error: 'Settings object is required.' })
    }

    const cid = parseInt(companyId)

    const upsertPromises = Object.entries(settings).map(([key, value]) => {
      const strValue = typeof value === 'string' ? value : JSON.stringify(value)
      return prisma.appSetting.upsert({
        where: {
          companyId_key: { companyId: cid, key },
        },
        update: { value: strValue },
        create: { companyId: cid, key, value: strValue },
      })
    })

    await Promise.all(upsertPromises)

    // Return updated settings
    const allSettings = await prisma.appSetting.findMany({
      where: { companyId: cid },
    })

    const configObj = {}
    allSettings.forEach((s) => {
      try {
        configObj[s.key] = JSON.parse(s.value)
      } catch {
        configObj[s.key] = s.value
      }
    })

    return res.status(200).json({ success: true, data: configObj })
  } catch (err) {
    next(err)
  }
}

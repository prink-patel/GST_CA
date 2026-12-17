import prisma from '../../database/client.js'

const DEFAULT_GST_UNITS = [
  { code: 'NOS', name: 'Numbers', decimalPlaces: 0 },
  { code: 'PCS', name: 'Pieces', decimalPlaces: 0 },
  { code: 'BOX', name: 'Boxes', decimalPlaces: 0 },
  { code: 'KGS', name: 'Kilograms', decimalPlaces: 3 },
  { code: 'GMS', name: 'Grams', decimalPlaces: 2 },
  { code: 'LTR', name: 'Litres', decimalPlaces: 2 },
  { code: 'MTR', name: 'Meters', decimalPlaces: 2 },
  { code: 'PAC', name: 'Packets', decimalPlaces: 0 },
  { code: 'BAG', name: 'Bags', decimalPlaces: 0 },
  { code: 'TON', name: 'Tons', decimalPlaces: 3 },
  { code: 'QTL', name: 'Quintals', decimalPlaces: 2 },
  { code: 'DOZ', name: 'Dozens', decimalPlaces: 0 },
  { code: 'SET', name: 'Sets', decimalPlaces: 0 },
  { code: 'BDL', name: 'Bundles', decimalPlaces: 0 },
  { code: 'ROL', name: 'Rolls', decimalPlaces: 0 },
  { code: 'CAN', name: 'Cans', decimalPlaces: 0 },
  { code: 'BTL', name: 'Bottles', decimalPlaces: 0 },
  { code: 'PRS', name: 'Pairs', decimalPlaces: 0 },
  { code: 'SQM', name: 'Square Meters', decimalPlaces: 2 },
  { code: 'SQF', name: 'Square Feet', decimalPlaces: 2 },
]

export const getUnits = async (req, res, next) => {
  try {
    const { companyId } = req.query
    if (!companyId) {
      return res.status(400).json({ success: false, error: 'Company ID is required.' })
    }

    const cid = parseInt(companyId)
    let units = await prisma.unit.findMany({
      where: { companyId: cid },
      orderBy: { code: 'asc' }
    })

    // Seed default GST units if company has none
    if (units.length === 0) {
      await prisma.unit.createMany({
        data: DEFAULT_GST_UNITS.map(u => ({
          companyId: cid,
          code: u.code,
          name: u.name,
          decimalPlaces: u.decimalPlaces,
          status: 'active'
        })),
        skipDuplicates: true
      })

      units = await prisma.unit.findMany({
        where: { companyId: cid },
        orderBy: { code: 'asc' }
      })
    }

    return res.status(200).json({ success: true, data: units })
  } catch (err) {
    next(err)
  }
}

export const createUnit = async (req, res, next) => {
  try {
    const { companyId, code, name, decimalPlaces = 0, status = 'active' } = req.body

    if (!companyId) return res.status(400).json({ success: false, error: 'Company ID is required.' })
    if (!code || !code.trim()) return res.status(400).json({ success: false, error: 'Unit Code is required.' })
    if (!name || !name.trim()) return res.status(400).json({ success: false, error: 'Unit Name is required.' })

    const normalizedCode = code.trim().toUpperCase()

    const existing = await prisma.unit.findFirst({
      where: { companyId: parseInt(companyId), code: normalizedCode }
    })

    if (existing) {
      return res.status(400).json({ success: false, error: `Unit code ${normalizedCode} already exists.` })
    }

    const unit = await prisma.unit.create({
      data: {
        companyId: parseInt(companyId),
        code: normalizedCode,
        name: name.trim(),
        decimalPlaces: parseInt(decimalPlaces) || 0,
        status: status || 'active'
      }
    })

    return res.status(201).json({ success: true, data: unit })
  } catch (err) {
    next(err)
  }
}

export const updateUnit = async (req, res, next) => {
  try {
    const { id } = req.params
    const { name, decimalPlaces, status } = req.body

    const unit = await prisma.unit.update({
      where: { id: parseInt(id) },
      data: {
        name: name !== undefined ? name.trim() : undefined,
        decimalPlaces: decimalPlaces !== undefined ? parseInt(decimalPlaces) || 0 : undefined,
        status: status !== undefined ? status : undefined
      }
    })

    return res.status(200).json({ success: true, data: unit })
  } catch (err) {
    next(err)
  }
}

export const deleteUnit = async (req, res, next) => {
  try {
    const { id } = req.params
    await prisma.unit.delete({
      where: { id: parseInt(id) }
    })
    return res.status(200).json({ success: true, message: 'Unit deleted successfully.' })
  } catch (err) {
    next(err)
  }
}

import prisma from '../../database/client.js'
import { seedPrimaryGroupsIfNeeded } from './ledgerGroup.controller.js'


export const getCompanies = async (req, res, next) => {
  try {
    const { showDeleted, name, regType, gstin, pan, status, sortKey, sortDir } = req.query
    const userId = req.userId

    const where = { userId }

    if (showDeleted === 'true') {
      where.status = 'deleted'
    } else {
      where.status = { not: 'deleted' }
    }

    if (name) where.name = { contains: name, mode: 'insensitive' }
    if (regType) where.regType = regType
    if (gstin) where.gstin = { contains: gstin, mode: 'insensitive' }
    if (pan) where.pan = { contains: pan, mode: 'insensitive' }
    if (status && showDeleted !== 'true') where.status = status

    const orderBy = {}
    if (sortKey && sortKey !== 'null') {
      orderBy[sortKey] = sortDir === 'desc' ? 'desc' : 'asc'
    } else {
      orderBy.createdAt = 'desc'
    }

    const companies = await prisma.company.findMany({ where, orderBy })

    return res.status(200).json({ success: true, data: companies })
  } catch (err) {
    next(err)
  }
}

// GET ONE
export const getCompany = async (req, res, next) => {
  try {
    const { id } = req.params
    const userId = req.userId

    const company = await prisma.company.findFirst({
      where: { id: parseInt(id), userId }
    })
    if (!company) return res.status(404).json({ success: false, error: 'Company not found.' })
    return res.status(200).json({ success: true, data: company })
  } catch (err) {
    next(err)
  }
}

// CREATE
export const createCompany = async (req, res, next) => {
  try {
    const userId = req.userId
    const {
      name, regType, gstin, pan, address, pincode, city, state,
      stateCode, contact, email, validFrom, validTo,
      logoStyle1, stampStyle1, signStyle1,
      logoStyle2, stampStyle2, signStyle2
    } = req.body

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Company Name is required.' })
    }

    const company = await prisma.company.create({
      data: {
        userId,
        name: name.trim(),
        regType: regType || 'Regular',
        gstin: gstin || null,
        pan: pan || null,
        address: address || null,
        pincode: pincode || null,
        city: city || null,
        state: state || null,
        stateCode: stateCode || null,
        contact: contact || null,
        email: email || null,
        validFrom: validFrom || null,
        validTo: validTo || null,
        status: 'active',
        logoStyle1: logoStyle1 || null,
        stampStyle1: stampStyle1 || null,
        signStyle1: signStyle1 || null,
        logoStyle2: logoStyle2 || null,
        stampStyle2: stampStyle2 || null,
        signStyle2: signStyle2 || null
      }
    })

    // Automatically seed chart of accounts (ledger groups)
    await seedPrimaryGroupsIfNeeded(company.id)

    return res.status(201).json({ success: true, data: company })
  } catch (err) {
    next(err)
  }
}

// UPDATE
export const updateCompany = async (req, res, next) => {
  try {
    const { id } = req.params
    const userId = req.userId
    const {
      name, regType, gstin, pan, address, pincode, city, state,
      stateCode, contact, email, validFrom, validTo, status,
      logoStyle1, stampStyle1, signStyle1,
      logoStyle2, stampStyle2, signStyle2
    } = req.body

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Company Name is required.' })
    }

    // Verify ownership
    const existing = await prisma.company.findFirst({ where: { id: parseInt(id), userId } })
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Company not found.' })
    }

    const company = await prisma.company.update({
      where: { id: parseInt(id) },
      data: {
        name: name.trim(),
        regType: regType || 'Regular',
        gstin: gstin || null,
        pan: pan || null,
        address: address || null,
        pincode: pincode || null,
        city: city || null,
        state: state || null,
        stateCode: stateCode || null,
        contact: contact || null,
        email: email || null,
        validFrom: validFrom || null,
        validTo: validTo || null,
        status: status || 'active',
        logoStyle1: logoStyle1 || null,
        stampStyle1: stampStyle1 || null,
        signStyle1: signStyle1 || null,
        logoStyle2: logoStyle2 || null,
        stampStyle2: stampStyle2 || null,
        signStyle2: signStyle2 || null
      }
    })

    return res.status(200).json({ success: true, data: company })
  } catch (err) {
    next(err)
  }
}

// TOGGLE STATUS
export const toggleStatus = async (req, res, next) => {
  try {
    const { id } = req.params
    const userId = req.userId
    const { status } = req.body

    if (!['active', 'disabled'].includes(status)) {
      return res.status(400).json({ success: false, error: 'Invalid status value.' })
    }

    // Verify ownership
    const existing = await prisma.company.findFirst({ where: { id: parseInt(id), userId } })
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Company not found.' })
    }

    const company = await prisma.company.update({
      where: { id: parseInt(id) },
      data: { status }
    })

    return res.status(200).json({ success: true, data: company })
  } catch (err) {
    next(err)
  }
}

// OPEN COMPANY (set isOpened)
export const openCompany = async (req, res, next) => {
  try {
    const { id } = req.params
    const userId = req.userId

    // Verify ownership
    const existing = await prisma.company.findFirst({ where: { id: parseInt(id), userId } })
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Company not found.' })
    }

    // Reset all for this user
    await prisma.company.updateMany({
      where: { userId },
      data: { isOpened: false }
    })

    // Set selected
    const company = await prisma.company.update({
      where: { id: parseInt(id) },
      data: { isOpened: true }
    })

    return res.status(200).json({ success: true, data: company })
  } catch (err) {
    next(err)
  }
}

// SOFT DELETE
export const deleteCompany = async (req, res, next) => {
  try {
    const { id } = req.params
    const userId = req.userId
    const { deletedBy } = req.body

    // Verify ownership
    const existing = await prisma.company.findFirst({ where: { id: parseInt(id), userId } })
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Company not found.' })
    }

    const company = await prisma.company.update({
      where: { id: parseInt(id) },
      data: {
        status: 'deleted',
        deletedBy: deletedBy || 'Admin',
        isOpened: false
      }
    })

    return res.status(200).json({ success: true, data: company })
  } catch (err) {
    next(err)
  }
}

// HARD DELETE
export const permanentDelete = async (req, res, next) => {
  try {
    const { id } = req.params
    const userId = req.userId

    // Verify ownership
    const existing = await prisma.company.findFirst({ where: { id: parseInt(id), userId } })
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Company not found.' })
    }

    await prisma.company.delete({ where: { id: parseInt(id) } })

    return res.status(200).json({ success: true, message: 'Company permanently deleted.' })
  } catch (err) {
    next(err)
  }
}

// GET CURRENT OPENED COMPANY
export const getCurrentCompany = async (req, res, next) => {
  try {
    const userId = req.userId

    const company = await prisma.company.findFirst({
      where: { userId, isOpened: true, status: { not: 'deleted' } }
    })

    if (!company) {
      return res.status(200).json({ success: true, data: null, message: 'No company is currently opened.' })
    }

    return res.status(200).json({ success: true, data: company })
  } catch (err) {
    next(err)
  }
}

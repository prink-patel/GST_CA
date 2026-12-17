import prisma from '../../database/client.js'

const ledgerGroupInclude = {
  parent: { select: { id: true, name: true } }
}

const PRIMARY_GROUPS = [
  { name: 'Capital Account' },
  { name: 'Loans (Liability)' },
  { name: 'Current Liabilities' },
  { name: 'Fixed Assets' },
  { name: 'Investments' },
  { name: 'Current Assets' },
  { name: 'Cash' },
  { name: 'Sales' },
  { name: 'Purchase' },
  { name: 'Direct Incomes' },
  { name: 'Indirect Incomes' },
  { name: 'Direct Expenses' },
  { name: 'Indirect Expenses' },
]

export async function seedPrimaryGroupsIfNeeded(companyId) {
  const company = await prisma.company.findUnique({ where: { id: companyId } })
  if (!company) return false

  // 1. Seed primary groups
  for (const g of PRIMARY_GROUPS) {
    const existing = await prisma.ledgerGroup.findFirst({
      where: { companyId, name: g.name, status: { not: 'deleted' } }
    })
    if (!existing) {
      await prisma.ledgerGroup.create({
        data: {
          companyId,
          name: g.name,
          parentId: null,
          isPrimary: true,
          status: 'active'
        }
      })
    }
  }

  // 2. Fetch parent groups to attach sub-groups
  const capGroup = await prisma.ledgerGroup.findFirst({
    where: { companyId, name: 'Capital Account', status: { not: 'deleted' } }
  })
  const loanGroup = await prisma.ledgerGroup.findFirst({
    where: { companyId, name: 'Loans (Liability)', status: { not: 'deleted' } }
  })
  const caGroup = await prisma.ledgerGroup.findFirst({
    where: { companyId, name: 'Current Assets', status: { not: 'deleted' } }
  })
  const clGroup = await prisma.ledgerGroup.findFirst({
    where: { companyId, name: 'Current Liabilities', status: { not: 'deleted' } }
  })
  const deGroup = await prisma.ledgerGroup.findFirst({
    where: { companyId, name: 'Direct Expenses', status: { not: 'deleted' } }
  })
  const ieGroup = await prisma.ledgerGroup.findFirst({
    where: { companyId, name: 'Indirect Expenses', status: { not: 'deleted' } }
  })

  // 3. Seed essential CA financial sub-groups
  const subGroups = [
    { name: 'Reserves & Surplus', parentId: capGroup?.id },
    { name: 'Secured Loans', parentId: loanGroup?.id },
    { name: 'Unsecured Loans', parentId: loanGroup?.id },
    { name: 'Bank OD A/c', parentId: loanGroup?.id },
    { name: 'Sundry Debtors', parentId: caGroup?.id },
    { name: 'Bank Accounts', parentId: caGroup?.id },
    { name: 'Cash-in-Hand', parentId: caGroup?.id },
    { name: 'Deposits (Asset)', parentId: caGroup?.id },
    { name: 'Loans & Advances (Asset)', parentId: caGroup?.id },
    { name: 'Stock-in-Hand', parentId: caGroup?.id },
    { name: 'Sundry Creditors', parentId: clGroup?.id },
    { name: 'Duties & Taxes', parentId: clGroup?.id },
    { name: 'Provisions', parentId: clGroup?.id },
    { name: 'Freight & Cartage', parentId: deGroup?.id },
    { name: 'Office Expenses', parentId: ieGroup?.id },
    { name: 'Rent Expenses', parentId: ieGroup?.id },
    { name: 'Salary Expenses', parentId: ieGroup?.id },
  ]

  for (const sub of subGroups) {
    if (!sub.parentId) continue
    const existing = await prisma.ledgerGroup.findFirst({
      where: { companyId, name: sub.name, status: { not: 'deleted' } }
    })
    if (!existing) {
      await prisma.ledgerGroup.create({
        data: {
          companyId,
          name: sub.name,
          parentId: sub.parentId,
          isPrimary: false,
          status: 'active'
        }
      })
    }
  }

  return true
}

// Collect all descendant IDs recursively by parentId
async function getAllDescendantIds(companyId, parentId) {
  const descendants = []
  const queue = [parentId]
  while (queue.length > 0) {
    const current = queue.shift()
    const children = await prisma.ledgerGroup.findMany({
      where: { companyId, parentId: current },
      select: { id: true }
    })
    for (const child of children) {
      descendants.push(child.id)
      queue.push(child.id)
    }
  }
  return descendants
}

// GET ALL
export const getLedgerGroups = async (req, res, next) => {
  try {
    const { companyId, showDeleted, name, status, sortKey, sortDir } = req.query

    if (!companyId) {
      return res.status(400).json({ success: false, error: 'Company ID is required.' })
    }

    const cid = parseInt(companyId)
    if (isNaN(cid) || cid <= 0) {
      return res.status(400).json({ success: false, error: 'Invalid Company ID.' })
    }

    const companyExists = await seedPrimaryGroupsIfNeeded(cid)
    if (!companyExists) {
      return res.status(404).json({ success: false, error: 'Company not found.' })
    }

    const where = { companyId: cid }

    if (showDeleted === 'true') {
      where.status = 'deleted'
    } else {
      where.status = { not: 'deleted' }
    }

    if (name)                          where.name   = { contains: name, mode: 'insensitive' }
    if (status && showDeleted !== 'true') where.status = status

    const orderBy = {}
    if (sortKey && sortKey !== 'null') {
      orderBy[sortKey] = sortDir === 'desc' ? 'desc' : 'asc'
    } else {
      orderBy.createdAt = 'asc'
    }

    const groups = await prisma.ledgerGroup.findMany({
      where,
      orderBy,
      include: ledgerGroupInclude
    })

    const data = groups.map((g) => ({
      ...g,
      parentName: g.parent?.name ?? null
    }))

    return res.status(200).json({ success: true, data })
  } catch (err) {
    next(err)
  }
}

// GET ONE
export const getLedgerGroup = async (req, res, next) => {
  try {
    const { id } = req.params
    const group = await prisma.ledgerGroup.findUnique({
      where: { id: parseInt(id) },
      include: ledgerGroupInclude
    })
    if (!group) return res.status(404).json({ success: false, error: 'Ledger group not found.' })
    return res.status(200).json({ success: true, data: { ...group, parentName: group.parent?.name ?? null } })
  } catch (err) {
    next(err)
  }
}

// CREATE
export const createLedgerGroup = async (req, res, next) => {
  try {
    const { companyId, name, parentId } = req.body

    if (!companyId) {
      return res.status(400).json({ success: false, error: 'Company ID is required.' })
    }
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Group Name is required.' })
    }

    const cid = parseInt(companyId)
    const company = await prisma.company.findUnique({ where: { id: cid } })
    if (!company) {
      return res.status(404).json({ success: false, error: 'Company not found.' })
    }

    const group = await prisma.ledgerGroup.create({
      data: {
        companyId: cid,
        name:      name.trim(),
        parentId:  parentId ? parseInt(parentId) : null,
        isPrimary: false,
        status:    'active'
      },
      include: ledgerGroupInclude
    })

    return res.status(201).json({
      success: true,
      data: { ...group, parentName: group.parent?.name ?? null }
    })
  } catch (err) {
    next(err)
  }
}

// UPDATE
export const updateLedgerGroup = async (req, res, next) => {
  try {
    const { id } = req.params
    const { name, parentId, status } = req.body

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Group Name is required.' })
    }

    const existing = await prisma.ledgerGroup.findUnique({ where: { id: parseInt(id) } })
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Ledger group not found.' })
    }
    if (existing.isPrimary) {
      return res.status(403).json({ success: false, error: 'Primary groups cannot be edited.' })
    }

    const group = await prisma.ledgerGroup.update({
      where: { id: parseInt(id) },
      data: {
        name:     name.trim(),
        parentId: parentId ? parseInt(parentId) : null,
        status:   status || 'active'
      },
      include: ledgerGroupInclude
    })

    // Update ledger.group string if name changed (ledger still uses string)
    if (existing.name !== name.trim()) {
      await prisma.ledger.updateMany({
        where: { companyId: existing.companyId, group: existing.name },
        data:  { group: name.trim() }
      })
    }

    return res.status(200).json({
      success: true,
      data: { ...group, parentName: group.parent?.name ?? null }
    })
  } catch (err) {
    next(err)
  }
}

// SOFT DELETE (with cascade)
export const deleteLedgerGroup = async (req, res, next) => {
  try {
    const { id } = req.params
    const { deletedBy, cascade } = req.body

    const existing = await prisma.ledgerGroup.findUnique({ where: { id: parseInt(id) } })
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Ledger group not found.' })
    }
    if (existing.isPrimary) {
      return res.status(403).json({ success: false, error: 'Primary groups cannot be deleted.' })
    }

    const descendantIds  = await getAllDescendantIds(existing.companyId, existing.id)
    const allIds         = [existing.id, ...descendantIds]

    // Get all names for ledger check
    const allGroups = await prisma.ledgerGroup.findMany({
      where: { id: { in: allIds } },
      select: { name: true }
    })
    const allNames = allGroups.map((g) => g.name)

    const ledgerExists = await prisma.ledger.findFirst({
      where: {
        companyId: existing.companyId,
        group:     { in: allNames },
        status:    { not: 'deleted' }
      }
    })
    if (ledgerExists) {
      return res.status(400).json({
        success: false,
        error: `Cannot delete: one or more ledgers exist in "${ledgerExists.group}". Remove all ledgers from this group and its sub-groups first.`
      })
    }

    if (!cascade) {
      const childExists = await prisma.ledgerGroup.findFirst({
        where: { parentId: existing.id, status: { not: 'deleted' } }
      })
      if (childExists) {
        return res.status(400).json({
          success: false,
          error: 'Cannot delete: this group has child groups. Delete children first or use cascade delete.'
        })
      }
    }

    await prisma.ledgerGroup.updateMany({
      where: { id: { in: allIds } },
      data:  { status: 'deleted', deletedBy: deletedBy || 'Admin' }
    })

    return res.status(200).json({ success: true, message: `Deleted ${allIds.length} group(s).` })
  } catch (err) {
    next(err)
  }
}

// HARD DELETE
export const permanentDeleteLedgerGroup = async (req, res, next) => {
  try {
    const { id } = req.params
    await prisma.ledgerGroup.delete({ where: { id: parseInt(id) } })
    return res.status(200).json({ success: true, message: 'Ledger group permanently deleted.' })
  } catch (err) {
    next(err)
  }
}
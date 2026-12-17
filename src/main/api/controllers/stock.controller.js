import prisma from '../../database/client.js'

export const getStockSummary = async (req, res, next) => {
  try {
    const { companyId, groupId, search } = req.query
    if (!companyId) {
      return res.status(400).json({ success: false, error: 'Company ID is required.' })
    }

    const cid = parseInt(companyId)

    // Build filter
    const where = {
      companyId: cid,
      deletedBy: null
    }

    if (groupId) {
      where.groupId = parseInt(groupId)
    }

    if (search && search.trim()) {
      const s = search.trim().toLowerCase()
      where.OR = [
        { name: { contains: s, mode: 'insensitive' } },
        { sku: { contains: s, mode: 'insensitive' } },
        { hsn: { contains: s, mode: 'insensitive' } },
        { shortName: { contains: s, mode: 'insensitive' } }
      ]
    }

    // Get all items with group
    const items = await prisma.item.findMany({
      where,
      include: {
        group: { select: { id: true, name: true } }
      },
      orderBy: { name: 'asc' }
    })

    // Get all transItems for this company across non-deleted transactions
    const transItems = await prisma.transItem.findMany({
      where: {
        transBook: {
          companyId: cid,
          isDeleted: false
        },
        itemId: { not: null }
      },
      select: {
        itemId: true,
        itemQty: true,
        transBook: {
          select: {
            transType: true
          }
        }
      }
    })

    // Aggregate movements per item
    const movements = {}
    transItems.forEach(ti => {
      const iId = ti.itemId
      if (!movements[iId]) {
        movements[iId] = { inward: 0, outward: 0 }
      }
      const qty = parseFloat(ti.itemQty) || 0
      const type = ti.transBook?.transType

      if (type === 'Purchase' || type === 'SalesReturn') {
        movements[iId].inward += qty
      } else if (type === 'Sales' || type === 'PurchaseReturn') {
        movements[iId].outward += qty
      }
    })

    let totalValuation = 0
    let totalItemsCount = items.length
    let inStockCount = 0
    let lowStockCount = 0
    let outOfStockCount = 0

    const summary = items.map(item => {
      const opening = parseFloat(item.opQty) || 0
      const inward = movements[item.id]?.inward || 0
      const outward = movements[item.id]?.outward || 0
      const closing = opening + inward - outward

      const rate = parseFloat(item.valRate) || parseFloat(item.purchasePrice) || 0
      const value = Math.max(0, closing * rate)
      totalValuation += value

      const reorder = parseFloat(item.reorder) || 0
      let stockStatus = 'In Stock'
      if (closing <= 0) {
        stockStatus = 'Out of Stock'
        outOfStockCount++
      } else if (reorder > 0 && closing <= reorder) {
        stockStatus = 'Low Stock'
        lowStockCount++
      } else {
        inStockCount++
      }

      return {
        id: item.id,
        name: item.name,
        sku: item.sku || '—',
        hsn: item.hsn || '—',
        groupName: item.group?.name || 'General',
        uom: item.uom || 'NOS',
        gst: item.gst || '18.00',
        purchasePrice: parseFloat(item.purchasePrice) || 0,
        salesPrice: parseFloat(item.salesPrice) || 0,
        reorderLevel: reorder,
        openingQty: opening,
        inwardQty: inward,
        outwardQty: outward,
        closingQty: closing,
        valuationRate: rate,
        stockValue: value,
        status: stockStatus
      }
    })

    return res.status(200).json({
      success: true,
      data: {
        items: summary,
        stats: {
          totalItems: totalItemsCount,
          inStock: inStockCount,
          lowStock: lowStockCount,
          outOfStock: outOfStockCount,
          totalValuation
        }
      }
    })
  } catch (err) {
    next(err)
  }
}

export const getItemStockLedger = async (req, res, next) => {
  try {
    const { itemId } = req.params
    const { companyId } = req.query

    if (!itemId) return res.status(400).json({ success: false, error: 'Item ID is required.' })

    const iId = parseInt(itemId)
    const item = await prisma.item.findUnique({
      where: { id: iId },
      include: { group: true }
    })

    if (!item) return res.status(404).json({ success: false, error: 'Item not found.' })

    const transactions = await prisma.transItem.findMany({
      where: {
        itemId: iId,
        transBook: {
          isDeleted: false
        }
      },
      include: {
        transBook: {
          include: {
            crLedger: { select: { id: true, name: true } },
            drLedger: { select: { id: true, name: true } }
          }
        }
      },
      orderBy: {
        transBook: {
          transDate: 'asc'
        }
      }
    })

    let runningBalance = parseFloat(item.opQty) || 0
    const ledger = [
      {
        id: 'opening',
        date: item.createdAt?.toISOString().split('T')[0] || '',
        transType: 'Opening Stock',
        docNo: 'OPENING',
        party: '—',
        inQty: runningBalance,
        outQty: 0,
        balance: runningBalance,
        rate: parseFloat(item.purchasePrice) || 0
      }
    ]

    transactions.forEach(t => {
      const tb = t.transBook
      const qty = parseFloat(t.itemQty) || 0
      const type = tb?.transType
      let inQty = 0
      let outQty = 0

      if (type === 'Purchase' || type === 'SalesReturn') {
        inQty = qty
        runningBalance += qty
      } else if (type === 'Sales' || type === 'PurchaseReturn') {
        outQty = qty
        runningBalance -= qty
      }

      const party = type === 'Purchase' || type === 'PurchaseReturn' ? (tb?.crLedger?.name || tb?.drLedger?.name) : (tb?.drLedger?.name || tb?.crLedger?.name)

      ledger.push({
        id: t.id,
        date: tb?.transDate || '',
        transType: type,
        docNo: tb?.docNo || tb?.inwardNo || '—',
        party: party || '—',
        inQty,
        outQty,
        balance: runningBalance,
        rate: parseFloat(t.itemRate) || 0
      })
    })

    return res.status(200).json({
      success: true,
      data: {
        item,
        ledger,
        currentStock: runningBalance
      }
    })
  } catch (err) {
    next(err)
  }
}

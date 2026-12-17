import prisma from '../../database/client.js'

export const getExpenses = async (req, res, next) => {
  try {
    const { companyId, showDeleted } = req.query
    if (!companyId) {
      return res.status(400).json({ success: false, error: 'Company ID is required.' })
    }

    const cid = parseInt(companyId)
    const isDeleted = showDeleted === 'true'

    const records = await prisma.transBook.findMany({
      where: {
        companyId: cid,
        transType: 'Expense',
        isDeleted
      },
      orderBy: { id: 'desc' },
      include: {
        drLedger: { select: { id: true, name: true, group: true } },
        crLedger: { select: { id: true, name: true, group: true } },
        paymentModes: true,
        transItems: true
      }
    })

    const formatted = records.map(r => {
      const pmtMode = r.paymentModes?.[0]?.mode || (r.crLedger?.name?.toLowerCase().includes('cash') ? 'Paid - Cash' : (r.crLedger?.name ? 'Paid - Bank' : 'Unpaid / Payable'))
      return {
        id: r.id,
        date: r.transDate,
        voucherNo: r.docNo,
        primaryLedger: r.drLedger?.name || 'Expense',
        vendor: r.crLedger?.name || '',
        totalAmt: r.netAmount || 0,
        paymentStatus: pmtMode,
        remarks: r.transRemark || '',
        billNo: r.inwardNo || '',
        drLedgerId: r.drLedgerId,
        crLedgerId: r.crLedgerId,
        paymentModes: r.paymentModes,
        items: r.transItems
      }
    })

    return res.status(200).json({ success: true, data: formatted })
  } catch (err) {
    next(err)
  }
}

export const getExpenseById = async (req, res, next) => {
  try {
    const { id } = req.params
    const record = await prisma.transBook.findUnique({
      where: { id: parseInt(id) },
      include: {
        drLedger: true,
        crLedger: true,
        paymentModes: true,
        transItems: true
      }
    })

    if (!record) {
      return res.status(404).json({ success: false, error: 'Expense record not found.' })
    }

    return res.status(200).json({ success: true, data: record })
  } catch (err) {
    next(err)
  }
}

export const getNextExpenseVoucherNo = async (req, res, next) => {
  try {
    const { companyId, prefix = 'EXP-', startSeq = '26001' } = req.query
    if (!companyId) return res.status(400).json({ success: false, error: 'Company ID is required.' })

    const cid = parseInt(companyId)
    const fallbackSeq = parseInt(startSeq) || 26001

    const records = await prisma.transBook.findMany({
      where: {
        companyId: cid,
        transType: 'Expense',
        docNo: { startsWith: prefix }
      },
      select: { docNo: true }
    })

    let maxSeq = 0
    records.forEach(r => {
      if (!r.docNo) return
      const numPart = r.docNo.substring(prefix.length).replace(/\D/g, '')
      const num = parseInt(numPart)
      if (!isNaN(num) && num > maxSeq) maxSeq = num
    })

    const nextSeq = maxSeq > 0 ? maxSeq + 1 : fallbackSeq

    return res.status(200).json({
      success: true,
      data: {
        nextVoucherNo: `${prefix}${nextSeq}`,
        nextSeq
      }
    })
  } catch (err) {
    next(err)
  }
}

export const createExpense = async (req, res, next) => {
  try {
    const {
      companyId,
      docNo,
      transDate,
      drLedgerId,
      crLedgerId,
      inwardNo,
      transRemark,
      netAmount,
      paymentModes = [],
      expRows = []
    } = req.body

    if (!companyId) return res.status(400).json({ success: false, error: 'Company ID is required.' })
    if (!docNo || !docNo.trim()) return res.status(400).json({ success: false, error: 'Voucher Number is required.' })

    const totalAmt = parseFloat(netAmount) || 0

    const record = await prisma.transBook.create({
      data: {
        companyId: parseInt(companyId),
        transType: 'Expense',
        docNo: docNo.trim(),
        transDate: transDate || new Date().toISOString().split('T')[0],
        drLedgerId: drLedgerId ? parseInt(drLedgerId) : null,
        crLedgerId: crLedgerId ? parseInt(crLedgerId) : null,
        inwardNo: inwardNo ? inwardNo.trim() : null,
        transRemark: transRemark ? transRemark.trim() : null,
        netAmount: totalAmt,
        paymentModes: {
          create: paymentModes.map((pm, idx) => ({
            mode: pm.mode || 'Cash',
            amount: parseFloat(pm.amount) || 0,
            refNo: pm.refNo || null,
            bankName: pm.bankLedger || null,
            sortOrder: idx
          }))
        },
        transItems: {
          create: expRows.map((item, idx) => ({
            itemName: item.ledger || 'Expense Item',
            itemRemark: item.particulars || null,
            itemRate: parseFloat(item.baseAmt) || 0,
            itemTaxrate: parseFloat(item.gst) || 0,
            itemTaxAmt: ((parseFloat(item.baseAmt) || 0) * (parseFloat(item.gst) || 0)) / 100,
            itemTotal: (parseFloat(item.baseAmt) || 0) * (1 + (parseFloat(item.gst) || 0) / 100),
            sortOrder: idx
          }))
        }
      },
      include: {
        paymentModes: true,
        transItems: true
      }
    })

    return res.status(201).json({ success: true, data: record })
  } catch (err) {
    next(err)
  }
}

export const updateExpense = async (req, res, next) => {
  try {
    const { id } = req.params
    const {
      transDate,
      drLedgerId,
      crLedgerId,
      inwardNo,
      transRemark,
      netAmount,
      paymentModes = [],
      expRows = []
    } = req.body

    const txId = parseInt(id)
    const totalAmt = parseFloat(netAmount) || 0

    // Delete old payment modes and items
    await prisma.paymentMode.deleteMany({ where: { transId: txId } })
    await prisma.transItem.deleteMany({ where: { transId: txId } })

    const updated = await prisma.transBook.update({
      where: { id: txId },
      data: {
        transDate: transDate || undefined,
        drLedgerId: drLedgerId ? parseInt(drLedgerId) : null,
        crLedgerId: crLedgerId ? parseInt(crLedgerId) : null,
        inwardNo: inwardNo !== undefined ? (inwardNo ? inwardNo.trim() : null) : undefined,
        transRemark: transRemark !== undefined ? (transRemark ? transRemark.trim() : null) : undefined,
        netAmount: totalAmt,
        paymentModes: {
          create: paymentModes.map((pm, idx) => ({
            mode: pm.mode || 'Cash',
            amount: parseFloat(pm.amount) || 0,
            refNo: pm.refNo || null,
            bankName: pm.bankLedger || null,
            sortOrder: idx
          }))
        },
        transItems: {
          create: expRows.map((item, idx) => ({
            itemName: item.ledger || 'Expense Item',
            itemRemark: item.particulars || null,
            itemRate: parseFloat(item.baseAmt) || 0,
            itemTaxrate: parseFloat(item.gst) || 0,
            itemTaxAmt: ((parseFloat(item.baseAmt) || 0) * (parseFloat(item.gst) || 0)) / 100,
            itemTotal: (parseFloat(item.baseAmt) || 0) * (1 + (parseFloat(item.gst) || 0) / 100),
            sortOrder: idx
          }))
        }
      },
      include: {
        paymentModes: true,
        transItems: true
      }
    })

    return res.status(200).json({ success: true, data: updated })
  } catch (err) {
    next(err)
  }
}

export const deleteExpense = async (req, res, next) => {
  try {
    const { id } = req.params
    const { deletedBy = 'Admin' } = req.body

    await prisma.transBook.update({
      where: { id: parseInt(id) },
      data: {
        isDeleted: true,
        deletedBy
      }
    })

    return res.status(200).json({ success: true, message: 'Expense deleted successfully.' })
  } catch (err) {
    next(err)
  }
}

export const permanentDeleteExpense = async (req, res, next) => {
  try {
    const { id } = req.params
    await prisma.transBook.delete({
      where: { id: parseInt(id) }
    })
    return res.status(200).json({ success: true, message: 'Expense permanently deleted.' })
  } catch (err) {
    next(err)
  }
}

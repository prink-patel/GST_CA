import prisma from '../../database/client.js'
import { scanPartyDocumentWithLocalOcr } from '../services/documentAuditor.service.js'

// GET ALL
export const getLedgers = async (req, res, next) => {
  try {
    const { companyId, showDeleted, name, group, status, sortKey, sortDir } = req.query

    if (!companyId) {
      return res.status(400).json({ success: false, error: 'Company ID is required.' })
    }

    const where = { companyId: parseInt(companyId) }

    if (showDeleted === 'true') {
      where.status = 'deleted'
    } else {
      where.status = { not: 'deleted' }
    }

    if (name) where.name = { contains: name, mode: 'insensitive' }
    if (group) where.group = { contains: group, mode: 'insensitive' }
    if (status && showDeleted !== 'true') where.status = status

    const orderBy = {}
    if (sortKey && sortKey !== 'null') {
      orderBy[sortKey] = sortDir === 'desc' ? 'desc' : 'asc'
    } else {
      orderBy.createdAt = 'desc'
    }

    const ledgers = await prisma.ledger.findMany({
      where,
      orderBy,
      include: {
        ledgerGroup: true
      }
    })

    // Compute live Dr/Cr closing balance from active TransBook entries
    const cid = parseInt(companyId)
    const [drSums, crSums] = await Promise.all([
      prisma.transBook.groupBy({
        by: ['drLedgerId'],
        where: { companyId: cid, isDeleted: false, drLedgerId: { not: null } },
        _sum: { netAmount: true }
      }),
      prisma.transBook.groupBy({
        by: ['crLedgerId'],
        where: { companyId: cid, isDeleted: false, crLedgerId: { not: null } },
        _sum: { netAmount: true }
      })
    ])

    const drMap = new Map(drSums.map((r) => [r.drLedgerId, Number(r._sum.netAmount || 0)]))
    const crMap = new Map(crSums.map((r) => [r.crLedgerId, Number(r._sum.netAmount || 0)]))

    const enriched = ledgers.map((l) => {
      const openSign = l.balType === 'Cr' ? -1 : 1
      const openSigned = openSign * (Number(l.openingBal) || 0)
      const totalDr = drMap.get(l.id) || 0
      const totalCr = crMap.get(l.id) || 0
      const netSigned = openSigned + totalDr - totalCr
      return {
        ...l,
        currentBal: Math.round(Math.abs(netSigned) * 100) / 100,
        currentBalType: netSigned >= 0 ? 'Dr' : 'Cr',
        totalDr: Math.round(totalDr * 100) / 100,
        totalCr: Math.round(totalCr * 100) / 100
      }
    })

    return res.status(200).json({ success: true, data: enriched })
  } catch (err) {
    next(err)
  }
}

// GET ONE
export const getLedger = async (req, res, next) => {
  try {
    const { id } = req.params
    const ledger = await prisma.ledger.findUnique({
      where: { id: parseInt(id) },
      include: {
        ledgerGroup: true
      }
    })
    if (!ledger) return res.status(404).json({ success: false, error: 'Ledger not found.' })
    return res.status(200).json({ success: true, data: ledger })
  } catch (err) {
    next(err)
  }
}

// CREATE
export const createLedger = async (req, res, next) => {
  try {
    const {
      companyId,
      ledgerGroupId,
      name,
      shortName,
      group,
      openingBal,
      balType,
      regType,
      gstin,
      pan,
      address,
      city,
      state,
      mobile,
      contactPerson,
      email,
      accountNo,
      ifscCode,
      upiCode,
      bankAddress,
      bankContact,
      bankMobile,
      creditLimit,
      creditDays,
      msmeType,
      udyamRegNo,
      msmeActivity,
      status
    } = req.body

    if (!companyId) {
      return res.status(400).json({ success: false, error: 'Company ID is required.' })
    }

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Ledger Name is required.' })
    }

    if (!group || !group.trim()) {
      return res.status(400).json({ success: false, error: 'Under Group is required.' })
    }

    const ledger = await prisma.ledger.create({
      data: {
        companyId: parseInt(companyId),
        ledgerGroupId: ledgerGroupId ? parseInt(ledgerGroupId) : null,
        name: name.trim(),
        shortName: shortName || null,
        group: group.trim(),
        openingBal: parseFloat(openingBal) || 0,
        balType: balType || null,
        regType: regType || 'Regular',
        gstin: gstin || null,
        pan: pan || null,
        address: address || null,
        city: city || null,
        state: state || null,
        mobile: mobile || null,
        contactPerson: contactPerson || null,
        email: email || null,
        accountNo: accountNo || null,
        ifscCode: ifscCode || null,
        upiCode: upiCode || null,
        bankAddress: bankAddress || null,
        bankContact: bankContact || null,
        bankMobile: bankMobile || null,
        creditLimit: creditLimit || null,
        creditDays: creditDays || null,
        msmeType: msmeType || null,
        udyamRegNo: udyamRegNo || null,
        msmeActivity: msmeActivity || null,
        status: status || 'active'
      }
    })

    return res.status(201).json({ success: true, data: ledger })
  } catch (err) {
    next(err)
  }
}

// UPDATE
export const updateLedger = async (req, res, next) => {
  try {
    const { id } = req.params
    const {
      ledgerGroupId,
      name,
      shortName,
      group,
      openingBal,
      balType,
      regType,
      gstin,
      pan,
      address,
      city,
      state,
      mobile,
      contactPerson,
      email,
      accountNo,
      ifscCode,
      upiCode,
      bankAddress,
      bankContact,
      bankMobile,
      creditLimit,
      creditDays,
      msmeType,
      udyamRegNo,
      msmeActivity,
      status
    } = req.body

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Ledger Name is required.' })
    }

    if (!group || !group.trim()) {
      return res.status(400).json({ success: false, error: 'Under Group is required.' })
    }

    const ledger = await prisma.ledger.update({
      where: { id: parseInt(id) },
      data: {
        ledgerGroupId: ledgerGroupId ? parseInt(ledgerGroupId) : null,
        name: name.trim(),
        shortName: shortName || null,
        group: group.trim(),
        openingBal: parseFloat(openingBal) || 0,
        balType: balType || null,
        regType: regType || 'Regular',
        gstin: gstin || null,
        pan: pan || null,
        address: address || null,
        city: city || null,
        state: state || null,
        mobile: mobile || null,
        contactPerson: contactPerson || null,
        email: email || null,
        accountNo: accountNo || null,
        ifscCode: ifscCode || null,
        upiCode: upiCode || null,
        bankAddress: bankAddress || null,
        bankContact: bankContact || null,
        bankMobile: bankMobile || null,
        creditLimit: creditLimit || null,
        creditDays: creditDays || null,
        msmeType: msmeType || null,
        udyamRegNo: udyamRegNo || null,
        msmeActivity: msmeActivity || null,
        status: status || 'active'
      }
    })

    return res.status(200).json({ success: true, data: ledger })
  } catch (err) {
    next(err)
  }
}

// SOFT DELETE
export const deleteLedger = async (req, res, next) => {
  try {
    const { id } = req.params
    const { deletedBy } = req.body

    const ledger = await prisma.ledger.update({
      where: { id: parseInt(id) },
      data: {
        status: 'deleted',
        deletedBy: deletedBy || 'Admin'
      }
    })

    return res.status(200).json({ success: true, data: ledger })
  } catch (err) {
    next(err)
  }
}

// HARD DELETE
export const permanentDeleteLedger = async (req, res, next) => {
  try {
    const { id } = req.params

    await prisma.ledger.delete({ where: { id: parseInt(id) } })

    return res.status(200).json({ success: true, message: 'Ledger permanently deleted.' })
  } catch (err) {
    next(err)
  }
}

// GET PARTY / ACCOUNT STATEMENT (Double-Entry Dr/Cr + Running Balance)
export const getLedgerStatement = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id)
    const { companyId, from = '', to = '' } = req.query

    const ledger = await prisma.ledger.findUnique({
      where: { id },
      include: { ledgerGroup: true }
    })
    if (!ledger) {
      return res.status(404).json({ success: false, error: 'Ledger not found.' })
    }

    const cid = companyId ? parseInt(companyId) : ledger.companyId
    const txList = await prisma.transBook.findMany({
      where: {
        companyId: cid,
        isDeleted: false,
        OR: [{ drLedgerId: id }, { crLedgerId: id }]
      },
      include: {
        drLedger: { select: { id: true, name: true, group: true } },
        crLedger: { select: { id: true, name: true, group: true } }
      },
      orderBy: [{ transDate: 'asc' }, { id: 'asc' }]
    })

    const openSign = ledger.balType === 'Cr' ? -1 : 1
    let runningSigned = openSign * (Number(ledger.openingBal) || 0)

    const entries = []
    let totalDebit = 0
    let totalCredit = 0

    for (const tx of txList) {
      const txDate = tx.transDate || ''
      const isDr = tx.drLedgerId === id
      const isCr = tx.crLedgerId === id
      const amt = Number(tx.netAmount) || 0

      if (from && txDate && txDate < from) {
        if (isDr) runningSigned += amt
        if (isCr) runningSigned -= amt
        continue
      }
      if (to && txDate && txDate > to) {
        continue
      }

      const debit = isDr ? amt : 0
      const credit = isCr ? amt : 0
      runningSigned += debit - credit
      totalDebit += debit
      totalCredit += credit

      const opposite = isDr
        ? tx.crLedger?.name || tx.transType
        : tx.drLedger?.name || tx.transType

      entries.push({
        id: tx.id,
        date: txDate,
        transType: tx.transType,
        docNo: tx.docNo || tx.inwardNo || `#${tx.id}`,
        particulars: opposite,
        remark: tx.transRemark || '',
        debit: Math.round(debit * 100) / 100,
        credit: Math.round(credit * 100) / 100,
        runningBal: Math.round(Math.abs(runningSigned) * 100) / 100,
        runningBalType: runningSigned >= 0 ? 'Dr' : 'Cr'
      })
    }

    // Recompute opening balance at start of filtered window
    const netPeriodDelta = totalDebit - totalCredit
    const periodOpeningSigned = runningSigned - netPeriodDelta

    return res.status(200).json({
      success: true,
      data: {
        ledger: {
          id: ledger.id,
          name: ledger.name,
          group: ledger.group,
          gstin: ledger.gstin,
          regType: ledger.regType,
          state: ledger.state
        },
        openingBalance: Math.round(Math.abs(periodOpeningSigned) * 100) / 100,
        openingBalType: periodOpeningSigned >= 0 ? 'Dr' : 'Cr',
        entries,
        totalDebit: Math.round(totalDebit * 100) / 100,
        totalCredit: Math.round(totalCredit * 100) / 100,
        closingBalance: Math.round(Math.abs(runningSigned) * 100) / 100,
        closingBalType: runningSigned >= 0 ? 'Dr' : 'Cr'
      }
    })
  } catch (err) {
    next(err)
  }
}

// SCAN SUNDRY CREDITOR / DEBTOR PDF OR IMAGE (LOCAL OCR + OLLAMA)
export const scanPartyPdf = async (req, res, next) => {
  try {
    const {
      companyId,
      fileBase64,
      pageImages,
      mimeType,
      defaultGroup = 'Sundry Creditors',
      mode = 'auto',
      model,
      ollamaUrl
    } = req.body

    if (!companyId) {
      return res.status(400).json({ success: false, error: 'Company ID is required.' })
    }

    const result = await scanPartyDocumentWithLocalOcr({
      fileBase64,
      pageImages,
      mimeType,
      defaultGroup,
      mode,
      model,
      ollamaUrl
    })

    return res.status(200).json({ success: true, data: result })
  } catch (err) {
    next(err)
  }
}

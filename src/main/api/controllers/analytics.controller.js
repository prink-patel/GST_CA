import prisma from '../../database/client.js'

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100

/**
 * GET /api/analytics/summary?companyId=...&from=...&to=...
 * Computes Item-wise sales/price/profit, Party-wise sales/purchase/outstanding/profit,
 * GST Output vs Input ITC summary, and CA Financial Advisor recommendations.
 */
export const getBusinessAnalytics = async (req, res, next) => {
  try {
    const { companyId, from = '', to = '' } = req.query
    if (!companyId) {
      return res.status(400).json({ success: false, error: 'Company ID is required.' })
    }
    const cid = parseInt(companyId)

    const [company, items, ledgers, transactions] = await Promise.all([
      prisma.company.findUnique({ where: { id: cid } }),
      prisma.item.findMany({ where: { companyId: cid, status: { not: 'deleted' } } }),
      prisma.ledger.findMany({ where: { companyId: cid, status: { not: 'deleted' } } }),
      prisma.transBook.findMany({
        where: { companyId: cid, isDeleted: false },
        include: {
          transItems: true,
          salesTransaction: true,
          purchaseTransaction: true
        },
        orderBy: [{ transDate: 'asc' }, { id: 'asc' }]
      })
    ])

    const inRange = (d) => {
      if (!d) return true
      if (from && d < from) return false
      if (to && d > to) return false
      return true
    }

    // 1. Build weighted-average purchase cost map per item
    const itemCostAgg = new Map()
    for (const tx of transactions) {
      if (tx.transType !== 'Purchase') continue
      for (const ti of tx.transItems || []) {
        const key = ti.itemId || ti.itemName
        if (!key) continue
        const qty = Number(ti.itemQty) || 0
        const rate = Number(ti.itemRate) || 0
        const prev = itemCostAgg.get(key) || { qty: 0, totalCost: 0 }
        prev.qty += qty
        prev.totalCost += qty * rate
        itemCostAgg.set(key, prev)
      }
    }

    const itemMasterMap = new Map(items.map((it) => [it.id, it]))
    const getUnitCost = (ti) => {
      const agg = itemCostAgg.get(ti.itemId) || itemCostAgg.get(ti.itemName)
      if (agg && agg.qty > 0) return agg.totalCost / agg.qty
      const master = ti.itemId ? itemMasterMap.get(ti.itemId) : null
      return Number(master?.purchasePrice || master?.valRate || 0)
    }

    // 2. Totals & Item-wise / Party-wise aggregation
    let totalSales = 0
    let totalSalesReturn = 0
    let totalPurchases = 0
    let totalPurchaseReturn = 0
    let totalExpenses = 0
    let outputGst = 0
    let inputGst = 0
    let totalCogs = 0

    const itemStatsMap = new Map()
    const partyStatsMap = new Map()

    const ensureParty = (ledgerId) => {
      if (!ledgerId) return null
      if (!partyStatsMap.has(ledgerId)) {
        const l = ledgers.find((x) => x.id === ledgerId)
        if (!l) return null
        const openSign = l.balType === 'Cr' ? -1 : 1
        partyStatsMap.set(ledgerId, {
          ledgerId: l.id,
          name: l.name,
          group: l.group,
          gstin: l.gstin || '',
          regType: l.regType || 'Regular',
          creditDays: parseInt(l.creditDays) || 0,
          salesTotal: 0,
          purchaseTotal: 0,
          receiptTotal: 0,
          paymentTotal: 0,
          estimatedProfit: 0,
          runningSigned: openSign * (Number(l.openingBal) || 0)
        })
      }
      return partyStatsMap.get(ledgerId)
    }

    // Initialize all Sundry Debtors & Creditors so balances include opening + all periods
    for (const l of ledgers) {
      if (
        l.group?.toLowerCase().includes('sundry debtors') ||
        l.group?.toLowerCase().includes('sundry creditors')
      ) {
        ensureParty(l.id)
      }
    }

    const todayMs = Date.now()
    let rule37RiskAmount = 0
    let rule37BillsCount = 0

    for (const tx of transactions) {
      const amt = Number(tx.netAmount) || 0
      const drParty = ensureParty(tx.drLedgerId)
      const crParty = ensureParty(tx.crLedgerId)
      if (drParty) drParty.runningSigned += amt
      if (crParty) crParty.runningSigned -= amt

      if (!inRange(tx.transDate)) continue

      if (tx.transType === 'Sales') {
        totalSales += amt
        if (crParty) crParty.salesTotal += amt
        let txProfit = 0

        for (const ti of tx.transItems || []) {
          const qty = Number(ti.itemQty) || 0
          const rate = Number(ti.itemRate) || 0
          const taxAmt = Number(ti.itemTaxAmt) || 0
          const taxable = qty * rate - (Number(ti.itemDiscountAmt) || 0)
          const unitCost = getUnitCost(ti)
          const cogs = qty * unitCost
          const profit = taxable - cogs

          outputGst += taxAmt
          totalCogs += cogs
          txProfit += profit

          const key = ti.itemId || ti.itemName || 'Unknown'
          if (!itemStatsMap.has(key)) {
            itemStatsMap.set(key, {
              itemId: ti.itemId,
              itemName: ti.itemName || 'Item',
              hsn: ti.itemHsn || '',
              qtySold: 0,
              revenue: 0,
              costOfGoods: 0,
              grossProfit: 0,
              gstCollected: 0
            })
          }
          const st = itemStatsMap.get(key)
          st.qtySold += qty
          st.revenue += taxable
          st.costOfGoods += cogs
          st.grossProfit += profit
          st.gstCollected += taxAmt
        }
        if (crParty) crParty.estimatedProfit += txProfit
      } else if (tx.transType === 'SalesReturn') {
        totalSalesReturn += amt
        for (const ti of tx.transItems || []) {
          outputGst -= Number(ti.itemTaxAmt) || 0
        }
      } else if (tx.transType === 'Purchase') {
        totalPurchases += amt
        if (crParty) crParty.purchaseTotal += amt
        for (const ti of tx.transItems || []) {
          inputGst += Number(ti.itemTaxAmt) || 0
        }
        // Check Rule 37 (180-day unpaid supplier)
        if (tx.transDate) {
          const ageDays = Math.floor((todayMs - new Date(tx.transDate).getTime()) / (1000 * 60 * 60 * 24))
          if (ageDays >= 150 && !tx.purchaseTransaction?.isCash) {
            rule37BillsCount += 1
            rule37RiskAmount += (tx.transItems || []).reduce((s, ti) => s + (Number(ti.itemTaxAmt) || 0), 0)
          }
        }
      } else if (tx.transType === 'PurchaseReturn') {
        totalPurchaseReturn += amt
        for (const ti of tx.transItems || []) {
          inputGst -= Number(ti.itemTaxAmt) || 0
        }
      } else if (tx.transType === 'Expense') {
        totalExpenses += amt
      } else if (tx.transType === 'Receipt') {
        if (crParty) crParty.receiptTotal += amt
      } else if (tx.transType === 'Payment') {
        if (drParty) drParty.paymentTotal += amt
      }
    }

    const netSales = round2(totalSales - totalSalesReturn)
    const netPurchases = round2(totalPurchases - totalPurchaseReturn)
    const grossProfit = round2(
      Array.from(itemStatsMap.values()).reduce((s, x) => s + x.grossProfit, 0)
    )
    const totalRevenueExclTax = Array.from(itemStatsMap.values()).reduce((s, x) => s + x.revenue, 0)
    const grossMarginPct = totalRevenueExclTax > 0 ? round2((grossProfit / totalRevenueExclTax) * 100) : 0
    const netProfit = round2(grossProfit - totalExpenses)

    const itemAnalytics = Array.from(itemStatsMap.values())
      .map((it) => ({
        ...it,
        qtySold: round2(it.qtySold),
        avgSellPrice: it.qtySold > 0 ? round2(it.revenue / it.qtySold) : 0,
        avgCostPrice: it.qtySold > 0 ? round2(it.costOfGoods / it.qtySold) : 0,
        revenue: round2(it.revenue),
        costOfGoods: round2(it.costOfGoods),
        grossProfit: round2(it.grossProfit),
        marginPct: it.revenue > 0 ? round2((it.grossProfit / it.revenue) * 100) : 0,
        gstCollected: round2(it.gstCollected)
      }))
      .sort((a, b) => b.revenue - a.revenue)

    const partyAnalytics = Array.from(partyStatsMap.values())
      .map((p) => ({
        ...p,
        salesTotal: round2(p.salesTotal),
        purchaseTotal: round2(p.purchaseTotal),
        receiptTotal: round2(p.receiptTotal),
        paymentTotal: round2(p.paymentTotal),
        estimatedProfit: round2(p.estimatedProfit),
        closingBal: round2(Math.abs(p.runningSigned)),
        closingBalType: p.runningSigned >= 0 ? 'Dr' : 'Cr'
      }))
      .sort((a, b) => (b.salesTotal + b.purchaseTotal) - (a.salesTotal + a.purchaseTotal))

    const totalReceivables = round2(
      partyAnalytics
        .filter((p) => p.group?.toLowerCase().includes('sundry debtors') && p.closingBalType === 'Dr')
        .reduce((s, p) => s + p.closingBal, 0)
    )
    const totalPayables = round2(
      partyAnalytics
        .filter((p) => p.group?.toLowerCase().includes('sundry creditors') && p.closingBalType === 'Cr')
        .reduce((s, p) => s + p.closingBal, 0)
    )

    // 3. CA Recommendation & Financial Advisor Engine
    const recommendations = []

    const legacyItems = items.filter((it) => parseFloat(it.gst) === 12 || parseFloat(it.gst) === 28)
    if (legacyItems.length > 0) {
      recommendations.push({
        severity: 'HIGH',
        category: 'GST 2.0 Compliance',
        title: `${legacyItems.length} item(s) still carry legacy 12% or 28% GST slabs`,
        detail: `Under GST 2.0 (effective 22 Sep 2025), main slabs are 5%, 18%, and 40%. Review these items in Item Master so new invoices apply the revised rate while preserving pre-Sep 2025 history.`
      })
    }

    const lowMarginItems = itemAnalytics.filter((it) => it.qtySold > 0 && it.marginPct < 5)
    if (lowMarginItems.length > 0) {
      recommendations.push({
        severity: 'HIGH',
        category: 'Pricing & Margin',
        title: `${lowMarginItems.length} item(s) sold at negative or <5% gross margin`,
        detail: `Lowest margin: ${lowMarginItems[0].itemName} (${lowMarginItems[0].marginPct}%). Verify purchase cost vs selling price or review trade discounts.`
      })
    }

    if (rule37BillsCount > 0 && rule37RiskAmount > 0) {
      recommendations.push({
        severity: 'HIGH',
        category: 'ITC Rule 37 Risk',
        title: `₹ ${round2(rule37RiskAmount).toLocaleString('en-IN')} ITC at risk across ${rule37BillsCount} older purchase bill(s)`,
        detail: `Purchases aged >= 150 days must be paid within 180 days from invoice date under Rule 37, otherwise proportionate ITC must be reversed with interest in GSTR-3B.`
      })
    }

    const netGst = round2(outputGst - inputGst)
    recommendations.push({
      severity: netGst > 0 ? 'MEDIUM' : 'INFO',
      category: 'Tax & Cash Flow (Sec 49 / Rule 88A)',
      title: netGst > 0
        ? `Estimated Net Cash GST Liability: ₹ ${netGst.toLocaleString('en-IN')}`
        : `Estimated Net ITC Credit Carry-Forward: ₹ ${Math.abs(netGst).toLocaleString('en-IN')}`,
      detail: `Output GST (₹ ${round2(outputGst).toLocaleString('en-IN')}) vs Input ITC (₹ ${round2(inputGst).toLocaleString('en-IN')}). Reconcile with GSTR-2B / IMS before the 14th cut-off to avoid ITC block.`
    })

    const missingGstinParties = ledgers.filter(
      (l) =>
        (l.group?.toLowerCase().includes('sundry') && l.regType === 'Regular' && (!l.gstin || l.gstin.length !== 15))
    )
    if (missingGstinParties.length > 0) {
      recommendations.push({
        severity: 'MEDIUM',
        category: 'GSTR-1 Readiness',
        title: `${missingGstinParties.length} Regular party ledger(s) missing valid 15-digit GSTIN`,
        detail: `Without a valid GSTIN, B2B invoices will misclassify as B2CS/B2CL and recipients will lose ITC in IMS.`
      })
    }

    if (netSales >= 45000000 && company?.regType === 'Regular') {
      recommendations.push({
        severity: 'INFO',
        category: 'Turnover Threshold (AATO)',
        title: `Turnover ₹ ${netSales.toLocaleString('en-IN')} approaching/above ₹5 Cr E-Invoice limit`,
        detail: `Ensure IRP E-Invoice (IRN + QR) is enabled; at ₹10 Cr+ AATO, reporting is mandatory within 30 days of invoice date.`
      })
    }

    if (totalReceivables > totalSales * 0.4 && totalReceivables > 0) {
      recommendations.push({
        severity: 'MEDIUM',
        category: 'Working Capital',
        title: `High Receivables: ₹ ${totalReceivables.toLocaleString('en-IN')} outstanding from Debtors`,
        detail: `Receivables exceed 40% of period sales. Prioritize collections from top debtor balances to improve cash flow.`
      })
    }

    return res.status(200).json({
      success: true,
      data: {
        kpis: {
          netSales,
          netPurchases,
          grossProfit,
          grossMarginPct,
          totalExpenses: round2(totalExpenses),
          netProfit,
          outputGst: round2(outputGst),
          inputGst: round2(inputGst),
          netGst,
          totalReceivables,
          totalPayables
        },
        itemAnalytics,
        partyAnalytics,
        recommendations
      }
    })
  } catch (err) {
    next(err)
  }
}

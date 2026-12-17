import prisma from '../../database/client.js'
import {
  auditDocumentWithGemini,
  auditDocumentWithLocalOcr,
  auditDocumentSmartHybrid,
  auditWithOllama,
  checkOllamaStatus,
  parseDelimitedStockText
} from '../services/documentAuditor.service.js'

const buildSku = (base, variantName, idx) => {
  const cleanBase = String(base || 'ITEM')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 18)
  const cleanVar = String(variantName || idx + 1)
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '')
  return `${cleanBase}-${cleanVar}`
}

async function syncItemVariants(tx, {
  companyId,
  itemId,
  itemName,
  manufacturerName,
  baseSku,
  importId = null,
  variants = [],
  optionCache = null
}) {
  if (!Array.isArray(variants)) return []

  const existing = await tx.itemVariant.findMany({ where: { itemId } })
  const existingByName = new Map(existing.map((v) => [v.variantName.trim().toLowerCase(), v]))
  const keepIds = new Set()
  const saved = []

  for (let idx = 0; idx < variants.length; idx++) {
    const v = variants[idx]
    const vName = String(v.variantName || '').trim()
    if (!vName) continue

    // Ensure VariantOption exists (cached per transaction for speed)
    const optKey = vName.toLowerCase()
    let opt = optionCache?.get(optKey)
    if (!opt) {
      opt = await tx.variantOption.findUnique({
        where: { companyId_name: { companyId, name: vName } }
      })
      if (!opt) {
        opt = await tx.variantOption.create({
          data: { companyId, name: vName, sortOrder: idx, active: true }
        })
      }
      optionCache?.set(optKey, opt)
    }

    await tx.itemVariantOption.upsert({
      where: { itemId_optionId: { itemId, optionId: opt.id } },
      update: {},
      create: { itemId, optionId: opt.id }
    })

    const displayName =
      v.displayName?.trim() ||
      [manufacturerName, itemName, vName].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim()

    const salesPrice = v.salesPrice !== undefined && v.salesPrice !== '' && v.salesPrice !== null
      ? Number(v.salesPrice)
      : null
    const purchasePrice = v.purchasePrice !== undefined && v.purchasePrice !== '' && v.purchasePrice !== null
      ? Number(v.purchasePrice)
      : null
    const mrpVal = v.mrp !== undefined && v.mrp !== '' && v.mrp !== null
      ? Number(v.mrp)
      : null
    const opQty = v.opQty !== undefined && v.opQty !== '' && v.opQty !== null
      ? Number(v.opQty)
      : 0

    const payload = {
      variantName: vName,
      displayName,
      sku: v.sku?.trim() || buildSku(baseSku || itemName, vName, idx),
      barcode: v.barcode?.trim() || null,
      image: v.image || null,
      opQty: Number.isFinite(opQty) ? opQty : 0,
      salesPrice: Number.isFinite(salesPrice) ? salesPrice : null,
      purchasePrice: Number.isFinite(purchasePrice) ? purchasePrice : null,
      active: v.active !== undefined ? Boolean(v.active) : true,
      status: 'active'
    }

    const priceRows = []
    if (payload.salesPrice !== null) {
      priceRows.push({ priceType: 'SALES', amount: payload.salesPrice, ...(importId ? { importId } : {}) })
    }
    if (payload.purchasePrice !== null) {
      priceRows.push({ priceType: 'PURCHASE', amount: payload.purchasePrice, ...(importId ? { importId } : {}) })
    }
    if (mrpVal !== null && Number.isFinite(mrpVal)) {
      priceRows.push({ priceType: 'MRP', amount: mrpVal, ...(importId ? { importId } : {}) })
    }

    const match = existingByName.get(optKey)
    let variantRecord
    if (match) {
      variantRecord = await tx.itemVariant.update({ where: { id: match.id }, data: payload })
      for (const pr of priceRows) {
        await tx.itemPrice.upsert({
          where: { variantId_priceType: { variantId: variantRecord.id, priceType: pr.priceType } },
          update: { amount: pr.amount, ...(importId ? { importId } : {}) },
          create: { variantId: variantRecord.id, ...pr }
        })
      }
    } else {
      variantRecord = await tx.itemVariant.create({
        data: {
          companyId,
          itemId,
          ...payload,
          ...(priceRows.length > 0 ? { prices: { create: priceRows } } : {})
        }
      })
    }

    keepIds.add(variantRecord.id)
    saved.push(variantRecord)
  }

  // Soft-mark removed variants inactive
  for (const old of existing) {
    if (!keepIds.has(old.id)) {
      await tx.itemVariant.update({
        where: { id: old.id },
        data: { active: false, status: 'deleted' }
      })
    }
  }

  return saved
}

// HSN VALIDATION HELPER
const assertValidHsnOrNull = (hsn) => {
  if (!hsn || hsn.trim() === '') {
    return null
  }

  const cleaned = hsn.trim()

  // HSN must be 4, 6, or 8 digits
  const hsnRegex = /^\d{4}$|^\d{6}$|^\d{8}$/

  if (!hsnRegex.test(cleaned)) {
    throw new Error('HSN code must be 4, 6, or 8 digits')
  }

  return cleaned
}

// GET ALL
export const getItems = async (req, res, next) => {
  try {
    const { companyId, showDeleted, name, sku, groupId, status, sortKey, sortDir } = req.query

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
    if (sku) where.sku = { contains: sku, mode: 'insensitive' }
    if (groupId) where.groupId = parseInt(groupId)
    if (status && showDeleted !== 'true') where.status = status

    const orderBy = {}
    if (sortKey && sortKey !== 'null') {
      orderBy[sortKey] = sortDir === 'desc' ? 'desc' : 'asc'
    } else {
      orderBy.createdAt = 'desc'
    }

    const items = await prisma.item.findMany({
      where,
      orderBy,
      include: {
        group: {
          select: {
            id: true,
            name: true,
            hsn: true,
            gst: true,
            parentId: true,
            displaySettings: true,
            parent: { select: { id: true, name: true, displaySettings: true } }
          }
        },
        mainGroup: { select: { id: true, name: true, displaySettings: true } },
        innerGroup: { select: { id: true, name: true, displaySettings: true } },
        variants: {
          where: { status: { not: 'deleted' } },
          include: { prices: true },
          orderBy: { id: 'asc' }
        }
      }
    })

    return res.status(200).json({ success: true, data: items })
  } catch (err) {
    next(err)
  }
}

// GET ONE
export const getItem = async (req, res, next) => {
  try {
    const { id } = req.params
    const item = await prisma.item.findUnique({
      where: { id: parseInt(id) },
      include: {
        group: { include: { parent: true } },
        variants: {
          where: { status: { not: 'deleted' } },
          include: { prices: true },
          orderBy: { id: 'asc' }
        }
      }
    })
    if (!item) return res.status(404).json({ success: false, error: 'Item not found.' })
    return res.status(200).json({ success: true, data: item })
  } catch (err) {
    next(err)
  }
}

// CREATE
export const createItem = async (req, res, next) => {
  try {
    const {
      companyId,
      groupId,
      name,
      shortName,
      sku,
      uom,
      hsn,
      gst,
      salesPrice,
      purchasePrice,
      salesInc,
      purchInc,
      opQty,
      valRate,
      reorder,
      mBatch,
      mExp,
      specification,
      image,
      baseSku,
      hasVariants,
      variants
    } = req.body

    if (!companyId) {
      return res.status(400).json({ success: false, error: 'Company ID is required.' })
    }

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Item Name is required.' })
    }

    // NOTE: allow null/empty HSN (as per schema), but validate when present
    const normalizedHsn = assertValidHsnOrNull(hsn)
    const cid = parseInt(companyId)

    const item = await prisma.$transaction(async (tx) => {
      const created = await tx.item.create({
        data: {
          companyId: cid,
          groupId: groupId ? parseInt(groupId) : null,
          name: name.trim(),
          shortName: shortName || null,
          sku: sku || null,
          uom: uom || 'NOS',
          hsn: normalizedHsn,
          gst: gst || '18.00',
          salesPrice: salesPrice || null,
          purchasePrice: purchasePrice || null,
          salesInc: salesInc || false,
          purchInc: purchInc || false,
          opQty: opQty || null,
          valRate: valRate || null,
          reorder: reorder || null,
          mBatch: mBatch || false,
          mExp: mExp || false,
          specification: specification || null,
          image: image || null,
          baseSku: baseSku || sku || null,
          hasVariants: Boolean(hasVariants || (Array.isArray(variants) && variants.length > 0)),
          status: 'active'
        },
        include: { group: { include: { parent: true } } }
      })

      if (Array.isArray(variants) && variants.length > 0) {
        const mfg = created.group?.parent?.name || created.group?.name || ''
        await syncItemVariants(tx, {
          companyId: cid,
          itemId: created.id,
          itemName: created.name,
          manufacturerName: mfg,
          baseSku: created.baseSku || created.sku,
          variants
        })
      }

      return tx.item.findUnique({
        where: { id: created.id },
        include: {
          group: { include: { parent: true } },
          variants: { where: { status: { not: 'deleted' } }, include: { prices: true } }
        }
      })
    })

    return res.status(201).json({ success: true, data: item })
  } catch (err) {
    next(err)
  }
}

// UPDATE
export const updateItem = async (req, res, next) => {
  try {
    const { id } = req.params
    const {
      groupId,
      name,
      shortName,
      sku,
      uom,
      hsn,
      gst,
      salesPrice,
      purchasePrice,
      salesInc,
      purchInc,
      opQty,
      valRate,
      reorder,
      mBatch,
      mExp,
      specification,
      image,
      baseSku,
      hasVariants,
      variants,
      status
    } = req.body

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Item Name is required.' })
    }

    const item = await prisma.$transaction(async (tx) => {
      const updated = await tx.item.update({
        where: { id: parseInt(id) },
        data: {
          groupId: groupId ? parseInt(groupId) : null,
          name: name.trim(),
          shortName: shortName || null,
          sku: sku || null,
          uom: uom || 'NOS',
          hsn: hsn || null,
          gst: gst || '18.00',
          salesPrice: salesPrice || null,
          purchasePrice: purchasePrice || null,
          salesInc: salesInc || false,
          purchInc: purchInc || false,
          opQty: opQty || null,
          valRate: valRate || null,
          reorder: reorder || null,
          mBatch: mBatch || false,
          mExp: mExp || false,
          specification: specification !== undefined ? (specification || null) : undefined,
          image: image !== undefined ? (image || null) : undefined,
          baseSku: baseSku !== undefined ? (baseSku || null) : undefined,
          hasVariants: hasVariants !== undefined ? Boolean(hasVariants) : undefined,
          status: status || 'active'
        },
        include: { group: { include: { parent: true } } }
      })

      if (Array.isArray(variants)) {
        const mfg = updated.group?.parent?.name || updated.group?.name || ''
        await syncItemVariants(tx, {
          companyId: updated.companyId,
          itemId: updated.id,
          itemName: updated.name,
          manufacturerName: mfg,
          baseSku: updated.baseSku || updated.sku,
          variants
        })
      }

      return tx.item.findUnique({
        where: { id: updated.id },
        include: {
          group: { include: { parent: true } },
          variants: { where: { status: { not: 'deleted' } }, include: { prices: true } }
        }
      })
    })

    return res.status(200).json({ success: true, data: item })
  } catch (err) {
    next(err)
  }
}

// SOFT DELETE
export const deleteItem = async (req, res, next) => {
  try {
    const { id } = req.params
    const { deletedBy } = req.body

    const item = await prisma.item.update({
      where: { id: parseInt(id) },
      data: {
        status: 'deleted',
        deletedBy: deletedBy || 'Admin'
      }
    })

    return res.status(200).json({ success: true, data: item })
  } catch (err) {
    next(err)
  }
}

// HARD DELETE
export const permanentDelete = async (req, res, next) => {
  try {
    const { id } = req.params

    await prisma.item.delete({ where: { id: parseInt(id) } })

    return res.status(200).json({ success: true, message: 'Item permanently deleted.' })
  } catch (err) {
    next(err)
  }
}

// AUDIT STOCK PDF / IMAGE OR DELIMITED TEXT
export const auditCatalog = async (req, res, next) => {
  try {
    const {
      companyId,
      mode = 'auto',
      pageImages,
      fileBase64,
      mimeType,
      rawText,
      ollamaUrl,
      apiKey,
      model
    } = req.body

    if (!companyId) {
      return res.status(400).json({ success: false, error: 'Company ID is required.' })
    }

    let result
    if (mode === 'text') {
      result = parseDelimitedStockText(rawText)
    } else if (mode === 'auto') {
      result = await auditDocumentSmartHybrid({ pageImages, fileBase64, mimeType, model, ollamaUrl })
    } else if (mode === 'ollama') {
      // Step 1: Extract crisp OCR text via PyMuPDF + RapidOCR + OpenCV
      const localRes = await auditDocumentWithLocalOcr({ pageImages, fileBase64, mimeType })
      if (localRes.status === 'REJECTED') {
        result = localRes
      } else {
        const joinedText = (localRes.raw_text || [])
          .map((p) => `--- Page ${p.page} ---\n${(p.lines || []).join('\n')}`)
          .join('\n\n')
        result = await auditWithOllama({
          rawText: joinedText,
          matrixContext: localRes.matrix || localRes.rows,
          model,
          ollamaUrl
        })
      }
    } else if (mode === 'vision') {
      result = await auditDocumentWithGemini({ fileBase64, mimeType, apiKey, model })
    } else {
      result = await auditDocumentWithLocalOcr({ pageImages, fileBase64, mimeType })
    }

    return res.status(200).json({ success: true, data: result })
  } catch (err) {
    if (err.message?.includes('GEMINI_API_KEY') || err.message?.includes('Gemini Vision')) {
      return res.status(400).json({ success: false, error: err.message })
    }
    next(err)
  }
}

// BULK IMPORT AUDITED STOCK ITEMS (WITH DYNAMIC OR MANUAL ITEM GROUPS)
export const bulkImportItems = async (req, res, next) => {
  try {
    const {
      companyId,
      fileName = 'Manual / Price List Import',
      engineUsed = 'local_ocr',
      totalExtractedCount = null,
      groupMode = 'dynamic',
      manualGroupId = null,
      manualGroupName = null,
      updateExisting = false,
      items = []
    } = req.body

    if (!companyId) {
      return res.status(400).json({ success: false, error: 'Company ID is required.' })
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, error: 'At least one item row is required to import.' })
    }

    const cid = parseInt(companyId)

    const result = await prisma.$transaction(async (tx) => {
      const existingGroups = await tx.itemGroup.findMany({
        where: { companyId: cid, status: { not: 'deleted' } }
      })
      const groupByKey = new Map(
        existingGroups.map((g) => [`${g.parentId ?? 'root'}::${g.name.trim().toLowerCase()}`, g])
      )
      let groupsCreated = 0

      const ensureGroup = async (name, defaultHsn = null, defaultGst = '18.00', parentId = null) => {
        const clean = String(name || '').trim()
        if (!clean) return null
        const key = `${parentId ?? 'root'}::${clean.toLowerCase()}`
        if (groupByKey.has(key)) return groupByKey.get(key).id

        const created = await tx.itemGroup.create({
          data: {
            companyId: cid,
            name: clean,
            parentId: parentId || null,
            hsn: defaultHsn || null,
            gst: String(defaultGst || '18.00'),
            status: 'active'
          }
        })
        groupByKey.set(key, created)
        groupsCreated += 1
        return created.id
      }

      let resolvedManualGroupId = manualGroupId ? parseInt(manualGroupId) : null
      if (groupMode === 'manual' && !resolvedManualGroupId && manualGroupName && manualGroupName.trim()) {
        resolvedManualGroupId = await ensureGroup(manualGroupName, null, '18.00', null)
      }

      const existingItems = await tx.item.findMany({
        where: { companyId: cid, status: { not: 'deleted' } }
      })
      const itemByName = new Map(existingItems.map((it) => [it.name.trim().toLowerCase(), it]))

      let createdCount = 0
      let updatedCount = 0
      let variantsCreated = 0
      const savedItems = []

      const existingOptions = await tx.variantOption.findMany({
        where: { companyId: cid }
      })
      const optionCache = new Map(existingOptions.map((o) => [o.name.trim().toLowerCase(), o]))

      const importBatch = await tx.priceListImport.create({
        data: {
          companyId: cid,
          fileName: String(fileName || 'Price List Import'),
          status: 'COMPLETED',
          engineUsed: String(engineUsed || 'local_ocr'),
          totalRecords: Number(totalExtractedCount ?? items.length),
          approvedRecords: 0
        }
      })

      for (const row of items) {
        const cleanName = String(row.name || '').trim()
        if (!cleanName) continue

        const normalizedHsn = assertValidHsnOrNull(row.hsn)
        const gstVal = row.gst !== undefined && row.gst !== null && String(row.gst).trim() !== ''
          ? String(row.gst).trim()
          : '18.00'

        let targetGroupId = null
        let mainGroupId = null
        let innerGroupId = null
        const mainName = String(row.mainGroupName || row.primaryGroupName || '').trim()
        const innerName = String(row.innerGroupName || row.subGroupName || '').trim()
        let manufacturerName = mainName

        if (groupMode === 'manual') {
          targetGroupId = row.groupId ? parseInt(row.groupId) : resolvedManualGroupId
          innerGroupId = targetGroupId
        } else {
          if (row.groupId) {
            targetGroupId = parseInt(row.groupId)
            innerGroupId = targetGroupId
          } else if (mainName) {
            mainGroupId = await ensureGroup(mainName, null, gstVal, null)
            if (innerName) {
              innerGroupId = await ensureGroup(innerName, normalizedHsn, gstVal, mainGroupId)
              targetGroupId = innerGroupId
            } else {
              targetGroupId = mainGroupId
            }
          } else if (row.groupName && String(row.groupName).trim()) {
            targetGroupId = await ensureGroup(row.groupName, normalizedHsn, gstVal, null)
            mainGroupId = targetGroupId
          } else if (resolvedManualGroupId) {
            targetGroupId = resolvedManualGroupId
          }
        }

        const rowVariants = Array.isArray(row.variants) ? row.variants.filter((v) => v.active !== false) : []
        const hasVariants = rowVariants.length > 0

        const mrpPrice = row.mrp !== undefined && row.mrp !== '' && row.mrp !== null
          ? String(row.mrp)
          : (rowVariants[0]?.mrp !== undefined && rowVariants[0]?.mrp !== '' ? String(rowVariants[0].mrp) : null)
        const salesPrice = row.salesPrice !== undefined && row.salesPrice !== '' && row.salesPrice !== null
          ? String(row.salesPrice)
          : (rowVariants[0]?.salesPrice !== undefined && rowVariants[0]?.salesPrice !== '' ? String(rowVariants[0].salesPrice) : null)
        const purchasePrice = row.purchasePrice !== undefined && row.purchasePrice !== '' && row.purchasePrice !== null
          ? String(row.purchasePrice)
          : (rowVariants[0]?.purchasePrice !== undefined && rowVariants[0]?.purchasePrice !== '' ? String(rowVariants[0].purchasePrice) : null)
        const opQty = row.opQty !== undefined && row.opQty !== '' && row.opQty !== null
          ? String(row.opQty)
          : null
        const valRate = row.valRate !== undefined && row.valRate !== '' && row.valRate !== null
          ? String(row.valRate)
          : (purchasePrice ?? salesPrice ?? null)

        const payload = {
          groupId: targetGroupId,
          mainGroupId,
          innerGroupId,
          name: cleanName,
          shortName: row.shortName ? String(row.shortName).trim() : null,
          sku: row.sku ? String(row.sku).trim() : buildSku(cleanName, row.series || '01', createdCount),
          series: row.series ? String(row.series).trim() : null,
          specification: row.specification ? String(row.specification).trim() : (row.sku ? String(row.sku).trim() : null),
          baseSku: row.baseSku ? String(row.baseSku).trim() : (row.sku ? String(row.sku).trim() : null),
          hasVariants,
          uom: row.uom ? String(row.uom).trim() : 'NOS',
          hsn: normalizedHsn,
          gst: gstVal,
          salesPrice,
          purchasePrice,
          mrp: mrpPrice,
          opQty,
          valRate,
          status: 'active'
        }

        let targetItem = itemByName.get(cleanName.toLowerCase())
        if (targetItem) {
          if (updateExisting) {
            targetItem = await tx.item.update({
              where: { id: targetItem.id },
              data: payload
            })
            updatedCount += 1
            savedItems.push(targetItem)
          }
        } else {
          targetItem = await tx.item.create({
            data: {
              companyId: cid,
              ...payload,
              salesInc: false,
              purchInc: false,
              mBatch: false,
              mExp: false
            }
          })
          itemByName.set(cleanName.toLowerCase(), targetItem)
          createdCount += 1
          savedItems.push(targetItem)
        }

        if (targetItem && hasVariants) {
          const synced = await syncItemVariants(tx, {
            companyId: cid,
            itemId: targetItem.id,
            itemName: targetItem.name,
            manufacturerName,
            baseSku: targetItem.baseSku || targetItem.sku,
            importId: importBatch.id,
            variants: rowVariants,
            optionCache
          })
          variantsCreated += synced.length
        }
      }

      // Record Import History items & approved count
      await tx.priceListImport.update({
        where: { id: importBatch.id },
        data: {
          approvedRecords: createdCount + updatedCount,
          items: {
            create: items.slice(0, 500).map((row) => ({
              pageNumber: Number(row.page || 1),
              extractedData: {
                mainGroup: row.mainGroupName || row.primaryGroupName || null,
                innerGroup: row.innerGroupName || row.subGroupName || null,
                itemName: row.name,
                section: row.specification || null,
                seriesPrices: Array.isArray(row.variants)
                  ? Object.fromEntries(row.variants.map((v) => [v.variantName, v.salesPrice]))
                  : null
              },
              confidence: Number(row.confidence || 0),
              validationStatus: row.validationStatus || 'APPROVED',
              approved: true
            }))
          }
        }
      })

      return { createdCount, updatedCount, groupsCreated, variantsCreated, importId: importBatch.id, items: savedItems }
    }, { maxWait: 20000, timeout: 120000 })

    return res.status(200).json({ success: true, data: result })
  } catch (err) {
    if (err.message?.includes('HSN code')) {
      return res.status(400).json({ success: false, error: err.message })
    }
    next(err)
  }
}

// VARIANT OPTIONS / SERIES MASTER
export const getVariantOptions = async (req, res, next) => {
  try {
    const { companyId } = req.query
    if (!companyId) return res.status(400).json({ success: false, error: 'Company ID is required.' })
    const options = await prisma.variantOption.findMany({
      where: { companyId: parseInt(companyId), active: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }]
    })
    return res.status(200).json({ success: true, data: options })
  } catch (err) {
    next(err)
  }
}

export const createVariantOption = async (req, res, next) => {
  try {
    const { companyId, name, sortOrder = 0 } = req.body
    if (!companyId || !name?.trim()) {
      return res.status(400).json({ success: false, error: 'Company ID and Option Name are required.' })
    }
    const cid = parseInt(companyId)
    const cleanName = name.trim()
    const option = await prisma.variantOption.upsert({
      where: { companyId_name: { companyId: cid, name: cleanName } },
      update: { active: true, sortOrder: Number(sortOrder) || 0 },
      create: { companyId: cid, name: cleanName, sortOrder: Number(sortOrder) || 0, active: true }
    })
    return res.status(201).json({ success: true, data: option })
  } catch (err) {
    next(err)
  }
}

export const renameVariantOption = async (req, res, next) => {
  try {
    const { id } = req.params
    const { name } = req.body
    if (!name?.trim()) return res.status(400).json({ success: false, error: 'Series name is required.' })

    const existing = await prisma.variantOption.findUnique({ where: { id: parseInt(id) } })
    if (!existing) return res.status(404).json({ success: false, error: 'Series not found.' })

    const newName = name.trim()
    const updated = await prisma.$transaction(async (tx) => {
      const opt = await tx.variantOption.update({
        where: { id: existing.id },
        data: { name: newName }
      })
      await tx.itemVariant.updateMany({
        where: { companyId: existing.companyId, variantName: existing.name },
        data: { variantName: newName }
      })
      return opt
    })
    return res.status(200).json({ success: true, data: updated })
  } catch (err) {
    next(err)
  }
}

export const deleteVariantOption = async (req, res, next) => {
  try {
    const { id } = req.params
    const existing = await prisma.variantOption.findUnique({ where: { id: parseInt(id) } })
    if (!existing) return res.status(404).json({ success: false, error: 'Series not found.' })

    const inUse = await prisma.itemVariant.count({
      where: { companyId: existing.companyId, variantName: existing.name, status: { not: 'deleted' } }
    })
    if (inUse > 0) {
      return res.status(400).json({
        success: false,
        error: `Cannot delete series "${existing.name}" because ${inUse} item variant(s) use it.`
      })
    }
    await prisma.variantOption.delete({ where: { id: existing.id } })
    return res.status(200).json({ success: true, message: 'Series deleted.' })
  } catch (err) {
    next(err)
  }
}

export const reorderVariantOptions = async (req, res, next) => {
  try {
    const { orderedIds = [] } = req.body
    if (!Array.isArray(orderedIds)) {
      return res.status(400).json({ success: false, error: 'orderedIds array is required.' })
    }
    await prisma.$transaction(
      orderedIds.map((id, idx) =>
        prisma.variantOption.update({ where: { id: parseInt(id) }, data: { sortOrder: idx } })
      )
    )
    return res.status(200).json({ success: true })
  } catch (err) {
    next(err)
  }
}

export const getOllamaModels = async (req, res, next) => {
  try {
    const status = await checkOllamaStatus(req.query.url || 'http://localhost:11434')
    return res.status(200).json({ success: true, data: status })
  } catch (err) {
    next(err)
  }
}

export const getImportHistory = async (req, res, next) => {
  try {
    const { companyId } = req.query
    if (!companyId) return res.status(400).json({ success: false, error: 'Company ID is required.' })
    const history = await prisma.priceListImport.findMany({
      where: { companyId: parseInt(companyId) },
      orderBy: { importDate: 'desc' },
      take: 30,
      include: {
        _count: { select: { items: true } }
      }
    })
    return res.status(200).json({ success: true, data: history })
  } catch (err) {
    next(err)
  }
}

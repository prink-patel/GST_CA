// import prisma from '../../database/client.js'

// // GET ALL
// export const getItemGroups = async (req, res, next) => {
//   try {
//     const {
//       companyId,
//       showDeleted,
//       name,
//       parent,
//       hsn,
//       gst,
//       status,
//       sortKey,
//       sortDir
//     } = req.query

//     if (!companyId) {
//       return res
//         .status(400)
//         .json({ success: false, error: 'Company ID is required.' })
//     }

//     const where = { companyId: parseInt(companyId) }

//     // ✅ CRITICAL FIX: Set status filter FIRST, then never override it
//     if (showDeleted === 'true') {
//       // Show ONLY deleted records — no other status filter allowed
//       where.status = 'deleted'
//     } else {
//       // Show active/disabled — apply optional status filter from column
//       if (status && status !== '') {
//         where.status = status
//       } else {
//         where.status = { not: 'deleted' }
//       }
//     }

//     if (name) where.name = { contains: name, mode: 'insensitive' }
//     if (parent) where.parent = { contains: parent, mode: 'insensitive' }
//     if (hsn) where.hsn = { contains: hsn, mode: 'insensitive' }
//     if (gst) where.gst = gst

//     const orderBy = {}
//     if (sortKey && sortKey !== 'null') {
//       orderBy[sortKey] = sortDir === 'desc' ? 'desc' : 'asc'
//     } else {
//       orderBy.name = 'asc'
//     }

//     const groups = await prisma.itemGroup.findMany({ where, orderBy })

//     return res.status(200).json({ success: true, data: groups })
//   } catch (err) {
//     next(err)
//   }
// }

// // GET ONE
// export const getItemGroup = async (req, res, next) => {
//   try {
//     const { id } = req.params
//     const group = await prisma.itemGroup.findUnique({
//       where: { id: parseInt(id) }
//     })
//     if (!group)
//       return res
//         .status(404)
//         .json({ success: false, error: 'Item group not found.' })
//     return res.status(200).json({ success: true, data: group })
//   } catch (err) {
//     next(err)
//   }
// }

// // CREATE
// export const createItemGroup = async (req, res, next) => {
//   try {
//     const { companyId, name, parent, hsn, gst } = req.body

//     if (!companyId) {
//       return res
//         .status(400)
//         .json({ success: false, error: 'Company ID is required.' })
//     }

//     if (!name || !name.trim()) {
//       return res
//         .status(400)
//         .json({ success: false, error: 'Group Name is required.' })
//     }

//     const group = await prisma.itemGroup.create({
//       data: {
//         companyId: parseInt(companyId),
//         name: name.trim(),
//         parent: parent || null,
//         hsn: hsn || null,
//         gst: gst || '18.00',
//         status: 'active'
//       }
//     })

//     return res.status(201).json({ success: true, data: group })
//   } catch (err) {
//     next(err)
//   }
// }

// // UPDATE
// export const updateItemGroup = async (req, res, next) => {
//   try {
//     const { id } = req.params
//     const { name, parent, hsn, gst, status } = req.body

//     if (!name || !name.trim()) {
//       return res
//         .status(400)
//         .json({ success: false, error: 'Group Name is required.' })
//     }

//     const group = await prisma.itemGroup.update({
//       where: { id: parseInt(id) },
//       data: {
//         name: name.trim(),
//         parent: parent || null,
//         hsn: hsn || null,
//         gst: gst || '18.00',
//         status: status || 'active'
//       }
//     })

//     return res.status(200).json({ success: true, data: group })
//   } catch (err) {
//     next(err)
//   }
// }

// // SOFT DELETE — cascades to ALL descendants
// export const deleteItemGroup = async (req, res, next) => {
//   try {
//     const { id } = req.params
//     const { deletedBy } = req.body

//     const group = await prisma.itemGroup.findUnique({
//       where: { id: parseInt(id) }
//     })

//     if (!group) {
//       return res
//         .status(404)
//         .json({ success: false, error: 'Item group not found.' })
//     }

//     // ✅ Recursively collect ALL descendant IDs and names
//     const allGroupIds = [group.id]
//     const allGroupNames = [group.name]
//     const queue = [group.name]

//     while (queue.length > 0) {
//       const currentName = queue.shift()

//       // ✅ Find ALL children (active OR disabled) — not just active
//       const children = await prisma.itemGroup.findMany({
//         where: {
//           companyId: group.companyId,
//           parent: currentName,
//           status: { not: 'deleted' }
//         },
//         select: { id: true, name: true }
//       })

//       for (const child of children) {
//         allGroupIds.push(child.id)
//         allGroupNames.push(child.name)
//         queue.push(child.name)
//       }
//     }

//     // Check active items in entire subtree
//     const itemCount = await prisma.item.count({
//       where: {
//         groupId: { in: allGroupIds },
//         status: { not: 'deleted' }
//       }
//     })

//     if (itemCount > 0) {
//       return res.status(400).json({
//         success: false,
//         error: `Cannot delete: ${itemCount} active item(s) exist in this group or its sub-groups. Please reassign or delete them first.`
//       })
//     }

//     // ✅ Soft-delete ALL: parent + all descendants in one query
//     const updateResult = await prisma.itemGroup.updateMany({
//       where: {
//         id: { in: allGroupIds }
//       },
//       data: {
//         status: 'deleted',
//         deletedBy: deletedBy || 'Admin'
//       }
//     })

//     return res.status(200).json({
//       success: true,
//       message: `Deleted ${updateResult.count} group(s) successfully.`,
//       deletedCount: updateResult.count,
//       deletedGroups: allGroupNames
//     })
//   } catch (err) {
//     next(err)
//   }
// }

// // PERMANENT / HARD DELETE
// export const permanentDelete = async (req, res, next) => {
//   try {
//     const { id } = req.params

//     const group = await prisma.itemGroup.findUnique({
//       where: { id: parseInt(id) }
//     })

//     if (!group) {
//       return res
//         .status(404)
//         .json({ success: false, error: 'Item group not found.' })
//     }

//     await prisma.itemGroup.delete({ where: { id: parseInt(id) } })

//     return res
//       .status(200)
//       .json({ success: true, message: 'Item group permanently deleted.' })
//   } catch (err) {
//     next(err)
//   }
// }


import prisma from '../../database/client.js'

const itemGroupInclude = {
  parent: { select: { id: true, name: true } }
}

// GET ALL
export const getItemGroups = async (req, res, next) => {
  try {
    const { companyId, showDeleted, name, hsn, gst, status, sortKey, sortDir } = req.query

    if (!companyId) {
      return res.status(400).json({ success: false, error: 'Company ID is required.' })
    }

    const where = { companyId: parseInt(companyId) }

    if (showDeleted === 'true') {
      where.status = 'deleted'
    } else {
      if (status && status !== '') {
        where.status = status
      } else {
        where.status = { not: 'deleted' }
      }
    }

    if (name) where.name = { contains: name, mode: 'insensitive' }
    if (hsn)  where.hsn  = { contains: hsn,  mode: 'insensitive' }
    if (gst)  where.gst  = gst

    const orderBy = {}
    if (sortKey && sortKey !== 'null') {
      orderBy[sortKey] = sortDir === 'desc' ? 'desc' : 'asc'
    } else {
      orderBy.name = 'asc'
    }

    const groups = await prisma.itemGroup.findMany({
      where,
      orderBy,
      include: itemGroupInclude
    })

    // Flatten for frontend: add parentName as convenience field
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
export const getItemGroup = async (req, res, next) => {
  try {
    const { id } = req.params
    const group = await prisma.itemGroup.findUnique({
      where: { id: parseInt(id) },
      include: itemGroupInclude
    })
    if (!group) return res.status(404).json({ success: false, error: 'Item group not found.' })
    return res.status(200).json({ success: true, data: { ...group, parentName: group.parent?.name ?? null } })
  } catch (err) {
    next(err)
  }
}

// CREATE
export const createItemGroup = async (req, res, next) => {
  try {
    const { companyId, name, parentId, parentName, hsn, gst, displaySettings } = req.body

    if (!companyId) {
      return res.status(400).json({ success: false, error: 'Company ID is required.' })
    }
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Group Name is required.' })
    }

    const cid = parseInt(companyId)
    let resolvedParentId = parentId ? parseInt(parentId) : null

    if (!resolvedParentId && parentName && parentName.trim()) {
      const cleanParent = parentName.trim()
      const existingParent = await prisma.itemGroup.findFirst({
        where: { companyId: cid, name: { equals: cleanParent, mode: 'insensitive' }, status: { not: 'deleted' } }
      })
      if (existingParent) {
        resolvedParentId = existingParent.id
      } else {
        const createdParent = await prisma.itemGroup.create({
          data: { companyId: cid, name: cleanParent, parentId: null, hsn: hsn || null, gst: gst || '18.00', status: 'active' }
        })
        resolvedParentId = createdParent.id
      }
    }

    const group = await prisma.itemGroup.create({
      data: {
        companyId:       cid,
        name:            name.trim(),
        parentId:        resolvedParentId,
        hsn:             hsn  || null,
        gst:             gst  || '18.00',
        displaySettings: displaySettings || undefined,
        status:          'active'
      },
      include: itemGroupInclude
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
export const updateItemGroup = async (req, res, next) => {
  try {
    const { id } = req.params
    const { name, parentId, parentName, hsn, gst, displaySettings, status } = req.body

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Group Name is required.' })
    }

    const existing = await prisma.itemGroup.findUnique({ where: { id: parseInt(id) } })
    let resolvedParentId = parentId ? parseInt(parentId) : null

    if (!resolvedParentId && parentName && parentName.trim() && existing) {
      const cleanParent = parentName.trim()
      const existingParent = await prisma.itemGroup.findFirst({
        where: { companyId: existing.companyId, name: { equals: cleanParent, mode: 'insensitive' }, status: { not: 'deleted' } }
      })
      if (existingParent) {
        resolvedParentId = existingParent.id
      } else {
        const createdParent = await prisma.itemGroup.create({
          data: { companyId: existing.companyId, name: cleanParent, parentId: null, hsn: hsn || null, gst: gst || '18.00', status: 'active' }
        })
        resolvedParentId = createdParent.id
      }
    }

    const group = await prisma.itemGroup.update({
      where: { id: parseInt(id) },
      data: {
        name:            name.trim(),
        parentId:        resolvedParentId,
        hsn:             hsn  || null,
        gst:             gst  || '18.00',
        displaySettings: displaySettings !== undefined ? displaySettings : undefined,
        status:          status || 'active'
      },
      include: itemGroupInclude
    })

    return res.status(200).json({
      success: true,
      data: { ...group, parentName: group.parent?.name ?? null }
    })
  } catch (err) {
    next(err)
  }
}

// SOFT DELETE — cascades to ALL descendants
export const deleteItemGroup = async (req, res, next) => {
  try {
    const { id } = req.params
    const { deletedBy } = req.body

    const group = await prisma.itemGroup.findUnique({ where: { id: parseInt(id) } })
    if (!group) {
      return res.status(404).json({ success: false, error: 'Item group not found.' })
    }

    // Recursively collect ALL descendant IDs by parentId
    const allGroupIds = [group.id]
    const queue = [group.id]

    while (queue.length > 0) {
      const currentId = queue.shift()
      const children = await prisma.itemGroup.findMany({
        where: {
          parentId: currentId,
          status: { not: 'deleted' }
        },
        select: { id: true }
      })
      for (const child of children) {
        allGroupIds.push(child.id)
        queue.push(child.id)
      }
    }

    // Check active items in entire subtree
    const itemCount = await prisma.item.count({
      where: {
        groupId: { in: allGroupIds },
        status:  { not: 'deleted' }
      }
    })

    if (itemCount > 0) {
      return res.status(400).json({
        success: false,
        error: `Cannot delete: ${itemCount} active item(s) exist in this group or its sub-groups. Please reassign or delete them first.`
      })
    }

    const updateResult = await prisma.itemGroup.updateMany({
      where: { id: { in: allGroupIds } },
      data:  { status: 'deleted', deletedBy: deletedBy || 'Admin' }
    })

    return res.status(200).json({
      success: true,
      message: `Deleted ${updateResult.count} group(s) successfully.`,
      deletedCount: updateResult.count
    })
  } catch (err) {
    next(err)
  }
}

// PERMANENT / HARD DELETE
export const permanentDelete = async (req, res, next) => {
  try {
    const { id } = req.params

    const group = await prisma.itemGroup.findUnique({ where: { id: parseInt(id) } })
    if (!group) {
      return res.status(404).json({ success: false, error: 'Item group not found.' })
    }

    await prisma.itemGroup.delete({ where: { id: parseInt(id) } })

    return res.status(200).json({ success: true, message: 'Item group permanently deleted.' })
  } catch (err) {
    next(err)
  }
}
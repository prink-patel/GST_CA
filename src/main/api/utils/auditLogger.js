import prisma from '../../database/client.js'

/**
 * Write an immutable audit trail entry for Companies Act / GST compliance (M15.2).
 * Never throws so business transactions aren't masked by logging errors, but logs failures.
 */
export async function recordAuditLog({
  companyId,
  userId = null,
  username = null,
  entityType,
  entityId,
  action,
  oldValues = null,
  newValues = null
}) {
  try {
    if (!companyId || !entityType || !entityId || !action) return
    await prisma.auditLog.create({
      data: {
        companyId: parseInt(companyId),
        userId: userId ? parseInt(userId) : null,
        username: username || null,
        entityType: String(entityType),
        entityId: String(entityId),
        action: String(action),
        oldValues: oldValues ? JSON.stringify(oldValues) : null,
        newValues: newValues ? JSON.stringify(newValues) : null
      }
    })
  } catch (err) {
    console.error('[AuditLog Error]:', err?.message || err)
  }
}

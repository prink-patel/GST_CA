const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function seed() {
  try {
    // Instead of hardcoding companyId: 3, find the first company
    const company = await prisma.company.findFirst()
    if (!company) {
      console.log('No companies found. Skipping ledger groups seed.')
      process.exit(0)
    }

    const LEDGER_GROUPS = [
      {
        companyId: company.id,
        name: 'Current Assets',
        parent: null,
        isPrimary: true,
        status: 'active'
      },
      { companyId: company.id, name: 'Fixed Assets', parent: null, isPrimary: true, status: 'active' },
      {
        companyId: company.id,
        name: 'Current Liabilities',
        parent: null,
        isPrimary: true,
        status: 'active'
      },
      {
        companyId: company.id,
        name: 'Direct Expenses',
        parent: null,
        isPrimary: true,
        status: 'active'
      },

      // ── Normal Groups (Sub-groups under Primary) ─────────────────
      {
        companyId: company.id,
        name: 'Bank Accounts',
        parent: 'Current Assets',
        isPrimary: false,
        status: 'active'
      },
      {
        companyId: company.id,
        name: 'Sundry Debtors',
        parent: 'Current Assets',
        isPrimary: false,
        status: 'active'
      },
      {
        companyId: company.id,
        name: 'Sundry Creditors',
        parent: 'Current Liabilities',
        isPrimary: false,
        status: 'active'
      }
    ]

    // Delete existing ledger groups for the company first
    const deleted = await prisma.ledgerGroup.deleteMany({
      where: { companyId: company.id }
    })
    console.log(`Deleted ${deleted.count} existing ledger groups for company: ${company.name}`)

    // Insert new data
    const created = await prisma.ledgerGroup.createMany({
      data: LEDGER_GROUPS,
      skipDuplicates: true // Skip if name already exists
    })
    console.log(`✓ Successfully created ${created.count} ledger groups for company: ${company.name}`)
  } catch (error) {
    console.error('Error seeding ledger groups:', error.message)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

seed()

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()
try {
  await prisma.priceListImportItem.deleteMany({})
  await prisma.priceListImport.deleteMany({})
  await prisma.itemPrice.deleteMany({})
  await prisma.itemVariantOption.deleteMany({})
  await prisma.itemVariant.deleteMany({})
  await prisma.variantOption.deleteMany({})
  await prisma.itemTaxRate.deleteMany({})
  await prisma.item.deleteMany({})
  await prisma.itemGroup.deleteMany({})

  const counts = {
    groups: await prisma.itemGroup.count(),
    items: await prisma.item.count(),
    variants: await prisma.itemVariant.count(),
    prices: await prisma.itemPrice.count(),
    imports: await prisma.priceListImport.count()
  }
  console.log('CLEANED_ALL_ITEM_DATA:', counts)
} finally {
  await prisma.$disconnect()
}

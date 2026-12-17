-- CreateTable
CREATE TABLE "companies" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "regType" TEXT NOT NULL DEFAULT 'Regular',
    "gstin" TEXT,
    "pan" TEXT,
    "address" TEXT,
    "pincode" TEXT,
    "city" TEXT,
    "state" TEXT,
    "stateCode" TEXT,
    "contact" TEXT,
    "email" TEXT,
    "validFrom" TEXT,
    "validTo" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "deletedBy" TEXT,
    "isOpened" BOOLEAN NOT NULL DEFAULT false,
    "logoStyle1" TEXT,
    "stampStyle1" TEXT,
    "signStyle1" TEXT,
    "logoStyle2" TEXT,
    "stampStyle2" TEXT,
    "signStyle2" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "companies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "item_groups" (
    "id" SERIAL NOT NULL,
    "companyId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "parent" TEXT,
    "hsn" TEXT,
    "gst" TEXT NOT NULL DEFAULT '18.00',
    "status" TEXT NOT NULL DEFAULT 'active',
    "deletedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "item_groups_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "items" (
    "id" SERIAL NOT NULL,
    "companyId" INTEGER NOT NULL,
    "groupId" INTEGER,
    "name" TEXT NOT NULL,
    "shortName" TEXT,
    "sku" TEXT,
    "uom" TEXT NOT NULL DEFAULT 'NOS',
    "hsn" TEXT,
    "gst" TEXT NOT NULL DEFAULT '18.00',
    "salesPrice" TEXT,
    "purchasePrice" TEXT,
    "salesInc" BOOLEAN NOT NULL DEFAULT false,
    "purchInc" BOOLEAN NOT NULL DEFAULT false,
    "opQty" TEXT,
    "valRate" TEXT,
    "reorder" TEXT,
    "mBatch" BOOLEAN NOT NULL DEFAULT false,
    "mExp" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'active',
    "deletedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ledger_groups" (
    "id" SERIAL NOT NULL,
    "companyId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "parent" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "deletedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ledger_groups_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "item_groups" ADD CONSTRAINT "item_groups_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "items" ADD CONSTRAINT "items_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "items" ADD CONSTRAINT "items_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "item_groups"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_groups" ADD CONSTRAINT "ledger_groups_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

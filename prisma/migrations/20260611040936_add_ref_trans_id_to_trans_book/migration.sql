-- AlterTable
ALTER TABLE "ledger_groups" ADD COLUMN     "isPrimary" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "ledgers" (
    "id" SERIAL NOT NULL,
    "companyId" INTEGER NOT NULL,
    "ledgerGroupId" INTEGER,
    "name" TEXT NOT NULL,
    "shortName" TEXT,
    "group" TEXT NOT NULL,
    "openingBal" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "balType" TEXT,
    "regType" TEXT NOT NULL DEFAULT 'Regular',
    "gstin" TEXT,
    "pan" TEXT,
    "address" TEXT,
    "city" TEXT,
    "state" TEXT,
    "mobile" TEXT,
    "contactPerson" TEXT,
    "email" TEXT,
    "accountNo" TEXT,
    "ifscCode" TEXT,
    "upiCode" TEXT,
    "bankAddress" TEXT,
    "bankContact" TEXT,
    "bankMobile" TEXT,
    "creditLimit" TEXT,
    "creditDays" TEXT,
    "msmeType" TEXT,
    "udyamRegNo" TEXT,
    "msmeActivity" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "deletedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ledgers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trans_books" (
    "id" SERIAL NOT NULL,
    "companyId" INTEGER NOT NULL,
    "transType" TEXT NOT NULL,
    "docNo" TEXT,
    "transDate" TEXT,
    "crLedgerId" INTEGER,
    "drLedgerId" INTEGER,
    "inwardNo" TEXT,
    "transRemark" TEXT,
    "netAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "refTransId" INTEGER,
    "isDeleted" BOOLEAN NOT NULL DEFAULT false,
    "deletedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "trans_books_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "purchase_transactions" (
    "id" SERIAL NOT NULL,
    "transId" INTEGER NOT NULL,
    "hsnCode" TEXT,
    "creditDays" TEXT,
    "dueDate" TEXT,
    "roundOff" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "billTotal" TEXT,
    "stateCode" TEXT,
    "stateLabel" TEXT,
    "addressFull" TEXT,
    "isCash" BOOLEAN NOT NULL DEFAULT false,
    "manualPartyName" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "purchase_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trans_items" (
    "id" SERIAL NOT NULL,
    "transId" INTEGER NOT NULL,
    "itemId" INTEGER,
    "itemName" TEXT,
    "itemSku" TEXT,
    "itemUom" TEXT,
    "itemHsn" TEXT,
    "itemQty" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "itemRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "itemTaxrate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "itemTaxAmt" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "itemTotal" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "itemBatch" TEXT,
    "itemExpiry" TEXT,
    "itemRemark" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "trans_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app_settings" (
    "id" SERIAL NOT NULL,
    "companyId" INTEGER NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "app_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_transactions" (
    "id" SERIAL NOT NULL,
    "transId" INTEGER NOT NULL,
    "roundOff" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "stateCode" TEXT,
    "stateLabel" TEXT,
    "addressFull" TEXT,
    "isCash" BOOLEAN NOT NULL DEFAULT false,
    "manualPartyName" TEXT,
    "creditDays" TEXT,
    "dueDate" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sales_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "purchase_transactions_transId_key" ON "purchase_transactions"("transId");

-- CreateIndex
CREATE UNIQUE INDEX "app_settings_companyId_key_key" ON "app_settings"("companyId", "key");

-- CreateIndex
CREATE UNIQUE INDEX "sales_transactions_transId_key" ON "sales_transactions"("transId");

-- AddForeignKey
ALTER TABLE "ledgers" ADD CONSTRAINT "ledgers_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledgers" ADD CONSTRAINT "ledgers_ledgerGroupId_fkey" FOREIGN KEY ("ledgerGroupId") REFERENCES "ledger_groups"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trans_books" ADD CONSTRAINT "trans_books_crLedgerId_fkey" FOREIGN KEY ("crLedgerId") REFERENCES "ledgers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trans_books" ADD CONSTRAINT "trans_books_drLedgerId_fkey" FOREIGN KEY ("drLedgerId") REFERENCES "ledgers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_transactions" ADD CONSTRAINT "purchase_transactions_transId_fkey" FOREIGN KEY ("transId") REFERENCES "trans_books"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trans_items" ADD CONSTRAINT "trans_items_transId_fkey" FOREIGN KEY ("transId") REFERENCES "trans_books"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trans_items" ADD CONSTRAINT "trans_items_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "items"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "app_settings" ADD CONSTRAINT "app_settings_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_transactions" ADD CONSTRAINT "sales_transactions_transId_fkey" FOREIGN KEY ("transId") REFERENCES "trans_books"("id") ON DELETE CASCADE ON UPDATE CASCADE;

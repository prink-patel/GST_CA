-- Auto-generated file. Do not edit manually.
-- Regenerate with: npm run db:bootstrap:generate
-- CreateTable
CREATE TABLE IF NOT EXISTS "users" (
    "id" SERIAL NOT NULL,
    "username" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phoneNumber" TEXT,
    "password" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'OWNER',
    "status" TEXT NOT NULL DEFAULT 'active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "companies" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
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
CREATE TABLE IF NOT EXISTS "item_groups" (
    "id" SERIAL NOT NULL,
    "companyId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "parentId" INTEGER,
    "hsn" TEXT,
    "gst" TEXT NOT NULL DEFAULT '18.00',
    "status" TEXT NOT NULL DEFAULT 'active',
    "deletedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "item_groups_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "items" (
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
    "cessRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "isExempt" BOOLEAN NOT NULL DEFAULT false,
    "isNilRated" BOOLEAN NOT NULL DEFAULT false,
    "isNonGst" BOOLEAN NOT NULL DEFAULT false,
    "mrp" TEXT,
    "needsRateReview" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'active',
    "deletedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "ledger_groups" (
    "id" SERIAL NOT NULL,
    "companyId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "parentId" INTEGER,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'active',
    "deletedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ledger_groups_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "ledgers" (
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
CREATE TABLE IF NOT EXISTS "trans_books" (
    "id" SERIAL NOT NULL,
    "companyId" INTEGER NOT NULL,
    "gstinId" INTEGER,
    "fyId" INTEGER,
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
CREATE TABLE IF NOT EXISTS "purchase_transactions" (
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
    "docSubType" TEXT NOT NULL DEFAULT 'PURCHASE',
    "isRcm" BOOLEAN NOT NULL DEFAULT false,
    "billOfEntryNo" TEXT,
    "billOfEntryDate" TEXT,
    "portCode" TEXT,
    "freightCharges" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "otherCharges" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "purchase_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "sales_transactions" (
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
    "docSubType" TEXT NOT NULL DEFAULT 'TAX_INVOICE',
    "supplyCategory" TEXT NOT NULL DEFAULT 'B2B',
    "exportType" TEXT,
    "lutNo" TEXT,
    "lutDate" TEXT,
    "shippingBillNo" TEXT,
    "shippingBillDate" TEXT,
    "portCode" TEXT,
    "shipToAddressId" INTEGER,
    "shipToStateCode" TEXT,
    "isRcm" BOOLEAN NOT NULL DEFAULT false,
    "posOverride" BOOLEAN NOT NULL DEFAULT false,
    "posOverrideReason" TEXT,
    "creditNoteReason" TEXT,
    "freightCharges" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "otherCharges" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "tcsAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "irn" TEXT,
    "ackNo" TEXT,
    "ackDate" TEXT,
    "signedQrCode" TEXT,
    "irnStatus" TEXT,
    "ewayBillNo" TEXT,
    "ewayBillDate" TEXT,
    "ewayValidUpto" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sales_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "trans_items" (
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
    "itemDiscountPct" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "itemDiscountAmt" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "cessRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "cessAmt" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "supplyNature" TEXT NOT NULL DEFAULT 'TAXABLE',
    "itcEligibility" TEXT NOT NULL DEFAULT 'ELIGIBLE',
    "inputType" TEXT NOT NULL DEFAULT 'INPUTS',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "trans_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "app_settings" (
    "id" SERIAL NOT NULL,
    "companyId" INTEGER NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "app_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "payment_transactions" (
    "id" SERIAL NOT NULL,
    "transId" INTEGER NOT NULL,
    "paymentAgainst" TEXT NOT NULL DEFAULT 'PurchaseInvoices',
    "isCash" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "payment_modes" (
    "id" SERIAL NOT NULL,
    "transId" INTEGER NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "mode" TEXT NOT NULL DEFAULT 'Bank Transfer',
    "amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "refNo" TEXT,
    "instDate" TEXT,
    "bankName" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_modes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "payment_allocations" (
    "id" SERIAL NOT NULL,
    "transId" INTEGER NOT NULL,
    "invoiceTransId" INTEGER NOT NULL,
    "allocatedAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_allocations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "units" (
    "id" SERIAL NOT NULL,
    "companyId" INTEGER NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "decimalPlaces" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "units_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "company_gstins" (
    "id" SERIAL NOT NULL,
    "companyId" INTEGER NOT NULL,
    "gstin" TEXT NOT NULL,
    "regType" TEXT NOT NULL DEFAULT 'Regular',
    "stateCode" TEXT NOT NULL,
    "stateName" TEXT,
    "tradeName" TEXT,
    "address" TEXT,
    "pincode" TEXT,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "filingFreq" TEXT NOT NULL DEFAULT 'MONTHLY',
    "aatoSlab" TEXT NOT NULL DEFAULT 'BELOW_5CR',
    "status" TEXT NOT NULL DEFAULT 'active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "company_gstins_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "financial_years" (
    "id" SERIAL NOT NULL,
    "companyId" INTEGER NOT NULL,
    "code" TEXT NOT NULL,
    "startDate" TEXT NOT NULL,
    "endDate" TEXT NOT NULL,
    "isCurrent" BOOLEAN NOT NULL DEFAULT false,
    "isClosed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "financial_years_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "ledger_addresses" (
    "id" SERIAL NOT NULL,
    "ledgerId" INTEGER NOT NULL,
    "label" TEXT NOT NULL DEFAULT 'Primary',
    "addressType" TEXT NOT NULL DEFAULT 'BOTH',
    "address" TEXT NOT NULL,
    "city" TEXT,
    "pincode" TEXT,
    "stateCode" TEXT NOT NULL,
    "stateName" TEXT,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ledger_addresses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "item_tax_rates" (
    "id" SERIAL NOT NULL,
    "itemId" INTEGER NOT NULL,
    "hsnCode" TEXT,
    "gstRate" DOUBLE PRECISION NOT NULL,
    "cessRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "cessNonAdvol" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "effectiveFrom" TEXT NOT NULL,
    "effectiveTo" TEXT,
    "source" TEXT NOT NULL DEFAULT 'MANUAL',
    "needsReview" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "item_tax_rates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "audit_logs" (
    "id" SERIAL NOT NULL,
    "companyId" INTEGER NOT NULL,
    "userId" INTEGER,
    "username" TEXT,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "oldValues" TEXT,
    "newValues" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "filing_period_locks" (
    "id" SERIAL NOT NULL,
    "companyId" INTEGER NOT NULL,
    "gstin" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "returnType" TEXT NOT NULL,
    "lockedBy" TEXT,
    "lockedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "filing_period_locks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "rulepack_versions" (
    "id" SERIAL NOT NULL,
    "version" TEXT NOT NULL,
    "publishedAt" TEXT NOT NULL,
    "signature" TEXT NOT NULL,
    "payload" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "appliedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rulepack_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "portal_jobs" (
    "id" SERIAL NOT NULL,
    "companyId" INTEGER NOT NULL,
    "gstin" TEXT NOT NULL,
    "jobType" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "payload" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lastError" TEXT,
    "responseData" TEXT,
    "nextRetryAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "portal_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "users_username_key" ON "users"("username");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "trans_books_companyId_transType_transDate_idx" ON "trans_books"("companyId", "transType", "transDate");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "trans_books_companyId_fyId_transType_idx" ON "trans_books"("companyId", "fyId", "transType");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "purchase_transactions_transId_key" ON "purchase_transactions"("transId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "sales_transactions_transId_key" ON "sales_transactions"("transId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "trans_items_transId_itemHsn_idx" ON "trans_items"("transId", "itemHsn");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "app_settings_companyId_key_key" ON "app_settings"("companyId", "key");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "payment_transactions_transId_key" ON "payment_transactions"("transId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "payment_modes_transId_idx" ON "payment_modes"("transId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "payment_allocations_transId_idx" ON "payment_allocations"("transId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "payment_allocations_invoiceTransId_idx" ON "payment_allocations"("invoiceTransId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "units_companyId_code_key" ON "units"("companyId", "code");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "company_gstins_companyId_gstin_key" ON "company_gstins"("companyId", "gstin");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "financial_years_companyId_code_key" ON "financial_years"("companyId", "code");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ledger_addresses_ledgerId_idx" ON "ledger_addresses"("ledgerId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "item_tax_rates_itemId_effectiveFrom_idx" ON "item_tax_rates"("itemId", "effectiveFrom");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "audit_logs_companyId_entityType_createdAt_idx" ON "audit_logs"("companyId", "entityType", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "filing_period_locks_companyId_gstin_period_returnType_key" ON "filing_period_locks"("companyId", "gstin", "period", "returnType");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "rulepack_versions_version_key" ON "rulepack_versions"("version");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "portal_jobs_idempotencyKey_key" ON "portal_jobs"("idempotencyKey");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "portal_jobs_status_nextRetryAt_idx" ON "portal_jobs"("status", "nextRetryAt");

-- AddForeignKey
ALTER TABLE "companies" ADD CONSTRAINT "companies_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "item_groups" ADD CONSTRAINT "item_groups_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "item_groups" ADD CONSTRAINT "item_groups_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "item_groups"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "items" ADD CONSTRAINT "items_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "items" ADD CONSTRAINT "items_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "item_groups"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_groups" ADD CONSTRAINT "ledger_groups_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_groups" ADD CONSTRAINT "ledger_groups_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "ledger_groups"("id") ON DELETE SET NULL ON UPDATE CASCADE;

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
ALTER TABLE "sales_transactions" ADD CONSTRAINT "sales_transactions_transId_fkey" FOREIGN KEY ("transId") REFERENCES "trans_books"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trans_items" ADD CONSTRAINT "trans_items_transId_fkey" FOREIGN KEY ("transId") REFERENCES "trans_books"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trans_items" ADD CONSTRAINT "trans_items_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "items"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "app_settings" ADD CONSTRAINT "app_settings_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_transactions" ADD CONSTRAINT "payment_transactions_transId_fkey" FOREIGN KEY ("transId") REFERENCES "trans_books"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_modes" ADD CONSTRAINT "payment_modes_transId_fkey" FOREIGN KEY ("transId") REFERENCES "trans_books"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_allocations" ADD CONSTRAINT "payment_allocations_transId_fkey" FOREIGN KEY ("transId") REFERENCES "trans_books"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_allocations" ADD CONSTRAINT "payment_allocations_invoiceTransId_fkey" FOREIGN KEY ("invoiceTransId") REFERENCES "trans_books"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "units" ADD CONSTRAINT "units_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "company_gstins" ADD CONSTRAINT "company_gstins_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "financial_years" ADD CONSTRAINT "financial_years_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_addresses" ADD CONSTRAINT "ledger_addresses_ledgerId_fkey" FOREIGN KEY ("ledgerId") REFERENCES "ledgers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "item_tax_rates" ADD CONSTRAINT "item_tax_rates_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "filing_period_locks" ADD CONSTRAINT "filing_period_locks_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portal_jobs" ADD CONSTRAINT "portal_jobs_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

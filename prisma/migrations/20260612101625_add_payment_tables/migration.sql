-- CreateTable
CREATE TABLE "payment_transactions" (
    "id" SERIAL NOT NULL,
    "transId" INTEGER NOT NULL,
    "paymentAgainst" TEXT NOT NULL DEFAULT 'PurchaseInvoices',
    "isCash" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_modes" (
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
CREATE TABLE "payment_allocations" (
    "id" SERIAL NOT NULL,
    "transId" INTEGER NOT NULL,
    "invoiceTransId" INTEGER NOT NULL,
    "allocatedAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_allocations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "payment_transactions_transId_key" ON "payment_transactions"("transId");

-- CreateIndex
CREATE INDEX "payment_modes_transId_idx" ON "payment_modes"("transId");

-- CreateIndex
CREATE INDEX "payment_allocations_transId_idx" ON "payment_allocations"("transId");

-- CreateIndex
CREATE INDEX "payment_allocations_invoiceTransId_idx" ON "payment_allocations"("invoiceTransId");

-- AddForeignKey
ALTER TABLE "payment_transactions" ADD CONSTRAINT "payment_transactions_transId_fkey" FOREIGN KEY ("transId") REFERENCES "trans_books"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_modes" ADD CONSTRAINT "payment_modes_transId_fkey" FOREIGN KEY ("transId") REFERENCES "trans_books"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_allocations" ADD CONSTRAINT "payment_allocations_transId_fkey" FOREIGN KEY ("transId") REFERENCES "trans_books"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_allocations" ADD CONSTRAINT "payment_allocations_invoiceTransId_fkey" FOREIGN KEY ("invoiceTransId") REFERENCES "trans_books"("id") ON DELETE CASCADE ON UPDATE CASCADE;

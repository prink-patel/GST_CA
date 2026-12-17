# 03-er-diagram.md: Live PostgreSQL ER Diagram & Schema Inventory

**Source:** Queried directly from `information_schema.columns`, `pg_index`, and `pg_constraint` on read-only database `audit_ro` (`user: audit_ro_user`, `port: 5432`, `is_superuser: off`).

## 1. Mermaid ER Diagram

```mermaid
erDiagram
  app_settings {
    integer id
    integer companyId
    text key
    text value
    timestamp_without_time_zone createdAt
    timestamp_without_time_zone updatedAt
  }
  audit_logs {
    integer id
    integer companyId
    integer userId
    text username
    text entityType
    text entityId
    text action
    text oldValues
    text newValues
    timestamp_without_time_zone createdAt
  }
  companies {
    integer id
    text name
    text regType
    text gstin
    text pan
    text address
    text pincode
    text city
    text state
    text stateCode
    text contact
    text email
    text validFrom
    text validTo
    text status
    text deletedBy
    boolean isOpened
    text logoStyle1
    text stampStyle1
    text signStyle1
    text logoStyle2
    text stampStyle2
    text signStyle2
    timestamp_without_time_zone createdAt
    timestamp_without_time_zone updatedAt
    integer userId
  }
  company_gstins {
    integer id
    integer companyId
    text gstin
    text regType
    text stateCode
    text stateName
    text tradeName
    text address
    text pincode
    boolean isPrimary
    text filingFreq
    text aatoSlab
    text status
    timestamp_without_time_zone createdAt
    timestamp_without_time_zone updatedAt
  }
  filing_period_locks {
    integer id
    integer companyId
    text gstin
    text period
    text returnType
    text lockedBy
    timestamp_without_time_zone lockedAt
  }
  financial_years {
    integer id
    integer companyId
    text code
    text startDate
    text endDate
    boolean isCurrent
    boolean isClosed
    timestamp_without_time_zone createdAt
    timestamp_without_time_zone updatedAt
  }
  item_groups {
    integer id
    integer companyId
    text name
    text hsn
    text gst
    text status
    text deletedBy
    timestamp_without_time_zone createdAt
    timestamp_without_time_zone updatedAt
    integer parentId
    jsonb displaySettings
  }
  item_prices {
    integer id
    integer variantId
    text priceType
    double_precision amount
    timestamp_without_time_zone createdAt
    timestamp_without_time_zone updatedAt
    integer importId
  }
  item_tax_rates {
    integer id
    integer itemId
    text hsnCode
    double_precision gstRate
    double_precision cessRate
    double_precision cessNonAdvol
    text effectiveFrom
    text effectiveTo
    text source
    boolean needsReview
    timestamp_without_time_zone createdAt
  }
  item_variant_options {
    integer id
    integer itemId
    integer optionId
  }
  item_variants {
    integer id
    integer companyId
    integer itemId
    text variantName
    text displayName
    text sku
    text barcode
    text image
    double_precision opQty
    double_precision purchasePrice
    double_precision salesPrice
    boolean active
    text status
    timestamp_without_time_zone createdAt
    timestamp_without_time_zone updatedAt
  }
  items {
    integer id
    integer companyId
    integer groupId
    text name
    text shortName
    text sku
    text uom
    text hsn
    text gst
    text salesPrice
    text purchasePrice
    boolean salesInc
    boolean purchInc
    text opQty
    text valRate
    text reorder
    boolean mBatch
    boolean mExp
    text status
    text deletedBy
    timestamp_without_time_zone createdAt
    timestamp_without_time_zone updatedAt
    double_precision cessRate
    boolean isExempt
    boolean isNilRated
    boolean isNonGst
    text mrp
    boolean needsRateReview
    text baseSku
    boolean hasVariants
    text image
    text specification
    integer innerGroupId
    integer mainGroupId
    text series
  }
  ledger_addresses {
    integer id
    integer ledgerId
    text label
    text addressType
    text address
    text city
    text pincode
    text stateCode
    text stateName
    boolean isDefault
    timestamp_without_time_zone createdAt
    timestamp_without_time_zone updatedAt
  }
  ledger_groups {
    integer id
    integer companyId
    text name
    text status
    text deletedBy
    timestamp_without_time_zone createdAt
    timestamp_without_time_zone updatedAt
    boolean isPrimary
    integer parentId
  }
  ledgers {
    integer id
    integer companyId
    integer ledgerGroupId
    text name
    text shortName
    text group
    double_precision openingBal
    text balType
    text regType
    text gstin
    text pan
    text address
    text city
    text state
    text mobile
    text contactPerson
    text email
    text accountNo
    text ifscCode
    text upiCode
    text bankAddress
    text bankContact
    text bankMobile
    text creditLimit
    text creditDays
    text msmeType
    text udyamRegNo
    text msmeActivity
    text status
    text deletedBy
    timestamp_without_time_zone createdAt
    timestamp_without_time_zone updatedAt
  }
  payment_allocations {
    integer id
    integer transId
    integer invoiceTransId
    double_precision allocatedAmount
    integer sortOrder
    timestamp_without_time_zone createdAt
    timestamp_without_time_zone updatedAt
  }
  payment_modes {
    integer id
    integer transId
    integer sortOrder
    text mode
    double_precision amount
    text refNo
    text instDate
    text bankName
    timestamp_without_time_zone createdAt
    timestamp_without_time_zone updatedAt
  }
  payment_transactions {
    integer id
    integer transId
    text paymentAgainst
    boolean isCash
    timestamp_without_time_zone createdAt
    timestamp_without_time_zone updatedAt
  }
  portal_jobs {
    integer id
    integer companyId
    text gstin
    text jobType
    text idempotencyKey
    text payload
    text status
    integer attempts
    text lastError
    text responseData
    timestamp_without_time_zone nextRetryAt
    timestamp_without_time_zone createdAt
    timestamp_without_time_zone updatedAt
  }
  price_list_import_items {
    integer id
    integer importId
    integer pageNumber
    jsonb extractedData
    double_precision confidence
    text validationStatus
    boolean approved
    timestamp_without_time_zone createdAt
  }
  price_list_imports {
    integer id
    integer companyId
    text fileName
    timestamp_without_time_zone importDate
    text status
    text engineUsed
    integer totalRecords
    integer approvedRecords
    timestamp_without_time_zone createdAt
  }
  purchase_transactions {
    integer id
    integer transId
    text hsnCode
    text creditDays
    text dueDate
    double_precision roundOff
    text billTotal
    text stateCode
    text stateLabel
    text addressFull
    boolean isCash
    text manualPartyName
    timestamp_without_time_zone createdAt
    timestamp_without_time_zone updatedAt
    text billOfEntryDate
    text billOfEntryNo
    text docSubType
    double_precision freightCharges
    boolean isRcm
    double_precision otherCharges
    text portCode
  }
  rulepack_versions {
    integer id
    text version
    text publishedAt
    text signature
    text payload
    boolean isActive
    timestamp_without_time_zone appliedAt
  }
  sales_transactions {
    integer id
    integer transId
    double_precision roundOff
    text stateCode
    text stateLabel
    text addressFull
    boolean isCash
    text manualPartyName
    text creditDays
    text dueDate
    timestamp_without_time_zone createdAt
    timestamp_without_time_zone updatedAt
    text ackDate
    text ackNo
    text creditNoteReason
    text docSubType
    text ewayBillDate
    text ewayBillNo
    text ewayValidUpto
    text exportType
    double_precision freightCharges
    text irn
    text irnStatus
    boolean isRcm
    text lutDate
    text lutNo
    double_precision otherCharges
    text portCode
    boolean posOverride
    text posOverrideReason
    integer shipToAddressId
    text shipToStateCode
    text shippingBillDate
    text shippingBillNo
    text signedQrCode
    text supplyCategory
    double_precision tcsAmount
  }
  trans_books {
    integer id
    integer companyId
    text transType
    text docNo
    text transDate
    integer crLedgerId
    integer drLedgerId
    text inwardNo
    text transRemark
    double_precision netAmount
    integer refTransId
    boolean isDeleted
    text deletedBy
    timestamp_without_time_zone createdAt
    timestamp_without_time_zone updatedAt
    integer fyId
    integer gstinId
  }
  trans_items {
    integer id
    integer transId
    integer itemId
    text itemName
    text itemSku
    text itemUom
    text itemHsn
    double_precision itemQty
    double_precision itemRate
    double_precision itemTaxrate
    double_precision itemTaxAmt
    double_precision itemTotal
    text itemBatch
    text itemExpiry
    text itemRemark
    integer sortOrder
    timestamp_without_time_zone createdAt
    timestamp_without_time_zone updatedAt
    double_precision cessAmt
    double_precision cessRate
    text inputType
    text itcEligibility
    double_precision itemDiscountAmt
    double_precision itemDiscountPct
    text supplyNature
    integer variantId
  }
  units {
    integer id
    integer companyId
    text code
    text name
    integer decimalPlaces
    text status
    timestamp_without_time_zone createdAt
    timestamp_without_time_zone updatedAt
  }
  users {
    integer id
    text username
    text firstName
    text lastName
    text email
    text phoneNumber
    text password
    text status
    timestamp_without_time_zone createdAt
    timestamp_without_time_zone updatedAt
    text role
  }
  variant_options {
    integer id
    integer companyId
    text name
    boolean active
    timestamp_without_time_zone createdAt
    integer sortOrder
  }
  companies ||--o{ app_settings : "companyId (DEL:CASCADE)"
  companies ||--o{ audit_logs : "companyId (DEL:CASCADE)"
  users ||--o{ companies : "userId (DEL:CASCADE)"
  companies ||--o{ company_gstins : "companyId (DEL:CASCADE)"
  companies ||--o{ filing_period_locks : "companyId (DEL:CASCADE)"
  companies ||--o{ financial_years : "companyId (DEL:CASCADE)"
  companies ||--o{ item_groups : "companyId (DEL:CASCADE)"
  item_groups ||--o{ item_groups : "parentId (DEL:SET NULL)"
  price_list_imports ||--o{ item_prices : "importId (DEL:SET NULL)"
  item_variants ||--o{ item_prices : "variantId (DEL:CASCADE)"
  items ||--o{ item_tax_rates : "itemId (DEL:CASCADE)"
  items ||--o{ item_variant_options : "itemId (DEL:CASCADE)"
  variant_options ||--o{ item_variant_options : "optionId (DEL:CASCADE)"
  companies ||--o{ item_variants : "companyId (DEL:CASCADE)"
  items ||--o{ item_variants : "itemId (DEL:CASCADE)"
  companies ||--o{ items : "companyId (DEL:CASCADE)"
  item_groups ||--o{ items : "groupId (DEL:SET NULL)"
  item_groups ||--o{ items : "innerGroupId (DEL:SET NULL)"
  item_groups ||--o{ items : "mainGroupId (DEL:SET NULL)"
  ledgers ||--o{ ledger_addresses : "ledgerId (DEL:CASCADE)"
  companies ||--o{ ledger_groups : "companyId (DEL:CASCADE)"
  ledger_groups ||--o{ ledger_groups : "parentId (DEL:SET NULL)"
  companies ||--o{ ledgers : "companyId (DEL:CASCADE)"
  ledger_groups ||--o{ ledgers : "ledgerGroupId (DEL:SET NULL)"
  trans_books ||--o{ payment_allocations : "invoiceTransId (DEL:CASCADE)"
  trans_books ||--o{ payment_allocations : "transId (DEL:CASCADE)"
  trans_books ||--o{ payment_modes : "transId (DEL:CASCADE)"
  trans_books ||--o{ payment_transactions : "transId (DEL:CASCADE)"
  companies ||--o{ portal_jobs : "companyId (DEL:CASCADE)"
  price_list_imports ||--o{ price_list_import_items : "importId (DEL:CASCADE)"
  companies ||--o{ price_list_imports : "companyId (DEL:CASCADE)"
  trans_books ||--o{ purchase_transactions : "transId (DEL:CASCADE)"
  trans_books ||--o{ sales_transactions : "transId (DEL:CASCADE)"
  ledgers ||--o{ trans_books : "crLedgerId (DEL:SET NULL)"
  ledgers ||--o{ trans_books : "drLedgerId (DEL:SET NULL)"
  items ||--o{ trans_items : "itemId (DEL:SET NULL)"
  trans_books ||--o{ trans_items : "transId (DEL:CASCADE)"
  item_variants ||--o{ trans_items : "variantId (DEL:SET NULL)"
  companies ||--o{ units : "companyId (DEL:CASCADE)"
  companies ||--o{ variant_options : "companyId (DEL:CASCADE)"
```

## 2. Tables, Money Types, Keys & Indexes (`30` tables, `40` FKs, `59` indexes)

| Table | Columns | Money / Qty Column Types | Foreign Keys (`pg_constraint`) | Primary / Unique / Indexes (`pg_index`) |
|---|---|---|---|---|
| `_prisma_migrations` | 8 | — | None | PK: `_prisma_migrations_pkey` |
| `app_settings` | 6 | — | `companyId->companies.id` (DEL `CASCADE`) | UQ: `app_settings_companyId_key_key`<br/>PK: `app_settings_pkey` |
| `audit_logs` | 10 | — | `companyId->companies.id` (DEL `CASCADE`) | IX: `audit_logs_companyId_entityType_createdAt_idx`<br/>PK: `audit_logs_pkey` |
| `companies` | 26 | — | `userId->users.id` (DEL `CASCADE`) | PK: `companies_pkey` |
| `company_gstins` | 15 | — | `companyId->companies.id` (DEL `CASCADE`) | UQ: `company_gstins_companyId_gstin_key`<br/>PK: `company_gstins_pkey` |
| `filing_period_locks` | 7 | — | `companyId->companies.id` (DEL `CASCADE`) | UQ: `filing_period_locks_companyId_gstin_period_returnType_key`<br/>PK: `filing_period_locks_pkey` |
| `financial_years` | 9 | — | `companyId->companies.id` (DEL `CASCADE`) | UQ: `financial_years_companyId_code_key`<br/>PK: `financial_years_pkey` |
| `item_groups` | 11 | — | `companyId->companies.id` (DEL `CASCADE`)<br/>`parentId->item_groups.id` (DEL `SET NULL`) | PK: `item_groups_pkey` |
| `item_prices` | 7 | `priceType:text`, `amount:float8` | `importId->price_list_imports.id` (DEL `SET NULL`)<br/>`variantId->item_variants.id` (DEL `CASCADE`) | PK: `item_prices_pkey`<br/>UQ: `item_prices_variantId_priceType_key` |
| `item_tax_rates` | 11 | `gstRate:float8`, `cessRate:float8`, `cessNonAdvol:float8` | `itemId->items.id` (DEL `CASCADE`) | IX: `item_tax_rates_itemId_effectiveFrom_idx`<br/>PK: `item_tax_rates_pkey` |
| `item_variant_options` | 3 | — | `itemId->items.id` (DEL `CASCADE`)<br/>`optionId->variant_options.id` (DEL `CASCADE`) | UQ: `item_variant_options_itemId_optionId_key`<br/>PK: `item_variant_options_pkey` |
| `item_variants` | 15 | `opQty:float8`, `purchasePrice:float8`, `salesPrice:float8` | `companyId->companies.id` (DEL `CASCADE`)<br/>`itemId->items.id` (DEL `CASCADE`) | IX: `item_variants_companyId_itemId_idx`<br/>PK: `item_variants_pkey` |
| `items` | 35 | `salesPrice:text`, `purchasePrice:text`, `opQty:text`, `valRate:text`, `cessRate:float8`, `isNilRated:bool`, `needsRateReview:bool` | `companyId->companies.id` (DEL `CASCADE`)<br/>`groupId->item_groups.id` (DEL `SET NULL`)<br/>`innerGroupId->item_groups.id` (DEL `SET NULL`)<br/>`mainGroupId->item_groups.id` (DEL `SET NULL`) | IX: `items_companyId_mainGroupId_innerGroupId_idx`<br/>PK: `items_pkey` |
| `ledger_addresses` | 12 | — | `ledgerId->ledgers.id` (DEL `CASCADE`) | IX: `ledger_addresses_ledgerId_idx`<br/>PK: `ledger_addresses_pkey` |
| `ledger_groups` | 9 | — | `companyId->companies.id` (DEL `CASCADE`)<br/>`parentId->ledger_groups.id` (DEL `SET NULL`) | PK: `ledger_groups_pkey` |
| `ledgers` | 32 | `openingBal:float8`, `balType:text` | `companyId->companies.id` (DEL `CASCADE`)<br/>`ledgerGroupId->ledger_groups.id` (DEL `SET NULL`) | PK: `ledgers_pkey` |
| `payment_allocations` | 7 | `allocatedAmount:float8` | `invoiceTransId->trans_books.id` (DEL `CASCADE`)<br/>`transId->trans_books.id` (DEL `CASCADE`) | IX: `payment_allocations_invoiceTransId_idx`<br/>PK: `payment_allocations_pkey`<br/>IX: `payment_allocations_transId_idx` |
| `payment_modes` | 10 | `amount:float8` | `transId->trans_books.id` (DEL `CASCADE`) | PK: `payment_modes_pkey`<br/>IX: `payment_modes_transId_idx` |
| `payment_transactions` | 6 | — | `transId->trans_books.id` (DEL `CASCADE`) | PK: `payment_transactions_pkey`<br/>UQ: `payment_transactions_transId_key` |
| `portal_jobs` | 13 | — | `companyId->companies.id` (DEL `CASCADE`) | UQ: `portal_jobs_idempotencyKey_key`<br/>PK: `portal_jobs_pkey`<br/>IX: `portal_jobs_status_nextRetryAt_idx` |
| `price_list_import_items` | 8 | `confidence:float8` | `importId->price_list_imports.id` (DEL `CASCADE`) | IX: `price_list_import_items_importId_idx`<br/>PK: `price_list_import_items_pkey` |
| `price_list_imports` | 9 | `totalRecords:int4` | `companyId->companies.id` (DEL `CASCADE`) | IX: `price_list_imports_companyId_importDate_idx`<br/>PK: `price_list_imports_pkey` |
| `purchase_transactions` | 21 | `roundOff:float8`, `billTotal:text`, `freightCharges:float8`, `otherCharges:float8` | `transId->trans_books.id` (DEL `CASCADE`) | PK: `purchase_transactions_pkey`<br/>UQ: `purchase_transactions_transId_key` |
| `rulepack_versions` | 7 | — | None | PK: `rulepack_versions_pkey`<br/>UQ: `rulepack_versions_version_key` |
| `sales_transactions` | 37 | `roundOff:float8`, `freightCharges:float8`, `otherCharges:float8`, `tcsAmount:float8` | `transId->trans_books.id` (DEL `CASCADE`) | PK: `sales_transactions_pkey`<br/>UQ: `sales_transactions_transId_key` |
| `trans_books` | 17 | `netAmount:float8` | `crLedgerId->ledgers.id` (DEL `SET NULL`)<br/>`drLedgerId->ledgers.id` (DEL `SET NULL`) | IX: `trans_books_companyId_fyId_transType_idx`<br/>IX: `trans_books_companyId_transType_transDate_idx`<br/>PK: `trans_books_pkey` |
| `trans_items` | 26 | `itemQty:float8`, `itemRate:float8`, `itemTaxrate:float8`, `itemTaxAmt:float8`, `itemTotal:float8`, `cessAmt:float8`, `cessRate:float8`, `itemDiscountAmt:float8`, `itemDiscountPct:float8` | `itemId->items.id` (DEL `SET NULL`)<br/>`transId->trans_books.id` (DEL `CASCADE`)<br/>`variantId->item_variants.id` (DEL `SET NULL`) | PK: `trans_items_pkey`<br/>IX: `trans_items_transId_itemHsn_idx` |
| `units` | 8 | — | `companyId->companies.id` (DEL `CASCADE`) | UQ: `units_companyId_code_key`<br/>PK: `units_pkey` |
| `users` | 11 | — | None | UQ: `users_email_key`<br/>PK: `users_pkey`<br/>UQ: `users_username_key` |
| `variant_options` | 6 | — | `companyId->companies.id` (DEL `CASCADE`) | UQ: `variant_options_companyId_name_key`<br/>PK: `variant_options_pkey` |

## 3. Database Integrity, Scoping & Data Type Findings

- **Money & Quantity Data Types (`Critical`):** Zero PostgreSQL `NUMERIC`/`DECIMAL` columns exist. All financial totals, tax amounts, discounts, allocations, and quantities use **`double precision` (`float8`)** — and **`items` stores `salesPrice`, `purchasePrice`, `opQty`, `valRate`, `reorder`, `gst`, `mrp` as `text` (`String`)**.
- **CHECK Constraints (`Critical`):** **0 `CHECK` constraints (`contype = 'c'`)** exist in `pg_constraint` (no DB-level debit=credit enforcement, non-negative stock check, or enum guard).
- **Company, FY & Document Uniqueness Gaps:**
  - `trans_books.companyId`, `trans_books.fyId`, `trans_books.gstinId`, and `trans_books.refTransId` have **no FK constraints** in PostgreSQL (orphan `fyId` / `gstinId` / `companyId` / `refTransId` rows are permitted by DB).
  - **No unique index on `trans_books` invoice number** `(companyId, fyId, docNo)` or `(gstinId, fyId, docNo)` in `pg_index` -> concurrent saves can insert duplicate `docNo` values.
  - `audit_logs` uses standard table grants rather than append-only trigger/privilege restrictions, and `audit_logs_companyId_fkey` has `ON DELETE CASCADE` (deleting a company cascades and erases its audit trail!).
  - Single-ledger-pair header design on `trans_books` (`crLedgerId`, `drLedgerId` + `netAmount` + item rows in `trans_items`): multi-rate taxes, TDS/TCS, freight, bank charges, and multi-line journal/contra postings do NOT have a normalized `voucher_lines` (Dr/Cr posting lines) table.
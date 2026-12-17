# 07 — Report, Analytics, Summary & Statutory Feature Logic Trace (Stage 2 As-Is)

**Workspace:** `c:\Users\prink\Documents\project\gst_desktop_jitubhai\adtani-gst-desktop-app-169b9c482914`  
**Audit Database Verified:** `host=::1/128`, `port=5432`, `db=audit_ro`, `user=audit_ro_user`, `is_superuser=false`, write blocked (`SQLSTATE 42501`).

---

## 1. Executive Summary & Critical Findings (`VERIFIED`)

1. **[Critical] No Posted General Ledger / Journal Table:** There is no `journal_entries` or `ledger_postings` table in `prisma/schema.prisma`. Every report/analytics/summary query aggregates `TransBook` (`drLedgerId`, `crLedgerId`, `netAmount`) and `TransItem` directly or executes ad-hoc JS calculations in controllers.
2. **[Critical] Systemic Double-Entry (`drLedgerId`/`crLedgerId`) Inversion Corrupts All Account & Receivable/Payable Views:**
   - **Sales (`SalesMasterAdd.jsx:964-965`):** Saves Customer in `crLedgerId` and Sales Ledger in `drLedgerId` (inverted — should be Dr Customer, Cr Sales).
   - **Sales Return (`SalesReturnAdd.jsx:25-28, 967-968`):** Saves Customer in `crLedgerId` (same side as Sales!) and sends `'LOCAL_SALES_RETURN'` / `'INTERSTATE_SALES_RETURN'` which `sanitizeLedgerId` coerces to `drLedgerId = null`.
   - **Purchase (`PurchaseMasterAdd.jsx:1011-1012`):** Supplier in `crLedgerId`, Purchase in `drLedgerId` (standard).
   - **Purchase Return (`PurchaseReturnAdd.jsx:1038-1039`):** Supplier remains in `crLedgerId` (not swapped — credits Supplier again instead of debiting Supplier).
   - **Payment (`PaymentAdd.jsx:691-692, 920, 954`):** Explicitly labels and sends Party in `crLedgerId` (`Party / Ledger (Cr Side)`) and Bank/Cash in `drLedgerId` (`Bank / Cash (Dr Side)`) — inverted.
   - **Receipt (`ReceiptAdd.jsx:903-904, 1200, 1238`):** Customer in `crLedgerId`, Bank/Cash in `drLedgerId` (standard for Receipt, **yet fails knock-off** against Sales because `receipt.controller.js:237-244` queries `where.drLedgerId = customerId`, returning 0 pending invoices!).
   - **Financial Distortion:** In `analytics.controller.js:115-121, 232-241` and `ledger.controller.js:58-63`, Debtors go negative (`Cr`), `totalReceivables` (`closingBalType === 'Dr'`) excludes credit-sale Customers, and `paymentTotal` is credited to Bank/Cash instead of Suppliers.
3. **[Critical] 11 Required Section 11 Reports Missing + 6 Partial (0 Reconciled Statements):** Out of the 17 reports mandated by `docs/REQUIREMENTS.md:73-74`, **none** exist as complete GAAP/GST reports. Zero reports read from a balanced double-entry posting table, and **zero** reports provide voucher drill-down (`LedgerStatementModal.jsx`, `StockSummary.jsx` drawer, and `BusinessAnalytics.jsx` have no row click-through).
4. **[High] Single Export Across Entire Reporting Layer:** Only `StockSummary.jsx:106-151` supports CSV export. `BusinessAnalytics.jsx`, `LedgerStatementModal.jsx`, and all 7 transaction list screens lack CSV/Excel export.

---

## 2. Detailed Trace of Existing Report, Summary & Ledger Endpoints (`VERIFIED`)

### 2.1 `src/main/api/controllers/analytics.controller.js` (`GET /api/analytics/summary`, L1–340) & `BusinessAnalytics.jsx` (L1–287)
- **Data Sources (`L18-31`):** Reads `company`, `item` (`status: { not: 'deleted' }`), `ledger` (`status: { not: 'deleted' }`), and `transBook` (`isDeleted: false`, including `transItems`, `salesTransaction`, `purchaseTransaction`), sorted by `transDate asc, id asc`.
- **Date Filtering Defects:**
  - `inRange(d)` (`L33-38`) returns `true` when `!d` (null/blank `transDate` leaks into filtered periods).
  - `itemCostAgg` (`L41-54`) aggregates weighted-average purchase rate across **all** `Purchase` history regardless of `from`/`to`, ignoring `opQty` and `PurchaseReturn`; falls back to `master?.purchasePrice || master?.valRate || 0` (`L57-62`).
  - Party `runningSigned` (`L115-121`) executes **before** `if (!inRange(tx.transDate)) continue` (`L122`), making closing balances, `totalReceivables`, and `totalPayables` permanently **all-time** even when `from`/`to` dates are selected.
- **P&L / Turnover / Profit Bugs (`L124-204`):**
  - `Sales`: adds GST-inclusive `tx.netAmount` to `totalSales` (`L125`), while item `revenue` uses `qty * rate - itemDiscountAmt` (excluding `itemDiscountPct`, `freightCharges`, `otherCharges`, `tcsAmount`, `roundOff`) (`L133`).
  - `SalesReturn` (`L163-167`): reduces `totalSalesReturn` and `outputGst` **but never reverses `itemStatsMap`, `totalCogs`, `grossProfit`, `crParty.salesTotal`, or `crParty.estimatedProfit`**.
  - `PurchaseReturn` (`L182-186`): reduces `totalPurchaseReturn` and `inputGst` **but never reduces `crParty.purchaseTotal`**.
  - `Expense` (`L187-188`): adds GST-inclusive `tx.netAmount` to `totalExpenses` while omitting `Expense` input GST from `inputGst`.
  - `netProfit` (`L203`): `grossProfit - totalExpenses` (omits sales returns impact on COGS/profit, opening/closing stock deltas, direct/indirect incomes, and depreciation).
- **GST & Rule 37 Bugs (`L171-186, L266-305`):**
  - `outputGst` / `inputGst` ignore `Expense` GST, `isRcm`, `itcEligibility`, `cessAmt`, and CGST/SGST/IGST head utilization (`GstTaxEngine.calculateItcSetOff` unused).
  - Rule 37 warning (`L175-181`) checks every `Purchase` in range with `ageDays >= 150 && !tx.purchaseTransaction?.isCash`, **ignoring `PaymentAllocation` and settled payments**!
- **UI (`BusinessAnalytics.jsx`):** Renders 6 KPI cards (`Net Sales`, `Net Purchases`, `Gross Profit`, `Net Profit (After Exp)`, `Receivables (Debtors)`, `Payables (Creditors)`) and 3 tabs (`CA Financial Advisor`, `Item Sales, Price & Profit`, `Party-Wise Ledger & Profit`), with a `Statement` button opening `LedgerStatementModal`. **No CSV/Excel export, no item or voucher drill-down.**

### 2.2 `src/main/api/controllers/ledger.controller.js` (`getLedgers` L5–77, `getLedgerStatement` L296–396) & `LedgerStatementModal.jsx` (L1–218)
- **`getLedgers`:** Queries `TransBook` (`isDeleted: false`) grouped by `drLedgerId` and `crLedgerId` (`L42-53`), returning `netSigned = openSign * openingBal + totalDr - totalCr` (`L59-63`). Note `LedgersMaster.jsx:322` displays `currentBal` under a column header still titled `Opening Bal.`.
- **`getLedgerStatement`:** Fetches all non-deleted `TransBook` matching `OR: [{ drLedgerId: id }, { crLedgerId: id }]` across all FYs (`FinancialYear` unused), rolls pre-`from` entries into opening balance, skips `txDate > to`, and relies directly on upstream `drLedgerId`/`crLedgerId` sides.
- **`LedgerStatementModal.jsx`:** Opened from `LedgersMaster.jsx:971` and `BusinessAnalytics.jsx:259`. Offers date filter, Print, and WhatsApp share; **no CSV export, no voucher drill-down** (`L171-187`).

### 2.3 `src/main/api/controllers/stock.controller.js` (L1–238) & `StockSummary.jsx` (L1–475)
- **`getStockSummary` (`L3-143`):**
  - Uses `Item.deletedBy: null` (`L13-16`) instead of `status: { not: 'deleted' }` (`item.controller.js:440` / `analytics.controller.js:20`), risking deleted items appearing if `deletedBy` is null.
  - Sums all-time `TransItem` movements (`Purchase` / `SalesReturn` -> inward; `Sales` / `PurchaseReturn` -> outward) with **no date filtering**.
  - Static valuation: `rate = parseFloat(item.valRate) || parseFloat(item.purchasePrice) || 0`; clamps negative stock values to `0` (`Math.max(0, closing * rate)`, `L90-91`). Not FIFO or Weighted Average.
  - Ignores `ItemVariant.opQty` and `TransItem.variantId` (variant-blind).
- **`getItemStockLedger` (`L145-238`) vs `stockApi.js:13-19` & `StockSummary.jsx:93`:**
  - **Parameter Mismatch (`High`):** `StockSummary.jsx:93` passes `{ companyId }` to `stockApi.getItemStockLedger`, which drops `companyId` (`stockApi.js:13-19` reads only `fromDate, toDate`); meanwhile `stock.controller.js:148` destructures `{ companyId }` (ignoring `fromDate, toDate`) and never filters `transItem.findMany` by `companyId` (`L160-180`), potentially leaking cross-company movements if `itemId` matched!
- **`StockSummary.jsx`:** Has 5 KPI cards, search/group/status filters, CSV export (`L106-151`), and Item Stock Ledger drawer (**no voucher drill-down**).

### 2.4 `payment.controller.js` & `Payment.jsx` vs `receipt.controller.js` & `Receipt.jsx`
- **`payment.controller.js` (`getPendingInvoices` L86–174, `getPaymentSummary` L572–669):**
  - `getPendingInvoices` queries `Purchase` / `PurchaseReturn` by `crLedgerId` and deducts non-deleted `PaymentAllocation` (does not deduct unallocated Purchase Returns).
  - `getPaymentSummary` declares `today` (`L612`) and never uses it -> `overduePending` (`L641-653`) sums **all** unpaid credit & cash Purchase balances regardless of `dueDate`! No `from`/`to` date filter.
- **`receipt.controller.js` (`getReceiptSummary` L29–134, `getReceiptPendingInvoices` L216–302):**
  - **[Critical] `getReceiptPendingInvoices` (`L237-244`)** filters `where.drLedgerId = parseInt(partyLedgerId, 10)`, which **returns 0 Sales invoices** because `SalesMasterAdd.jsx:964` stores the customer in `crLedgerId`.
  - `getReceiptSummary` omits `from`/`to` date filtering and invoices lacking `dueDate`. Creates a separate `new PrismaClient()` at `L3` instead of using `database/client.js`.
- **UI Grids (`Payment.jsx`, `Receipt.jsx`):** Render 4 summary cards (with `cursor-pointer` styling but no `onClick` handlers) and `DataGrid` totals; no CSV export.

### 2.5 Other Transaction List Screens
- `SalesMaster.jsx`, `PurchaseMaster.jsx`, `SalesReturn.jsx`, `PurchaseReturn.jsx`: CRUD `DataGrid` views with Active/Deleted toggle and column filters/sort; **no summary cards, no date range picker, no CSV export**. (`SalesMaster` includes Print Tax Invoice + E-Way Bill modals; `PurchaseReturn` includes `SelectPurchaseDrawer`.)
- `ExpenseMaster.jsx`: Active-only `DataGrid` (no Deleted toggle!), 4 client-computed summary cards (`Total Expenses`, `Unpaid Payables`, `Cash Expenses`, `Bank / Card Paid` at `L152-155, 230-247`), no CSV export.

---

## 3. Audit of All 17 Reports in `docs/REQUIREMENTS.md §11` (`VERIFIED`)

Navigation confirmed via `menuStructure.jsx:107-119`, `componentRegistry.js:49-66`, `server.js:389-406`:

| # | Required Report (`REQUIREMENTS.md §11`) | Status | Reads Posted Ledger or Private Calc? | Date & Deleted Filters | Voucher Drill-Down? | Evidence & Specific Gaps |
|---|---|---|---|---|---|---|
| 1 | **Day Book** | **MISSING** | N/A | N/A | No | Zero occurrences in `src/`; no chronological cross-voucher register exists. |
| 2 | **Cash Book** | **MISSING** | N/A | N/A | No | Zero occurrences in `src/`; generic `LedgerStatementModal` distorted by `PaymentAdd` Cr/Dr inversion. |
| 3 | **Bank Book** | **MISSING** | N/A | N/A | No | Zero occurrences in `src/`; generic `LedgerStatementModal` distorted by `PaymentAdd` Cr/Dr inversion. |
| 4 | **General Ledger** | **PARTIAL** | Reads `TransBook` (`drLedgerId`/`crLedgerId`) directly (`ledger.controller.js:310-321`) | `from`/`to` (`!d` edge); `isDeleted: false` | **No** (`LedgerStatementModal:171-187`) | Only per-ledger modal from `LedgersMaster`/`BusinessAnalytics`; no standalone GL view, group tree, or FY scope. |
| 5 | **Customer Ledger** | **PARTIAL** | `ledger.controller.js:310-321` + `analytics.controller.js:77-122` | `getLedgerStatement` filters; `analytics` closing bal ignores `to` | **No** | Corrupted: `SalesMasterAdd.jsx:964` stores Customer on `Cr`, making Debtor balances negative (`Cr`). |
| 6 | **Supplier Ledger** | **PARTIAL** | Same as Customer Ledger | Same as Customer Ledger | **No** | Corrupted: `PaymentAdd.jsx:691,920` & `PurchaseReturnAdd.jsx:1038` store Supplier on `Cr`, inflating payables. |
| 7 | **Trial Balance** | **MISSING** | N/A | N/A | No | Zero occurrences in `src/`. Cannot verify Dr = Cr (`CLAUDE.md §3`). |
| 8 | **Profit & Loss** | **MISSING** (KPI stub) | Private calc in `analytics.controller.js:124-203` | `Sales`/`Expense` filtered (`!d` leaks); `itemCostAgg` all-time | **No** | Only KPI numbers in `BusinessAnalytics.jsx:103-112`; ignores `SalesReturn` in profit, opening/closing stock, indirect income, Schedule III format. |
| 9 | **Balance Sheet** | **MISSING** | N/A | N/A | No | Zero occurrences in `src/`. |
| 10 | **Cash Flow** | **MISSING** | N/A | N/A | No | Zero occurrences in `src/` (only string `"Tax & Cash Flow"` in advisor card). |
| 11 | **Sales Register** | **PARTIAL** (CRUD grid) | `sales.controller.js:1140-1190` | Active/Deleted toggle; **no date range filter** in `SalesMaster.jsx`; **no CSV** | Opens edit/view (`SalesMaster:443-474`) | CRUD list only; no taxable/CGST/SGST/IGST/cess columns or totals row. |
| 12 | **Purchase Register** | **PARTIAL** (CRUD grid) | `purchase.controller.js:1287-1320` | Active/Deleted toggle; **no date range filter** in `PurchaseMaster.jsx`; **no CSV** | Opens edit/view (`PurchaseMaster:313-345`) | CRUD list only; no taxable/ITC/GST split columns or totals row. |
| 13 | **Stock Reports** | **PARTIAL** | Private calc (`Item.opQty` + `TransItem` in `stock.controller.js:3-143`) | `isDeleted: false`, `deletedBy: null`; **no date range filter** | **No** (`StockSummary:427-455`) | Has CSV export; static valuation rate; ignores variants; `getItemStockLedger` ignores `companyId` & dates. |
| 14 | **GST Reports** | **MISSING** (KPI stub) | Private calc (`analytics.controller.js:138,166,172,185,275`) | `inRange` (`!d` leaks); `isDeleted: false` | **No** | No GSTR-1 / 1A / 2B / 3B / 9, no aggregate HSN summary report, no JSON export. |
| 15 | **Receivables** | **PARTIAL** | `analytics.controller.js:232-236` & `receipt.controller.js:68-120` | No closing date filter | **No** | `analytics` misses credit Customers due to `crLedgerId` inversion; `Receipt` cards only track due-dated / partial pending. |
| 16 | **Payables** | **PARTIAL** | `analytics.controller.js:237-241` & `payment.controller.js:615-653` | No closing date filter | **No** | `analytics` distorted by `Payment` inversion; `payment.controller:612` ignores `today`, counting undue & cash bills as overdue. |
| 17 | **Outstanding Ageing** | **MISSING** | N/A | N/A | No | Zero 0–30 / 31–60 / 61–90 / 90+ ageing bucket reports anywhere in `src/`. |

---

## 4. Statutory & Architectural Existence Check (`VERIFIED` + `CLAUDE.md §3/4`)

| Area | Status | Schema Evidence | Runtime / UI Behaviour & Evidence |
|---|---|---|---|
| **1. Bank Reconciliation (BRS)** | **NOT IMPLEMENTED** | No statement import table, no `clearedDate` or `reconciled` columns on `TransBook` / `PaymentMode` (`prisma/schema.prisma:317-351, 490-506`). | `0` matches in `src/`, `prisma/`, `scripts/`. |
| **2. Fixed Assets & Depreciation** | **NOT IMPLEMENTED** | Only seeded primary `LedgerGroup` `'Fixed Assets'` (`ledgerGroup.controller.js:11`, `seed-ledger-groups.js:22`). | `0` matches for asset register, WDV, SLM, or depreciation in `src/`, `prisma/`, `scripts/`. |
| **3. Income Tax TDS / TCS (194C/194J/206C)** | **NOT IMPLEMENTED** (isolated `tcsAmount` field only) | `SalesTransaction.tcsAmount` (`prisma/schema.prisma:408`); no TDS tables, sections, or Purchase/Payment TDS fields. | `sales.controller.js:1258,1332` accepts `tcsAmount` (`SalesMasterAdd.jsx` never collects/sends it); `gstTaxEngine.js:213,216` adds it to `subTotal`; zero deduction/challan/Form 26Q/27EQ logic. |
| **4. GST TDS / TCS (Sec 51 / 52, `VERIFY-WITH-CA`)** | **NOT IMPLEMENTED** | Only `{ code: "TDS_TCS" }` option in `rulepack-2026.12.json:13`. | `0` matches for Sec 51/52, GSTR-7, or GSTR-8 anywhere in `src/`, `prisma/`, `scripts/`. |
| **5. MSME Tracking (45-day Sec 43B(h), `VERIFY-WITH-CA`)** | **DATA CAPTURE ONLY** | `Ledger.msmeType`, `udyamRegNo`, `msmeActivity` (`prisma/schema.prisma:299-301`, migration `20260611040936`). | Captured/displayed in `ledger.controller.js:124-126,168-170,209-211,249-251` and `LedgersMaster*`. **Zero** due-date warnings, 45-day tracking, or disallowance reports in `purchase`, `payment`, or `analytics`. |
| **6. ITC Reversal (Rule 37, Rules 42/43, `VERIFY-WITH-CA`)** | **Rule 37 ADVISORY ONLY (Buggy); Rule 42/43 NOT IMPLEMENTED** | `TransItem.itcEligibility` (`'ELIGIBLE'`), `inputType` (`'INPUTS'`) (`prisma/schema.prisma:446-447`); `rulepack-2026.12.json:40` (`180` days). | `itcEligibility` & `inputType` have **0 usages** in `src/`. `analytics.controller.js:174-181` warns at `>= 150` days without checking `PaymentAllocation`. Zero Rules 42/43 logic. |
| **7. GSTR-2B Reconciliation & IMS** | **NOT IMPLEMENTED** | `rulepack-2026.12.json:39,48,64-65`. No GSTR-2B or IMS tables in Prisma. | Only static text mentions in `analytics.controller.js:282,294`. |
| **8. Sync / Offline Mechanism** | **NOT IMPLEMENTED** | `PortalJob` table exists (`prisma/schema.prisma:675-694`, `0` rows in `audit_ro`). | App talks directly to PostgreSQL (`DATABASE_URL`); `PortalJob` has `0` references in `src/`. Only local CSV/Text parser and `localStorage` prefs (`authStore.js`, `StockPdfUploadModal.jsx:61,257`) exist; no sync or conflict engine exists. |

### Dead Statutory Schema Tables (All Confirmed `0` Rows in `audit_ro` & `0` Runtime Refs in `src/`)
- `CompanyGstin` (`prisma/schema.prisma:544-565`)
- `FinancialYear` (`prisma/schema.prisma:568-583`)
- `LedgerAddress` (`prisma/schema.prisma:586-604`)
- `ItemTaxRate` (`prisma/schema.prisma:607-624`)
- `FilingPeriodLock` (`prisma/schema.prisma:646-659`)
- `PortalJob` (`prisma/schema.prisma:675-694`)

---

## 5. Questions & Scope Boundary Notes for Owner (`REQUIREMENTS.md §13`)

- **Proposal (`REQUIREMENTS.md §13`):** Bank Reconciliation, Fixed Assets & Depreciation, Income-Tax TDS/TCS (beyond `SalesTransaction.tcsAmount`), GST TDS/TCS (Sec 51/52), and active Sec 43B(h) MSME payment alerts/reporting are **missing** from `REQUIREMENTS.md §3–5, §11` yet critical for Indian SME/CA compliance (`CLAUDE.md §3–4`). These will be surfaced as explicit `QUESTION FOR ME` items with options and consequences in **Stage 3A**.

---

## 6. Coverage Statement & Files NOT Read Directly

- **Directly verified in this session + Researcher `bb696623...` full file reads:** `src/main/api/controllers/{analytics,stock,receipt,payment,ledger,sales,purchase,expense}.controller.js`; `src/renderer/src/pages/reports/BusinessAnalytics.jsx`; `src/renderer/src/components/common/LedgerStatementModal.jsx`; `src/renderer/src/pages/items/StockSummary.jsx`; `src/renderer/src/pages/transactions/{Payment,Receipt,SalesMaster,PurchaseMaster,SalesReturn,PurchaseReturn,ExpenseMaster}.jsx`; `src/renderer/src/routes/menuStructure.jsx`; `src/renderer/src/config/componentRegistry.js`; `src/main/api/server.js`; `prisma/schema.prisma`; `resources/rulepacks/rulepack-2026.12.json`.
- **Files NOT Opened Line-by-Line in Report Trace:** `src/main/api/controllers/{auth,company,item,itemGroup,ledgerGroup,unit}.controller.js`; `src/main/api/routes/*` (other than server mount + sales/purchase/payment/receipt/expense); `src/main/api/services/documentAuditor.service.js`; `src/renderer/src/pages/{auth,companies}/*`; CRUD sub-views under `items/*` and `ledgers/*`; `*View`/`*Delete`/`*Update` transaction pages not explicitly cited; `prisma/migrations/*`.

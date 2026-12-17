# 05 — Accounting Logic, Rounding & Money Types (Stage 2 As-Is)

**Workspace:** `c:\Users\prink\Documents\project\gst_desktop_jitubhai\adtani-gst-desktop-app-169b9c482914`  
**Audit Database Verified:** `host=::1/128`, `port=5432`, `db=audit_ro`, `user=audit_ro_user`, `is_superuser=false`, write blocked (`SQLSTATE 42501`).

---

## Executive Summary (`VERIFIED`)

1. **[Critical] Floating-Point & String Money Storage:** Zero `Decimal` / `NUMERIC` columns exist anywhere in PostgreSQL (`prisma/schema.prisma`). Every amount and quantity column uses `Float` (`DOUBLE PRECISION`) or `String?`.
2. **[Critical] Systemic Double-Entry (`drLedgerId` / `crLedgerId`) Sign & Side Inversions:** Live `audit_ro` query confirms `2` active `Sales` vouchers store `Sales` in `drLedgerId` and `Sundry Creditors` in `crLedgerId`. Because `ledger.controller.js` and `analytics.controller.js` compute `netSigned = openSigned + totalDr - totalCr` (`+Dr / -Cr`), Customer balances go negative (`Cr`), `SalesReturn` sends non-numeric string ledger IDs coerced to `null`, `PurchaseReturn` credits Supplier again instead of debiting Supplier, `Payment` labels & stores Supplier as `Cr` and Bank/Cash as `Dr`, and `receipt.controller.js` queries `where.drLedgerId` expecting Customer on Dr -> returning `0` Sales invoices!
3. **[Critical] Zero Posted GL Table / Zero Journal or Contra Vouchers:** No general-ledger posting table, `Journal` voucher, `Contra` voucher, FY closing carry-forward, cancellation/reversal workflow, or concurrency sequence lock exists in the codebase. `TransBook.fyId` and `TransBook.gstinId` are `0/11` populated in `audit_ro`.
4. **[Critical] Active Runtime Bugs Found During Trace:**
   - `PurchaseReturnAdd.jsx:458, 491-495, 568-569` throws `TypeError: Cannot read properties of undefined (reading 'id')` on New Purchase Return mount before `ledgerList` finishes loading (`purchaseLedgerList[0].id`).
   - `sales.controller.js:1398-1474` (`updateSale`) throws `ReferenceError` on every edit (`17` undeclared fields referenced at `L1456-1472`).
   - `ExpenseMasterUpdate.jsx:65-74, 236-237` drops `expRows[].ledgerId` & `bankLedgerId`, wiping `drLedgerId` (and non-vendor `crLedgerId`) to `null`, while `expense.controller.js:179-240` runs `deleteMany` + `update` **without `prisma.$transaction`**.

---

## 0. Money & Quantity Data Types (`VERIFIED`)

### 0.1 Database & Prisma Schema (`prisma/schema.prisma`)
| Model (`@@map`) | `Float` (`DOUBLE PRECISION`) Fields | `String?` Numeric/Money Fields | Schema Lines |
|---|---|---|---|
| `TransBook` (`trans_books`) | `netAmount` | — | `prisma/schema.prisma:317–351` |
| `SalesTransaction` (`sales_transactions`) | `roundOff`, `freightCharges`, `otherCharges`, `tcsAmount` | `creditDays` | `prisma/schema.prisma:381–423` |
| `PurchaseTransaction` (`purchase_transactions`) | `roundOff`, `freightCharges`, `otherCharges` | `billTotal`, `creditDays` | `prisma/schema.prisma:353–379` |
| `PaymentTransaction` (`payment_transactions`) | — (metadata only) | — | `prisma/schema.prisma:476–487` |
| `PaymentMode` (`payment_modes`) | `amount` | — | `prisma/schema.prisma:490–506` |
| `PaymentAllocation` (`payment_allocations`) | `allocatedAmount` | — | `prisma/schema.prisma:509–524` |
| `TransItem` (`trans_items`) | `itemQty`, `itemRate`, `itemTaxrate`, `itemTaxAmt`, `itemTotal`, `itemDiscountPct`, `itemDiscountAmt`, `cessRate`, `cessAmt` | — | `prisma/schema.prisma:425–459` |
| `Ledger` (`ledgers`) | `openingBal` | `creditLimit`, `creditDays` | `prisma/schema.prisma:273–315` |
| `Item` (`items`) | `cessRate` | `gst`, `salesPrice`, `purchasePrice`, `opQty`, `valRate`, `reorder`, `mrp` | `prisma/schema.prisma:100–148` |
| `ItemVariant` (`item_variants`) | `opQty`, `purchasePrice`, `salesPrice` | — | `prisma/schema.prisma:177–201` |
| `ItemPrice` (`item_prices`) | `amount` | — | `prisma/schema.prisma:203–217` |

### 0.2 Backend & Frontend Money Types
- **Frontend JS:** `number` (`parseFloat(...) || 0`) and formatted decimals in state (`.toFixed(2)` strings). No `decimal.js` / `big.js` library installed (`package.json`).
- **Backend Node/Express:** Native `Number` / `parseFloat(...)` in all transaction controllers (`sales`, `purchase`, `payment`, `receipt`, `expense`, `ledger`, `stock`, `analytics`). **Exception:** `documentAuditor.service.js:126–192` uses ES `BigInt` paise integer arithmetic (`toPaise`, `multiplyQtyRateToPaise`) exclusively for OCR invoice verification.

---

## 1. Cross-Module Double-Entry (`drLedgerId` / `crLedgerId`) Sign & Side Matrix (`VERIFIED`)

`ledger.controller.js:58–71, 323–367` and `analytics.controller.js:116–120` compute ledger balances via:
`netSigned = openingSigned + sum(Dr) - sum(Cr)` (`Dr` positive `+`, `Cr` negative `-`).

### 1.1 Code Behaviour vs Accounting Standard
| # | `transType` | UI `drLedgerId` | UI `crLedgerId` | Standard Accounting | Actual Balance Effect (`+Dr / -Cr`) |
|---|---|---|---|---|---|
| 1 | `Sales` | `salesLedgerId` | `customerId` (or `null` if manual) | Dr Customer, Cr Sales | **INVERTED:** Debits Sales (+), Credits Customer (−). Breaks `receipt.controller.js:243` (`where.drLedgerId`). |
| 2 | `SalesReturn` (Credit Note) | `'LOCAL_SALES_RETURN'` / `'INTERSTATE_SALES_RETURN'` -> `parseInt` = **`null`** | `customerId` (or `null` if manual) | Dr Sales Return, Cr Customer | `drLedgerId` **always `null`**; Credits Customer (−) on same side as `Sales`. |
| 3 | `Purchase` | `purchaseLedgerId` | `ledgerId` (Supplier) (or `null` if manual) | Dr Purchase, Cr Supplier | Standard: Debits Purchase (+), Credits Supplier (−). |
| 4 | `PurchaseReturn` (Debit Note) | `purchaseLedgerId` | `ledgerId` (Supplier) | Dr Supplier, Cr Purchase Return | **NOT SWAPPED:** Identical to Purchase; Credits Supplier (−) instead of debiting Supplier! |
| 5 | `Payment` | `drLedgerId` (Bank/Cash) | `crLedgerId` (Party) | Dr Party, Cr Bank/Cash | **INVERTED:** UI labels Party `(Cr Side)` & Bank `(Dr Side)`, widening supplier credit and inflating bank! |
| 6 | `Receipt` | `drLedgerId` (Bank/Cash) | `crLedgerId` (Customer) | Dr Bank/Cash, Cr Customer | Standard for Receipt, **but** Sales credited Customer too (doubles credit instead of clearing receivable). |
| 7 | `Expense` | `expRows[0]?.ledgerId \|\| null` (wiped to `null` on Update) | `vendorLedgerId \|\| pmtRows[0]?.bankLedgerId \|\| null` | Dr Expense(s), Cr Vendor/Bank | Rows `2..N` lose `ledgerId`; `ExpenseMasterUpdate.jsx` always wipes `drLedgerId` to `null`. |
| 8 | `Journal` | **Does not exist** | — | — | `0` models/routes/controllers/UI in repo (`journal\|contra` regex confirmed `0` matches). |
| 9 | `Contra` | **Does not exist** | — | — | `0` models/routes/controllers/UI in repo. |

### 1.2 Live `audit_ro` SQL Proof (Observed During Stage 2)
```sql
SELECT tb."transType", COUNT(*)::int AS cnt,
       COALESCE(dr."group", '<NULL>') AS dr_group,
       COALESCE(cr."group", '<NULL>') AS cr_group
FROM trans_books tb
LEFT JOIN ledgers dr ON dr.id = tb."drLedgerId"
LEFT JOIN ledgers cr ON cr.id = tb."crLedgerId"
WHERE tb."isDeleted" = false
GROUP BY tb."transType", dr."group", cr."group"
ORDER BY tb."transType", cnt DESC;
```
- **Observed Result:** `Sales`: `2` rows with `dr_group = 'Sales', cr_group = 'Sundry Creditors'`; `1` row with `dr_group = '<NULL>', cr_group = 'Current Assets'`. `Purchase`: `1` row `'Purchase'/'Sundry Creditors'`, `1` `'<NULL>'/'Cash'`, `1` `'<NULL>'/'Current Assets'`. `Expense` (`1`), `Payment` (`2`), `Receipt` (`2`): all `<NULL>`/`<NULL>`.
- **Active FK Population (`audit_ro`):** Out of `11` active `trans_books` rows: `with_fy = 0`, `with_gstin = 0`, `with_ref = 0`.

---

## 2. End-to-End Voucher Traces (`UI -> API -> Calculation -> DB Rows`, `VERIFIED`)

### 2.1 Sales (`transType = 'Sales'`)
- **UI & Calc (`SalesMasterAdd.jsx:634–676, 927–1030`):**
  - `calcRow`: `base = q * rt`; `taxAmt = base * (tx / 100)` (`tx = 0` unless `isRegularGST`); stores `.toFixed(2)` strings on rows.
  - `totals`: sums **unrounded** `sub` and `tax`; `raw = sub + tax`; auto round-off `dec = raw - Math.floor(raw); dec >= 0.5 ? (1-dec).toFixed(2) : (-dec).toFixed(2)`; `net = raw + ro`.
  - Negative stock guard (`L687–700, 747–762`) checks `item.currentStock`, which is `undefined` because `getItems` (`L497–500`) never computes stock.
  - Sends `crLedgerId = customerId`, `drLedgerId = salesLedgerId`.
- **Route & Controller (`sales.routes.js:44–54`, `sales.controller.js:1220–1529`):**
  - `createSale` (`L1261–1390`): rejects `docNo.trim().length > 16` (`L1265`, Rule 46); checks case-insensitive duplicate `docNo` (`isDeleted: false`) outside `$transaction` returning `409` (`L1269–1281`); trusts client `netAmount`/`roundOff`/`itemTaxAmt`/`itemTotal` verbatim; writes `TransBook` + `SalesTransaction` + `TransItem[]` inside `prisma.$transaction`; calls `recordAuditLog` (`auditLogger.js`) outside `$transaction` (`L1381`).
  - `updateSale` (`L1398–1529`): **crashes (`ReferenceError`)** referencing 17 undeclared fields (`L1456–1472`); skips duplicate check & `recordAuditLog`; deletes & recreates `TransItem` in `$transaction`.
- **DB Rows Written:** `1` `trans_books` (`fyId=null`, `gstinId=null`, `crLedgerId=customerId`), `1` `sales_transactions`, `N` `trans_items`, `1` `audit_logs` on Create (`0` on Update/Delete).

### 2.2 Purchase (`transType = 'Purchase'`)
- **UI & Calc (`PurchaseMasterAdd.jsx:670–700, 918–940, 973–1057`):**
  - Identical unrounded `totals` + `.toFixed(2)` row strings; checks `dueDate <= companyValidTo` (not `invDate`); checks `checkInwardNoExists` (against `inwardNo`, not vendor `docNo`).
  - Sends `crLedgerId = supplierId`, `drLedgerId = purchaseLedgerId`, `docNo = invoiceNo`, `inwardNo = fullInward`, plus `billTotal`/`creditDays`/`dueDate`.
- **Route & Controller (`purchase.routes.js:24–25`, `purchase.controller.js:1350–1513`):**
  - **Zero backend duplicate `docNo` or `inwardNo` checks**; **ignores** `billTotal`, `creditDays`, `dueDate` (remain `null` in `purchase_transactions`); trusts client numbers; `createPurchase` & `updatePurchase` wrap `TransBook`/`PurchaseTransaction`/`TransItem` in `$transaction`; **`0` `audit_logs`**.

### 2.3 Payment (`transType = 'Payment'`)
- **UI & Calc (`PaymentAdd.jsx:545–568, 644–716, 918–965`):**
  - Sums unrounded `totPay` (`pmtRows`) & `totKnock` (`allocRows`); blocks `totPay - totKnock < -0.01` (mislabeled `'Under-Allocated!'`) or `totPay === 0`.
  - Labels & sends `crLedgerId` = Party `(Cr Side)`, `drLedgerId` = Bank/Cash `(Dr Side)` (**inverted**).
- **Route & Controller (`payment.routes.js:46–57`, `payment.controller.js:86–530`):**
  - `getPendingInvoices`: filters `where.crLedgerId = parseInt(partyLedgerId)` (`Purchase` / `PurchaseReturn`) and subtracts `PaymentAllocation`.
  - `createPayment`/`updatePayment`: checks case-sensitive duplicate `docNo` (`isDeleted: false`, HTTP `400`) outside `$transaction`; does **not** verify `sum(paymentModes) == netAmount` or `sum(allocations) <= netAmount`; writes `TransBook`, `PaymentTransaction`, `PaymentMode`, `PaymentAllocation` inside `$transaction`; **`0` `audit_logs`**.

### 2.4 Receipt (`transType = 'Receipt'`)
- **UI & Calc (`ReceiptAdd.jsx:715–775, 854–928, 1198–1255`):**
  - Sums `totRct` (`L715–718`) & `totKnock` (`L720–727`), blocks `diff < -0.01` (`'Over-Allocated!'`) or `totRct <= 0`. Sends `crLedgerId` = Customer, `drLedgerId` = Bank/Cash.
- **Route & Controller (`receipt.routes.js:52–62`, `receipt.controller.js:3, 216–302, 366–561`):**
  - Uses its own separate `new PrismaClient()` (`L3`).
  - **Broken knock-off (`L237–244`):** `getReceiptPendingInvoices` filters `where.drLedgerId = parseInt(partyLedgerId)` assuming Customer is `Dr`, returning **0 Sales invoices** because `SalesMasterAdd` stores Customer in `crLedgerId`.
  - `createReceipt`: allows `netAmount <= 0` (`netAmount != null`), checks case-sensitive duplicate outside `$transaction`, writes inside `$transaction`; **`0` `audit_logs`**.

### 2.5 Sales Return / Credit Note (`transType = 'SalesReturn'`)
- **UI & Calc (`SalesReturnAdd.jsx:25–28, 315–322, 570–583, 615–633, 962–994`):**
  - Sums selected rows (`returnQty`), always auto-rounds off; forces `returnLedgerId` to string literal `'LOCAL_SALES_RETURN'` / `'INTERSTATE_SALES_RETURN'`. Does not send `docSubType: 'CREDIT_NOTE'` or `creditNoteReason`.
- **Controller (`sales.controller.js:1156–1171, 1283–1294, 1398–1529`):**
  - `sanitizeLedgerId` coerces string `drLedgerId` to `null` (saving Customer on `crLedgerId`, `drLedgerId = null`); `updateSale` hits the same `ReferenceError` bug; `getSales(excludeReturned=true)` excludes original Sales even if the `SalesReturn` was soft-deleted (`L1157–1164`).

### 2.6 Purchase Return / Debit Note (`transType = 'PurchaseReturn'`)
- **UI & Calc (`PurchaseReturnAdd.jsx:458, 491–495, 568–569, 675–702, 961–968, 1010–1065`):**
  - **[Critical] Mount crash (`L568–569`):** Initializes `useState(parsed?.purchaseLedgerId || purchaseLedgerList[0].id)` before async `load()` populates `ledgerList`, crashing new Purchase Return opens (`TypeError`).
  - Validates `returnDate` against `today`, `validFrom`, `validTo` (`L961–968`); sends duplicate check `checkInwardNoExists(companyId, fullDN)` (searching `inwardNo`, though `fullDN` is saved in `docNo` and `origInvNo` in `inwardNo`, `L1036, 1040`); leaves `crLedgerId = supplierId` & `drLedgerId = purchaseLedgerId` (never reversed to Debit Supplier).
- **Controller (`purchase.controller.js`):** Shares `/api/purchases`; saves `docSubType: 'PURCHASE'` default (`refTransId: null`); **`0` `audit_logs`**.

### 2.7 Expense (`transType = 'Expense'`)
- **UI & Calc (`ExpenseMasterAdd.jsx:132–250`, `ExpenseMasterUpdate.jsx:65–74, 224–258`):**
  - Unrounded `rowTotal = base + base*(gst/100)` (`L132–135`), no round-off; Create sends `drLedgerId = expRows[0]?.ledgerId` (rows 2..N discarded) and `crLedgerId = vendorLedgerId || pmtRows[0]?.bankLedgerId`.
  - **Update data-loss bug (`ExpenseMasterUpdate.jsx:65–74, 236–237`):** Drops `ledgerId` from initial `expRows` state and drops `bankLedgerId` fallback -> editing any Expense wipes `drLedgerId` to `null` (and wipes `crLedgerId` if paid by bank/cash without vendor).
- **Route & Controller (`expense.routes.js:14–20`, `expense.controller.js:115–240`):**
  - `createExpense`: no duplicate check; recomputes unrounded `itemTaxAmt` / `itemTotal` while storing client `netAmount`; no `payment_transactions` or `payment_allocations`.
  - `updateExpense`: **NO `$transaction`** (`paymentMode.deleteMany` -> `transItem.deleteMany` -> `transBook.update`); omits `docNo` update; **`0` `audit_logs`**.

### 2.8 Journal & Contra (`VERIFIED ABSENT`)
- Repo-wide case-insensitive search across `src/` (`*.js`, `*.jsx`) for `journal|contra` found **0** voucher modules, routes, controllers, or UI pages (only unrelated CSS/icon strings such as `primaryContrastText` in `theme.js`).

---

## 3. Opening & Closing Balances (`VERIFIED`)

1. **Ledgers (`LedgersMasterAdd.jsx:568–610`, `ledger.controller.js:5–77, 97–260, 296–396`):**
   - `openingBal` saved as `Float`; `updateLedger` overwrites `openingBal` / `balType` unconditionally (`no` freeze, `no` audit log).
   - `getLedgers` (`L42–71`): computes `openSigned + totalDr - totalCr` across **all active `TransBook` rows (no FY/date filter)** and rounds to 2dp (`Math.round(val * 100) / 100`).
   - `getLedgerStatement` (`L296–396`): walks all transactions sorted by `transDate asc, id asc`, accumulates `< from` into `runningSigned`, skips `> to` (null/empty dates pass!), and back-computes `periodOpeningSigned = runningSigned - (totalDebit - totalCredit)`.
   - All party/cash/bank/sales balances suffer from the Section 1 Dr/Cr inversions.
2. **Stock (`ItemsMasterAdd.jsx:292–319`, `stock.controller.js:3–238`):**
   - `Item.opQty` and `Item.valRate` saved as nullable `String?` (`item.controller.js:301–302`). `ItemVariant.opQty` is **ignored**.
   - `getStockSummary`: `closing = opening + inward(Purchase + SalesReturn) - outward(Sales + PurchaseReturn)` across **all dates**, filtering `Item.deletedBy: null` (inconsistent with `status: { not: 'deleted' }`). Valuation `Math.max(0, closing * (valRate || purchasePrice || 0))` (flat rate, not FIFO or weighted average).
   - `getItemStockLedger` (`L145–238`) ignores `fromDate`/`toDate` and drops the `companyId` filter in `transItem.findMany` (`L160–180`).

---

## 4. Edit, Soft-Delete, Permanent Delete, Cancel & Reversal Lifecycle (`VERIFIED`)

- Searching routes/controllers confirmed **zero Cancel, Restore, Draft/Post, or Counter-Entry Reversal workflows exist**. (`PaymentDelete/Update.jsx` & `ReceiptDelete/Update.jsx` are commented out.)
- Every module only provides `PUT /:id` (overwrite in place; **fails with `ReferenceError` on Sales**, **runs without `$transaction` on Expense**), `DELETE /:id` (`isDeleted: true`, no referential guard against linked returns or allocations), and `DELETE /:id/permanent` (hard Prisma `delete` with `ON DELETE CASCADE` destroying `SalesTransaction`/`PurchaseTransaction`/`TransItem`/`PaymentAllocation`).
- Only `createSale` records an `AuditLog`; **0 edits, 0 deletes, and 0 Purchase/Payment/Receipt/Expense/Master mutations record any `AuditLog`**.

---

## 5. Exhaustive Rounding & Precision Inventory (`VERIFIED`)

| Component | Exact Rounding Formula | Drift / Bug |
|---|---|---|
| **Sales / Purchase / Return Entry UIs** (`SalesMasterAdd:640–675`, `PurchaseMasterAdd:673–699`, `SalesReturnAdd:321,619–632`, `PurchaseReturnAdd:678–701`) | Row `calcRow`: `(base * tax / 100).toFixed(2)`; Header `totals`: sums **unrounded** `base` & `taxAmt`, then `dec = raw - Math.floor(raw); dec >= 0.5 ? (1-dec).toFixed(2) : (-dec).toFixed(2)`, `net = raw + ro` (unrounded float). | Row total != sum-of-unrounded invoice total; `Math.floor` asymmetric for negative `raw`; `raw + ro` keeps IEEE-754 float tails. |
| **Expense UI & Controller** (`ExpenseMasterAdd:132–135`, `expense.controller:161–162`) | Unrounded `base + base*(gst/100)` (`payFull` `.toFixed(2)`). | Stores raw floats; no round-off support. |
| **`GstTaxEngine` / `TaxInvoiceModal` / `ewayBillUtils`** (`gstTaxEngine.js:121–145, 205–224, 383–385`; `TaxInvoiceModal.jsx:30`; `ewayBillUtils.js:14`) | `Math.round((Number(num) + Number.EPSILON) * 100) / 100` applied **per line**, summed, then `Math.round(subTotal)` in print (`autoRoundOff: true`) vs none in EWB (`autoRoundOff: false`). | Print Grand Total, EWB `totInvValue`, and DB `TransBook.netAmount` can all **three disagree** on the same invoice! |
| **Read Controllers** (`ledger.controller.js:66–69` vs `analytics.controller.js:3`) | `ledger.controller`: `Math.round(val * 100) / 100` (no `Number.EPSILON`). `analytics.controller`: `(Number(n) + Number.EPSILON) * 100` (broken for large/negative numbers). | Controller rounding inconsistency (`₹0.01`). |
| **Stock Summary & OCR Modal** (`stock.controller:90–91`, `StockPdfUploadModal:434`) | `stock.controller`: unrounded `closing * rate`. `StockPdfUploadModal`: `Math.round(mrp * (1 - disc/100) * 100) / 100`. OCR Validator (`documentAuditor.service:126–192`): `BigInt` paise. | Only OCR validator uses integer minor units. |

---

## 6. Numbering Sequences, Financial Years, Concurrency & Duplicate Protection (`VERIFIED`)

1. **Numbering Sequences (`*Controller.js`):** Every module derives next number via ad-hoc `findMany` string parsing in JS (`take: 10` on Sales missing `isDeleted: false`; `PurchaseReturnAdd` saves `fullDN` in `docNo` while `getNextInwardNo`/`checkInwardNoExists` search `inwardNo`; `Expense` omits `isDeleted: false`; `Sales` pre-check omits `isDeleted: false` while `createSale` filters it).
2. **`FinancialYear` / `FilingPeriodLock` / `CompanyGstin` (`VERIFIED UNUSED`):** Repo-wide search for `fyId|gstinId` returned **0 matches** in `src/`. `FinancialYear` and `FilingPeriodLock` have **0 runtime references** (`0` rows in `audit_ro`). Only UI-level `validFrom`/`validTo` date checks exist in `PurchaseMasterAdd` (`dueDate`) and `PurchaseReturnAdd` (`returnDate`).
3. **DB Uniqueness & Concurrency:** `TransBook` has **zero `@unique`/`@@unique` constraints** on document numbers (`schema.prisma:317–351`), zero `SELECT ... FOR UPDATE`, zero advisory locks, and zero optimistic version fields.
4. **Duplicate Protection Gaps:** `createSale`, `createPayment`/`updatePayment`, `createReceipt`/`updateReceipt` run `findFirst` duplicate checks **outside** `$transaction` (TOCTOU race under concurrent requests); `updateSale`, `createPurchase`, `updatePurchase`, `createExpense`, and `updateExpense` perform **zero** backend duplicate `docNo` checks; `getSales(excludeReturned=true)` fails to filter `isDeleted: false` on `SalesReturn`.

---

## 7. Coverage Statement & Files NOT Read Directly

- **Directly verified across Stage 2 (Subagent `72ffd835...` + Direct Session Spot-Reads):** `prisma/schema.prisma`, `src/main/database/client.js`, `src/main/api/utils/auditLogger.js`, `src/main/api/controllers/{sales,purchase,payment,receipt,expense,ledger,stock,analytics}.controller.js`, `src/main/api/routes/{sales,purchase,payment,receipt,expense}.routes.js`, `src/renderer/src/services/gstTaxEngine.js`, `src/renderer/src/utils/ewayBillUtils.js`, `src/renderer/src/components/common/TaxInvoiceModal.jsx`, `src/renderer/src/pages/transactions/{SalesMasterAdd,SalesReturnAdd,PurchaseMasterAdd,PurchaseReturnAdd,PaymentAdd,ReceiptAdd,ExpenseMasterAdd,ExpenseMasterUpdate}.jsx`, `src/renderer/src/pages/ledgers/LedgersMasterAdd.jsx`, `src/renderer/src/pages/items/ItemsMasterAdd.jsx`, `src/main/api/services/documentAuditor.service.js`.
- **Unread Files / Ranges:** `ExpenseMasterAdd.jsx:1–129`; `ReceiptAdd.jsx` outside `L710–1300` (minor UI markup); commented-out `Payment{Update,Delete}.jsx` & `Receipt{Update,Delete}.jsx`; `auth`/`company`/`itemGroup`/`ledgerGroup`/`unit` controllers & master list/view/delete JSX views; `prisma/migrations/*`.

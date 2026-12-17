# 06 — GST Rules, Engine & Calculation Duplication Trace (Stage 2 As-Is)

**Workspace:** `c:\Users\prink\Documents\project\gst_desktop_jitubhai\adtani-gst-desktop-app-169b9c482914`  
**Audit Database Verified:** `host=::1/128`, `port=5432`, `db=audit_ro`, `user=audit_ro_user`, `is_superuser=false`, write blocked (`SQLSTATE 42501`).

> **Statutory Note (`VERIFY-WITH-CA`):** Per `CLAUDE.md §4`, every rate slab, effective date (including GST 2.0 `2025-09-22`), turnover threshold (`₹5 Cr` / `₹10 Cr` / `₹1 Lakh` B2CL / `₹50,000` E-Way Bill / state intra-state EWB limits), time limit (`30-day` IRN window, `180-day` Rule 37 / EWB age, `Nov 30` Sec 34 note limit), HSN digit rule (`4/6` vs `2/4/6/8`), and return structure noted below is observed **as coded in the repository** and remains **`VERIFY-WITH-CA`** against official CBIC / GSTN / CGST & IGST Act notifications before Stage 3A / Stage 6.

---

## Executive Summary (`VERIFIED`)

The codebase contains **two disconnected GST architectures**:
1. **Dormant / Partially Wired Statutory Layer:** `resources/rulepacks/rulepack-2026.12.json`, `src/shared/gstRules.js`, `src/renderer/src/services/gstTaxEngine.js`, and statutory schema models/columns (`ItemTaxRate`, `LedgerAddress`, `PortalJob`, `FilingPeriodLock`, `CompanyGstin`, `FinancialYear`, `SalesTransaction.*`, `PurchaseTransaction.*`, `TransItem.*`).
2. **Active Transaction UIs & API Controllers:** `SalesMasterAdd.jsx`, `SalesReturnAdd.jsx`, `PurchaseMasterAdd.jsx`, `PurchaseReturnAdd.jsx`, `ExpenseMasterAdd.jsx`, `sales.controller.js`, `purchase.controller.js`, and `expense.controller.js` **never call `GstTaxEngine` or `gstRules`**. Instead, every form duplicates simplified inline float math (`q * rt * tx / 100`), omits discounts, cess, freight/other charges, TCS, `salesInc`/`purchInc`, Bill-to/Ship-to, RCM, and ITC eligibility, and sends unverified client totals (`netAmount`, `roundOff`, `itemTaxAmt`, `itemTotal`) that the backend persists verbatim.

### Immediate Critical Findings
- **[Critical] `sales.controller.js:1398-1474` (`updateSale`) Runtime Crash:** Destructures only legacy fields (`L1401-1419`) yet assigns 17 undeclared variables (`docSubType`, `supplyCategory`, `exportType`, `lutNo`, `lutDate`, `shippingBillNo`, `shippingBillDate`, `portCode`, `shipToAddressId`, `shipToStateCode`, `isRcm`, `posOverride`, `posOverrideReason`, `creditNoteReason`, `freightCharges`, `otherCharges`, `tcsAmount`) at `L1456-1472`, throwing a `ReferenceError` on every edit of a Sale or Sales Return.
- **[Critical] `SalesReturnAdd.jsx:25-28, 570-583, 968` Broken Return Ledger ID:** Sets `drLedgerId` to string constants `'LOCAL_SALES_RETURN'` / `'INTERSTATE_SALES_RETURN'`; `sales.controller.js:1283-1290` (`sanitizeLedgerId`) coerces strings via `parseInt` to `null` without error, saving every Sales Return with `drLedgerId = null`.
- **[Critical] `TaxInvoiceModal.jsx:16` / `ewayBillUtils.js:11` / `EwayBillGenerateModal.jsx:15` POS Precedence Inversion:** Computes `toStateCode = party.state || st.stateCode || fromStateCode`, allowing party master `party.state` to override transaction-level `st.stateCode` and ignoring `shipToStateCode` and export POS `'96'`.
- **[High] GST Slab Drift (`[0, 5, 12, 18, 28]` vs `[0, 0.25, 3, 5, 18, 40]`):** `SalesMasterAdd.jsx:19`, `PurchaseMasterAdd.jsx:21`, `ExpenseMasterAdd.jsx:5`, `ExpenseMasterUpdate.jsx:5`, `ItemsGroupMaster.jsx:1215`, and `documentAuditor.service.js:1663, 2051` hardcode legacy `[0, 5, 12, 18, 28]` while Item Master / Returns / RulePack use `[0, 0.25, 3, 5, 18, 40]`.
- **[High] Print vs Saved Total Divergence (`TaxInvoiceModal.jsx:30` vs `SalesMasterAdd.jsx:634-676`):** `TaxInvoiceModal` recalculates via `GstTaxEngine.calculateInvoiceSummary(..., { autoRoundOff: true })` (line-rounded CGST/SGST summed, forcing round-off even when manual/disabled) instead of using the saved invoice totals/charges, so the printed Grand Total and Amount in Words can differ from `TransBook.netAmount`.

---

## 1. Place of Supply (POS), Supply Type, Bill-to / Ship-to & Export / SEZ (`VERIFIED`)

### 1.1 How POS & Supply Type Are Computed Across Layers
| Layer / File | Function / Logic | Exact Behavior | Active Status |
|---|---|---|---|
| `src/renderer/src/services/gstTaxEngine.js:17-26` | `GstTaxEngine.determineSupplyType(supplierStateCode, recipientStateCode)` | Pads both to 2 chars (`padStart(2, '0')`); `isInterState = Boolean(sCode && rCode && sCode !== rCode)`. | Called **only** in `TaxInvoiceModal.jsx:17`, `ewayBillUtils.js:12`, `EwayBillGenerateModal.jsx:16`. Never called in entry forms or backend. |
| `src/renderer/src/services/gstTaxEngine.js:32-72` | `GstTaxEngine.determinePlaceOfSupply(...)` | 1) If `isExportOrSez` or `supplyCategory` in `['EXPWP','EXPWOP','SEZWP','SEZWOP']` -> `posStateCode: '96'`, `isInterState: true`, `supplyType: 'INTER'`.<br>2) Else `derivedPos = shipToStateCode \|\| billToStateCode \|\| sCode`.<br>3) If `manualPosStateCode` -> overrides `derivedPos` and flags `overridden: mCode !== derivedPos`. | **Dead in app** — called only in `scripts/test-gst-rules.mjs:53-68`. |
| `SalesMasterAdd.jsx:785-796, 1284-1286` | `gstSplitDisplay` & customer select | Selecting customer sets `stateCode` from `o.state`; user can pick from `STATE_OPTIONS` (`01`–`38` only). Compares `currentCompany?.stateCode?.split('-')[0]` vs `stateCode?.split('-')[0]`. | UI label preview only (`CGST & SGST` vs `IGST`); split is not saved to DB. |
| `SalesReturnAdd.jsx:570-583, 823-825, 892-902` | `gstSplitDisplay` & `returnLedgerId` effect | Same company vs `stateCode` prefix check; auto-sets `returnLedgerId` to string literal `'LOCAL_SALES_RETURN'` / `'INTERSTATE_SALES_RETURN'`. | Preview + broken string `drLedgerId`. |
| `PurchaseMasterAdd.jsx:864-874, 2155-2165` | `gstSplit` & OCR auto-fill | Same company vs `stateCode` check for preview; OCR bill import inspects `igstAmount > 0` only to match purchase ledger names by regex `/igst\|inter\s*state\|oms/i`. | UI preview only. |
| `PurchaseReturnAdd.jsx:871-881` | `gstSplit` | Same company vs `stateCode` check. | UI preview only. |
| `ExpenseMasterAdd.jsx` & `expense.controller.js` | N/A | **None.** No `stateCode`, POS, or intra/inter split anywhere in Expenses. | Not implemented. |
| `TaxInvoiceModal.jsx:15-17, 199-201` | Print POS | `fromStateCode = company?.stateCode \|\| '24'`; `toStateCode = party.state \|\| st.stateCode \|\| fromStateCode`; calls `determineSupplyType`. | **Bug:** Party ledger `state` overrides saved `st.stateCode`; ignores `shipToStateCode` and export `'96'`. Fails if `party.state` is a name string (`'Gujarat'`) rather than `'24'`. |
| `ewayBillUtils.js:10-12` & `EwayBillGenerateModal.jsx:14-16` | E-Way Bill POS | `fromStateCode = parseInt(company?.stateCode) \|\| 24`; `toStateCode = parseInt(party.state \|\| st.stateCode \|\| company?.stateCode) \|\| fromStateCode`. | Same precedence bug (`party.state` before `st.stateCode`); `parseInt('Gujarat')` evaluates `NaN -> falls back`; ignores `shipToStateCode` and `'96'`. |

### 1.2 Bill-to / Ship-to Multi-Address Support
- **Schema:** `LedgerAddress` (`prisma/schema.prisma:586-604`) models `addressType` (`BILL_TO` / `SHIP_TO` / `BOTH`), `stateCode`, `isDefault`; `SalesTransaction` (`L400-404`) adds `shipToAddressId`, `shipToStateCode`, `posOverride`, `posOverrideReason`.
- **Database (`audit_ro`):** `ledger_addresses` has **0 rows**.
- **Backend / UI:** `sales.controller.js:1250-1254, 1324-1328` persists those columns on `createSale` (and crashes on `updateSale`). `purchase.controller.js`, `ledger.controller.js`, and **all** React UI screens have **0 references** to `LedgerAddress` or `shipTo*`.

### 1.3 Export / SEZ / Supply Category Handling
- **Engine (`gstTaxEngine.js:79-98`):** `deriveSupplyCategory` handles `'EXPWP'`, `'EXPWOP'`, `'SEZWP'`, `'SEZWOP'`, `'DE'`, `'B2B'` (15-char GSTIN), `'B2CL'` (inter-state & `> b2clInvoiceLimit` `100000`, `VERIFY-WITH-CA`), else `'B2CS'`. **Never called in app.**
- **Sales API (`sales.controller.js:1243-1249, 1317-1323`):** Persists `supplyCategory`, `exportType`, `lutNo`, `lutDate`, `shippingBillNo`, `shippingBillDate`, `portCode`, **defaulting `supplyCategory = 'B2B'` even when the buyer has no GSTIN or is Cash/B2C/B2CL**.
- **Purchase API (`purchase.controller.js`):** Ignores `PurchaseTransaction` fields `billOfEntryNo`, `billOfEntryDate`, `portCode` (`prisma/schema.prisma:368-370`).
- **UI:** `CompanyMasterAdd.jsx:528-530` excludes `SEZ_Unit` (only offers `Regular`, `Composition`, `Unregistered`). `SalesMasterAdd.jsx` never renders `supplyCategory`, `exportType`, LUT, Shipping Bill, or Port Code inputs, and all 4 item forms omit `'96'` (Foreign Country) and `'97'` (Other Territory) from `STATE_OPTIONS`.

---

## 2. Tax Rate Sources, Effective-Dated History, HSN & Inclusive Pricing (`VERIFIED`)

### 2.1 Rate Sources & GST 2.0 Effective Date (`2025-09-22`, `VERIFY-WITH-CA`)
1. **RulePack (`resources/rulepacks/rulepack-2026.12.json:4, 17-21`) + `src/shared/gstRules.js:77-91` + `/api/rulepack/current` (`rulepack.routes.js:7-28`):** Defines `gst20EffectiveDate: "2025-09-22"`, `taxSlabs.current: [0, 0.25, 3, 5, 18, 40]`, `legacyPre20250922: [0, 0.25, 3, 5, 12, 18, 28]`, and `compositionRates: [0, 1, 5, 6]`. **Neither the frontend nor any billing controller ever queries `/api/rulepack/current`, `getApplicableSlabs(docDate)`, or `isLegacyRate(rate)`.**
2. **Effective-Dated `ItemTaxRate` & `Item.needsRateReview` (`prisma/schema.prisma:127, 607-624`):** `0` rows in `audit_ro` and **`0` references anywhere in `src/`**. Historical backdated invoices receive today's `Item.gst` instead of effective-dated rates.
3. **ItemGroup -> Item Copying (`ItemsMaster.jsx:321-328, 483-488`):** Copying HSN & GST from `ItemGroup` happens in React state only; `item.controller.js` defaults `gst` to `'18.00'` (`L296, 385, 611`) without backend inheritance.
4. **Item -> Transaction Copying & Slab Drift Bug:**
   - Forms copy `item.gst || '0'` on item select (`SalesMasterAdd.jsx:724`, `SalesReturnAdd.jsx:695`, `PurchaseMasterAdd.jsx:735`, `PurchaseReturnAdd.jsx:736`).
   - Empty rows default `tax` to `'0'`, whereas `GstTaxEngine` (`L108, 187, 349`) and `ExpenseMasterAdd.jsx:57` default to `18`.
   - `SalesMasterAdd.jsx:19`, `PurchaseMasterAdd.jsx:21`, `ExpenseMasterAdd.jsx:5`, `ExpenseMasterUpdate.jsx:5` `<select>` options only contain `[0, 5, 12, 18, 28]`, so items saved in Item Master at `40%`, `3%`, or `0.25%` have no matching `<option>` in Sales/Purchase entry.

### 2.2 HSN Validation & Persistence
- `item.controller.js:147-162` (`assertValidHsnOrNull`): enforces `4, 6, or 8` digits on `createItem` (`L283`) and `bulkImportItems` (`L608`), **but `updateItem` (`L384`) skips it** (`hsn: hsn || null`). `itemGroup.controller.js` has no backend HSN validation.
- `SalesMasterAdd.jsx:976-990` & `SalesReturnAdd.jsx:980-994` do **not** pass `itemHsn` in payload -> `sales.controller.js:1341` persists `null` (`TaxInvoiceModal.jsx:36` renders `'—'`, `aggregateHsn:344` & `ewayBillUtils.js:20` fall back to `'8443'`).
- `PurchaseMasterAdd.jsx:75-80, 876, 1030`: copies `item.hsn` (`L733`) and passes `itemHsn`, while `validateHsn` (`L75-80`) is dead code (`hsnError = ''`).
- `PurchaseReturnAdd.jsx:73-78, 883-885, 1043, 1055`: validates a single **header-level** `hsnCode` (`4/6/8` digits) and stamps that single header HSN onto every `TransItem.itemHsn`.
- `documentAuditor.service.js`: `validateHsnSac` (`L112-121`) allows `2, 4, 6, 8` digits whereas `extractGstInvoiceFromOcrPages` (`L1829, 1862`) allows only `4, 6, 8`.
- **AATO HSN Rule (`rulepack-2026.12.json:42-45`, `VERIFY-WITH-CA`):** 4 digits <= ₹5 Cr, 6 digits > ₹5 Cr is **never enforced** on companies or sales.

### 2.3 Tax-Inclusive Pricing (`Item.salesInc`, `Item.purchInc`)
- Saved cleanly in Item Master (`ItemsMasterAdd.jsx:258-288`, `ItemsMasterUpdate.jsx:218-248`, `item.controller.js:299-300, 388-389`).
- **COMPLETELY IGNORED in all billing and calculation paths.** `SalesMasterAdd.jsx`, `SalesReturnAdd.jsx`, `PurchaseMasterAdd.jsx`, `PurchaseReturnAdd.jsx`, and `GstTaxEngine.calculateLineTax` never inspect `salesInc`/`purchInc` or reverse-extract `rate / (1 + taxRate / 100)`, causing **double taxation** on any inclusive-priced item.

---

## 3. Discounts, Charges, TCS, Cess, Supply Natures & Composition / Unregistered (`VERIFIED`)

| Feature | Schema / RulePack | `GstTaxEngine` (`gstTaxEngine.js`) | Transaction UIs (`*Add.jsx`) | Backend Controllers | Print / EWB (`TaxInvoiceModal`, `ewayBillUtils`) |
|---|---|---|---|---|---|
| **Line Discount (`itemDiscountPct`, `itemDiscountAmt`)** | `TransItem` (`L441-442`) | `calculateLineTax` (`L121-123`) supports `%` or ₹; **`aggregateHsn` (`L348`) reads `itemDiscount`/`discount` only — ignores `itemDiscountPct` & `itemDiscountAmt`!** | None in any form. | `sales.controller.js:1347-1348` stores (`0` default); `purchase.controller.js` ignores. | `TaxInvoiceModal` summary vs HSN table will disagree if DB rows contain discounts. |
| **Invoice / Post-Supply Discount (Sec 15, `VERIFY-WITH-CA`)** | `creditNoteReasons` has `"Post-Supply Discount"` (`rulepack:55`) | Not supported. | None. | None. | None. |
| **Freight & Other Charges** | `SalesTransaction` (`L406-407`), `PurchaseTransaction` (`L371-372`) | Added post-tax (`subTotal = totalTaxable + totalTax + freight + other + tcs`, `L216`) — **no GST on freight/charges**. | None. | `sales.controller.js` persists on create, crashes on update; `purchase.controller.js` ignores. | `TaxInvoiceModal.jsx:30` & `ewayBillUtils.js:14` omit them (treated as `0`). |
| **TCS (`tcsAmount`)** | `SalesTransaction.tcsAmount` (`L408`) | Added post-tax (`L216`). | None. | `sales.controller.js` persists on create, crashes on update. | `TaxInvoiceModal.jsx:30` & `ewayBillUtils.js:14` omit `tcsAmount`. |
| **Cess (`cessRate`, `cessAmt`)** | `Item.cessRate` (`L122`), `TransItem.cessRate`/`cessAmt` (`L443-444`), `ItemTaxRate` (`L612-613`) | `calculateLineTax` (`L142`) computes ad-valorem cess; **`aggregateHsn` (`L345-351`) omits `cessRate`!** | None in Item Master or any form. | `sales.controller.js:1349-1350` defaults `0`; `purchase` & `item` ignore. | `TaxInvoiceModal` omits Cess column; `ewayBillUtils.js:27-28, 83-84` hardcodes `0`. |
| **Exempt / Nil / Non-GST (`supplyNature`)** | `Item.isExempt/isNilRated/isNonGst` (`L123-125`), `TransItem.supplyNature` (`L445`) | `calculateLineTax` (`L116-118`) zeroes tax/cess; **`aggregateHsn` (`L345-351`) forgets `supplyNature`!** | None in Item Master or any form. | `sales.controller.js:1351` defaults `'TAXABLE'`; `purchase` & `item` ignore. | `aggregateHsn` can show tax on `EXEMPT`/`NIL`/`NON_GST` items if `itemTaxrate > 0`. |
| **Composition** | `rulepack:7-8, 20` | No special branch. | `SalesMasterAdd` & `SalesReturnAdd` hide tax cols & zero tax; **`PurchaseMasterAdd.jsx:1033` still submits `r.tax`**; `PurchaseReturnAdd` & `ExpenseMasterAdd` ignore `regType`. | No backend guard forcing `0` tax. | `TaxInvoiceModal.jsx:19-28, 47-55` prints `BILL OF SUPPLY`, **but `L158` still says `"GST Registered Supplier"` (`UNVERIFIED` line 158 — check exact print header in `TaxInvoiceModal.jsx:158`) and `L290` uses `summary.amountInWords` before `isNoTax` strip**. Also does not emit Bill of Supply for exempt supplies by Regular taxpayers. |
| **Unregistered** | `rulepack:15` | No special branch. | `ItemsMasterAdd:236-242` hides HSN/GST; `Sales*` zero tax; `PurchaseMasterAdd`/`Return`/`Expense` still allow/submit tax. | No backend guard. | `TaxInvoiceModal.jsx:20-28`: prints `INVOICE` (`Commercial Bill`). |

---

## 4. RCM, ITC, Credit/Debit Notes, E-Invoice/IRN, E-Way Bill & Returns (`VERIFIED`)

1. **RCM (`isRcm`):** Present on `SalesTransaction` (`L402`) and `PurchaseTransaction` (`L367`), stored only in `sales.controller.js` (`createSale`; crashes in `updateSale`). Zero UI toggles, ignored by `purchase.controller.js`, `GstTaxEngine`, `TaxInvoiceModal`, `ewayBillUtils`, and `analytics.controller.js` (no RCM liability or Sec 9(3)/9(4) self-invoice logic).
2. **ITC Eligibility & Rule 88A / Rule 37 (`VERIFY-WITH-CA`):**
   - `TransItem.itcEligibility` (`'ELIGIBLE'`) and `TransItem.inputType` (`'INPUTS'`) have `0` usages in `src/`.
   - `GstTaxEngine.calculateItcSetOff` (`gstTaxEngine.js:251-331`) implements Sec 49 / Rule 88A utilization order, but is **dead code** (tests only).
   - `analytics.controller.js:171-188` sums all Purchase minus PurchaseReturn `itemTaxAmt` blindly (ignoring blocked credits Sec 17(5), Expense GST, Composition/Unregistered suppliers, RCM), and flags Rule 37 at `ageDays >= 150 && !isCash` without checking `PaymentAllocation` or actual payment status!
3. **Credit / Debit Notes (Sec 34, `VERIFY-WITH-CA`):**
   - `SalesReturnAdd.jsx` creates `transType = 'SalesReturn'` (`refTransId` set) **without** sending `docSubType: 'CREDIT_NOTE'` or `creditNoteReason` (defaults to `'TAX_INVOICE'` in `sales.controller.js:1242`).
   - `PurchaseReturnAdd.jsx` creates `transType = 'PurchaseReturn'` (buyer's return, **no `refTransId`**, `docSubType` stays `'PURCHASE'`); **supplier-side Sec 34 Debit Note (taxable value/tax upward revision) does not exist**. No Sec 34 `Nov 30` time-bar or original-invoice date validation exists.
4. **E-Invoice / IRN:** Schema columns (`irn`, `ackNo`, `ackDate`, `signedQrCode`, `irnStatus`), `PortalJob`, `CompanyGstin.aatoSlab`, and `checkEInvoice30DayGuard` (`src/shared/gstRules.js:96-125`) exist, with **`0` runtime usages in UI or API**.
5. **E-Way Bill (Rule 138, `VERIFY-WITH-CA`):**
   - Outward NIC JSON `1.0.0821` export (`ewayBillUtils.js:3-124`, `EwayBillGenerateModal.jsx`, `EwayBillPreviewModal.jsx`) runs `checkEwayBillEligibility` (`gstRules.js:130-170`, blocking `> 180` days doc age and checking thresholds + Road Part B details).
   - **Gaps:** Does not save EWB number/date/validity back to `SalesTransaction`; no `PortalJob`/NIC integration; ignores Bill-to/Ship-to (`transactionType: 1`), `cess`, `freight`, `otherCharges`, `tcsAmount`; prefers `party.state` over `st.stateCode`; injects dangerous dummy fallbacks (`'24AAPFU0939F1ZV'`, `8443`, `'Surat'`, `395001`, `395002`, `'15/10/2026'`).
6. **GSTR-1 / 1A / 2B / 3B / 9 / `FilingPeriodLock`:** Zero return generators, zero IMS workflows, zero GSTN JSON exports; `FilingPeriodLock` has `0` rows in `audit_ro` and `0` references in `src/`.

---

## 5. Complete Inventory of Hardcoded GST Values, Rates, Thresholds & Lists (`VERIFIED` + `VERIFY-WITH-CA`)

| Category | Hardcoded Values | Locations (`file:line`) | Issue / Drift |
|---|---|---|---|
| **GST Slabs (Current)** | `[0, 0.25, 3, 5, 18, 40]` (`VERIFY-WITH-CA`) | `rulepack-2026.12.json:18`; `SalesReturnAdd.jsx:21`; `PurchaseReturnAdd.jsx:20`; `StockPdfUploadModal.jsx:14`; `ItemsMasterAdd.jsx:214-219`; `ItemsMasterUpdate.jsx:168-173`; `ItemsGroupMasterAdd.jsx:602-607`; `ItemsGroupMasterUpdate.jsx:621-626` | Duplicated inline across 7 JSX files instead of dynamic RulePack config. |
| **GST Slabs (Legacy)** | `[0, 5, 12, 18, 28]` (`rulepack` also has `[0, 0.25, 3, 5, 12, 18, 28]`) | `rulepack-2026.12.json:19`; `SalesMasterAdd.jsx:19`; `PurchaseMasterAdd.jsx:21`; `ExpenseMasterAdd.jsx:5`; `ExpenseMasterUpdate.jsx:5`; `ItemsGroupMaster.jsx:1215`; `documentAuditor.service.js:1663, 2051` | Active Sales/Purchase/Expense forms & OCR `snapToGstSlab` exclude `0.25`, `3`, `40` and still allow `12`, `28` post-22 Sep 2025. |
| **Composition Rates** | `[0, 1, 5, 6]` (`VERIFY-WITH-CA`) | `rulepack-2026.12.json:20`; `ItemsMasterAdd.jsx:228-231`; `ItemsMasterUpdate.jsx:188-191` | Hardcoded in UI. |
| **Default GST Rate** | `'18.00'` / `18` | `prisma/schema.prisma:83,112`; `schema-bootstrap.sql:59,78`; `item.controller.js:296,385,552,564,575,611`; `itemGroup.controller.js:338,350,388,400`; `stock.controller.js:113`; `ItemsMaster.jsx:125`; `ItemsGroupMaster.jsx:1276`; `gstTaxEngine.js:108,187,349`; `ExpenseMasterAdd.jsx:57`; `ExpenseMasterUpdate.jsx:132,145`; `PurchaseBillScanModal.jsx:418` | Conflicts with `'0'` default on empty rows in Sales/Purchase/Return forms. |
| **GST 2.0 Effective Date** | `'2025-09-22'` (`VERIFY-WITH-CA`) | `rulepack-2026.12.json:4`; `src/shared/gstRules.js:78` | Unused in live billing. |
| **B2CL Limit** | `100000` (₹1,00,000) (`VERIFY-WITH-CA`) | `rulepack-2026.12.json:23`; `gstTaxEngine.js:93` | Unused (`sales.controller.js` defaults `'B2B'`). |
| **E-Invoice & AATO Rules** | `50000000` (5 Cr), `100000000` (10 Cr), `30` days, warn `20`, `24h` cancel, `45000000` advisor warn, HSN `4/6` digits (`VERIFY-WITH-CA`) | `rulepack-2026.12.json:24-28,42-45`; `src/shared/gstRules.js:105-106`; `analytics.controller.js:298` (`45000000`) | `45000000` hardcoded outside RulePack; 30-day check unused in app. |
| **E-Way Bill Limits** | Central `50000`, `180`d max doc age, `360`d max ext, State intra `{"07":100000,"24":50000,"27":100000,"29":50000,"33":100000}`, JSON `'1.0.0821'`, `max="4000"` km (`VERIFY-WITH-CA`) | `rulepack-2026.12.json:29-38`; `src/shared/gstRules.js:138`; `ewayBillUtils.js:98`; `EwayBillGenerateModal.jsx:153,213` | Only 5 states configured in intra-state threshold map (missing other state-specific rules). |
| **Due Dates & Rule 37** | `rule37PaymentDays: 180`, `returnTimeBarYears: 3`, `imsGstr2bCutOffDay: 14`, due dates `{11,13,14,14,20,25,18}`, analytics `ageDays >= 150` (`VERIFY-WITH-CA`) | `rulepack-2026.12.json:39-41,61-69`; `analytics.controller.js:177,246,256,282,307` | Analytics hardcodes `150` days and `40%` receivable ratio independently of RulePack. |
| **Rule 46 DocNo Length** | `16` chars (`VERIFY-WITH-CA`) | `sales.controller.js:1265-1267` | Enforced on `createSale` only; missing on `updateSale` & allowed-charset regex (`[A-Za-z0-9/-]`). |
| **Danger Fallbacks** | `'24AAPFU0939F1ZV'`, `'8443'`/`8443`, `'24'`/`24`, `'Gujarat'`, `'Surat'`, `395001`/`395002`, `'15/10/2026'`, `'50'` | `gstRules.js:50`; `ewayBillUtils.js:20,48,56,61,66-67,75`; `gstTaxEngine.js:344`; `TaxInvoiceModal.jsx:15,173,200`; `EwayBillGenerateModal.jsx:14,22` | Prints / exports dummy statutory GSTIN/HSN/pincode if company or item fields are missing! |
| **HSN Digits** | `4,6,8` vs `2,4,6,8` (`VERIFY-WITH-CA`) | `item.controller.js:155`; `PurchaseMasterAdd.jsx:79`; `PurchaseReturnAdd.jsx:77`; `ItemsGroupMasterAdd.jsx:367`; `documentAuditor.service.js:117` vs `1829,1862` | Inconsistent 2-digit SAC handling and bypassed on `updateItem`. |
| **State Lists (7 copies!)** | 40 codes (`VALID_STATE_CODES`), 38 (`INDIAN_STATES`), 36 (`STATE_OPTIONS` / `STATE_CODE_NAMES`) (`VERIFY-WITH-CA`) | `gstRules.js:4-9`; `CompanyMasterAdd.jsx:5-44`; `LedgersMaster.jsx:23-61`; `SalesMasterAdd.jsx:22-59`; `SalesReturnAdd.jsx:30-67`; `PurchaseMasterAdd.jsx:24-61`; `PurchaseReturnAdd.jsx:23-60`; `documentAuditor.service.js:1297-1308` | Codes `96`, `97`, `99`, `25`, `28` diverge across copies. |
| **OCR Paise Tolerances** | Line `±50`p, Header/Grand `±100`p, Scan `> ₹2` | `documentAuditor.service.js:151,164,182,1903` | Hardcoded audit tolerances (`BigInt` paise in validator vs `float` elsewhere). |

---

## 6. Complete UI vs Engine vs Print vs Backend Duplication Map (`VERIFIED`)

| Calculation / Validation | Transaction UIs (`*Add.jsx`) | `GstTaxEngine` (`gstTaxEngine.js`) | Print & E-Way (`TaxInvoiceModal`, `ewayBillUtils`) | Backend Controllers & Services |
|---|---|---|---|---|
| **Line Base & Taxable** | Inline `q * rt` float, unrounded per line, no discount: `SalesMasterAdd:640,673`, `SalesReturnAdd:319,622`, `PurchaseMasterAdd:676,697`, `PurchaseReturnAdd:681,699`, `ExpenseMasterAdd:133-134` | `calculateLineTax` (`L120-123`): `disc = round(gross * dPct/100)` or `discountAmt`; `taxable = round(gross - disc)` | Calls `GstTaxEngine.calculateInvoiceSummary` | `sales`/`purchase.controller`: **0 calculation** (trusts client); `expense.controller:161,224`: recomputes unrounded `(baseAmt*gst)/100` while saving client `netAmount`!; `documentAuditor.service:126-192`: `BigInt` paise math + float `.toFixed(2)` (`L1833-1834`) |
| **Line & Invoice Tax** | `taxAmt = base * (tx/100)`, displays row `.toFixed(2)`, **but `totals.tax` sums unrounded `taxAmt`** | Rounds `cgst`, `sgst`, `igst`, `cess` per line (`Math.round((num + Number.EPSILON)*100)/100`, `L384`), sums rounded line taxes, rounds again (`L193-210`) | Calls `GstTaxEngine` -> **differs from saved `TransBook.netAmount`!** | `sales`/`purchase.controller`: stores client values verbatim; `analytics.controller:133`: `qty*rate - itemDiscountAmt` (ignores `itemDiscountPct`!) |
| **CGST / SGST vs IGST** | Inline `totals.tax / 2` for UI preview label only | Splits `tRate / 2`, rounds CGST & SGST separately (can diverge by ₹0.01 from `igstAmount` on odd paise) | Calls `GstTaxEngine` with `party.state \|\| st.stateCode` | **Not stored in DB** (`TransItem` only has `itemTaxrate` and `itemTaxAmt`) |
| **Round-Off & Net** | `dec = raw - Math.floor(raw); dec >= 0.5 ? 1-dec : -dec` (asymmetrical on negatives; `Expense` has none) | `Math.round(subTotal)`, `roundOff = round(netAmount - subTotal)` | `TaxInvoiceModal:30`: `autoRoundOff: true` (overrides saved manual round-off); `ewayBillUtils:14`: `false` | Stores client `roundOff` & `netAmount` unvalidated |
| **HSN Summary** | None | `aggregateHsn` (`L340-376`): re-runs `calculateLineTax` **dropping discounts, cess & `supplyNature`** | `TaxInvoiceModal:31` calls `aggregateHsn` | None |
| **Amount in Words** | None | `numberToWordsIndian` (`L403-458`) | `TaxInvoiceModal:290` ignores `isNoTax` on words | None |
| **GSTIN Checksum** | `CompanyMasterAdd:246`, `LedgersMaster`, `QuickPartyDrawer:97` call `validateGstinOffline`; `CompanyMasterUpdate:97` uses regex only | N/A | N/A | `documentAuditor.service:228,1365,1679,2065` validates; `company`/`ledger.controller` do **not** validate GSTIN |

---

## 7. Coverage Statement & Files NOT Read Directly

- **Inspected via subagent & verified via direct spot-reads in this session:** `src/shared/gstRules.js` (full), `resources/rulepacks/rulepack-2026.12.json` (full), `src/renderer/src/services/gstTaxEngine.js` (full), `src/renderer/src/utils/ewayBillUtils.js` (L1–100), `src/renderer/src/components/common/TaxInvoiceModal.jsx` (L1–65), `src/main/api/controllers/sales.controller.js` (L1390–1480), `src/renderer/src/pages/transactions/SalesMasterAdd.jsx` (L955–995), `src/renderer/src/pages/transactions/SalesReturnAdd.jsx` (L20–45), `src/main/api/services/documentAuditor.service.js` (L120–200). Other lines/files cited above come from Stage 2 Researcher (`2cf0f3db...`) read outputs during this audit.
- **Files NOT Opened Line-by-Line in GST Trace (covered only by repo-wide searches):** `src/renderer/src/pages/companies/CompanyMaster{,View,Delete}.jsx`; `src/renderer/src/pages/ledgers/Ledgers{GroupMaster*,MasterUpdate,MasterView,MasterDelete}.jsx`; `src/renderer/src/pages/items/UnitMaster.jsx`; `src/renderer/src/pages/transactions/{Payment*,Receipt*,*View,*Delete}.jsx`; `src/main/api/controllers/{auth,company,ledger,ledgerGroup,itemGroup,unit,payment,receipt,stock,settings}.controller.js`; `src/main/api/routes/{auth,company,ledger,ledgerGroup,item,itemGroup,unit,purchase,sales,expense,payment,receipt,stock,settings}.routes.js`; `src/main/api/middleware/*`; `prisma/migrations/*`.

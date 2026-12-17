# Empty Golden Dataset Case Template (No Expected Values Pre-Filled)

> **Purpose:** Structural field checklist aligned with `Part D` (`00-setup`, `01-transactions`, `02-expected-vouchers`, `03-expected-reports`) and `docs/DECISIONS.md` (`Groups 1–11`).  
> **Strict Rule (`Stage 3A Condition 3`):** This file contains **zero expected numbers or suggested answers**. Author the authoritative expected values independently into `/tests/golden/` and apply OS read-only lock before sending `GOLDEN-READY`. Mark post-`1 Nov 2026` `s.15(3)(b)` / `s.34` cases as `PENDING` until amended wording is supplied.

---

## File 1: `00-setup` (Company, GSTIN, FY, RulePack Assumptions, Ledgers, Parties, Items)

```json
{
  "company": {
    "name": "",
    "entityType": "",
    "stateCode": "",
    "gstin": "",
    "costingMethod": "",
    "allowNegativeStock": null,
    "autoRoundOffSales": null,
    "purchaseTaxVarianceTolerance": ""
  },
  "financialYear": {
    "code": "",
    "startDate": "YYYY-MM-DD",
    "endDate": "YYYY-MM-DD"
  },
  "rulePackAssumptions": {
    "decisionsDate": "2026-12-17",
    "effectiveRuleDatesUsed": [],
    "openPendingFlags": []
  },
  "openingLedgers": [
    {
      "systemKeyOrCode": "",
      "name": "",
      "group": "",
      "statutoryHead": "",
      "openingBalance": "",
      "balType": "Dr | Cr"
    }
  ],
  "parties": [
    {
      "code": "",
      "name": "",
      "ledgerGroup": "Sundry Debtors | Sundry Creditors",
      "stateCode": "",
      "regType": "Regular | Composition | Unregistered | SEZ_Unit",
      "gstin": "",
      "pan": "",
      "msmeType": "",
      "udyamRegNo": "",
      "msmeValidFrom": "YYYY-MM-DD",
      "msmeAgreementDays": null,
      "openingBalance": "",
      "openingBalType": "Dr | Cr",
      "openInvoices": []
    }
  ],
  "items": [
    {
      "code": "",
      "name": "",
      "variantCode": "",
      "hsn": "",
      "uom": "",
      "taxHistory": [
        {
          "gstRate": "",
          "cessRate": "",
          "cessNonAdvol": "",
          "effectiveFrom": "YYYY-MM-DD",
          "effectiveTo": ""
        }
      ],
      "salesPrice": "",
      "salesInc": null,
      "purchasePrice": "",
      "purchInc": null,
      "openingQty": "",
      "openingValue": "",
      "openingEligibleItc": ""
    }
  ]
}
```

---

## File 2: `01-transactions` (Per-Case Inputs)

| Field | Purpose | Notes |
|---|---|---|
| `testId` | Unique case ID (e.g. `G-001`) | Map cleanly to category |
| `status` | `ACTIVE` / `PENDING` | Use `PENDING` for post-`1 Nov 2026` s.15(3)(b)/s.34 cases |
| `action` | `POST` / `DRAFT` / `CANCEL` / `LOCK_PERIOD` / `RECONCILE_BRS` / `STOCK_ADJUST` / `IMPORT_2B` / `MIGRATE` | State transition / operation under test |
| `voucherDate` | `YYYY-MM-DD` (IST) | Accounting / posting date |
| `supplierDocDate` | `YYYY-MM-DD` (optional) | Separate vendor invoice date (`11E`) |
| `voucherType` | `Sales` / `Purchase` / `SalesReturn_CN` / `Sales_DN` / `PurchaseReturn` / `Supplier_DN` / `Financial_CN` / `Payment` / `Receipt` / `Journal` / `Contra` / `Expense` / `StockAdjustment` | Unified voucher type |
| `docNo` / `seriesPrefix` | String (`<= 16` chars for GST) | Or expected auto-sequence test |
| `partyCode` / `billToStateCode` / `shipToStateCode` / `posOverride` | Place of supply & address inputs | Leave blank if Cash counter sale without GSTIN |
| `supplyCategory` | `B2B` / `B2CL` / `B2CS` / `EXPWP` / `EXPWOP` / `SEZWP` / `SEZWOP` / `DE` | Explicit for Export/SEZ/DE |
| `isCash` / `paymentMode` | Cash / Bank / Cheque (+ `chequeDate` for PDC) | Used for `s.269ST` / `s.40A(3)` / `BRS` |
| `isRcm` | Boolean | Reverse charge flag (`2D`) |
| `refTestIdOrDocNo` / `noteReason` | Original voucher link + reason code | Required on linked returns / CN / DN |
| `invoiceDiscount` | `{ type: "PCT | AMT", value: "" }` | Pre-tax invoice discount (`2B`) |
| `additionalCharges` | `{ freight: "", packing: "", other: "", pureAgentReimbursement: "", separateSacHsn: "" }` | Charge apportionment / pure-agent (`2C`) |
| `tdsTcsInput` | `{ tdsSectionKey: "", tcsNatureKey: "", manualTcsAmount: "", tdsDeductedByCustomer: "" }` | Deductor/Deductee/TCS inputs (`7B`) |
| `lines[]` | Array of item/expense lines | See schema below |
| `expectedOutcome` | `SUCCESS` / `REJECT_WITH_ERROR` / `WARN_AND_POST` | Expected API/validation outcome |

### `lines[]` Item/Expense Schema
```json
{
  "lineNo": 1,
  "itemCode": "",
  "variantCode": "",
  "ledgerOverrideKey": "",
  "qty": "",
  "rate": "",
  "priceBasis": "EXCL | INCL",
  "itemDiscountPct": "",
  "itemDiscountAmt": "",
  "supplyNature": "TAXABLE | EXEMPT | NIL | NON_GST",
  "gstRate": "",
  "cessRate": "",
  "itcEligibility": "ELIGIBLE | INELIGIBLE_17_5 | INELIGIBLE_POS | INELIGIBLE_REG_TYPE",
  "useType": "TAXABLE | EXEMPT | COMMON | NON_BUSINESS",
  "inputType": "INPUTS | INPUT_SERVICES | CAPITAL_GOODS",
  "stockAdjReason": "DAMAGE | SHRINKAGE_THEFT | EXPIRY_WRITEOFF | FREE_SAMPLE_GIFT | PHYSICAL_COUNT",
  "gstr2bStatus": "MATCHED | MISSING_IN_2B | SHORT_BY_AMOUNT | HELD | PENDING",
  "paymentDaysElapsed": null
}
```

---

## File 3: `02-expected-vouchers` (Per-Case Expected Ledger, GST, Stock & Error Results)

```json
{
  "testId": "",
  "expectedHttpOrValidationStatus": "",
  "expectedErrorCode": "",
  "expectedWarnings": [],
  "expectedHeader": {
    "taxableTotal": "",
    "cgstTotal": "",
    "sgstTotal": "",
    "igstTotal": "",
    "cessTotal": "",
    "roundOff": "",
    "tcsAmount": "",
    "netAmount": "",
    "tdsDeductedOrReceivable": ""
  },
  "expectedVoucherLines": [
    {
      "ledgerKeyOrName": "",
      "debit": "",
      "credit": "",
      "billRef": ""
    }
  ],
  "expectedStockMovements": [
    {
      "itemCode": "",
      "variantCode": "",
      "qtyDelta": "",
      "valueDelta": "",
      "eligibleItcDelta": "",
      "cogsRecorded": "",
      "closingQtyAfter": "",
      "closingValueAfter": ""
    }
  ],
  "expectedGstReturnImpact": {
    "gstr1Table": "",
    "gstr1Taxable": "",
    "gstr1Tax": "",
    "gstr3bTable": "",
    "gstr3bTaxOrItc": "",
    "claimStatusAfter": ""
  },
  "expectedAuditAndCompliance": {
    "auditAction": "",
    "msmeOverdueDays": null,
    "rule37ReversalProposed": "",
    "rule37InterestProposed": ""
  }
}
```

---

## File 4: `03-expected-reports` (Period / Closing Report Reconciliation Targets)

```json
{
  "asOfDate": "YYYY-MM-DD",
  "periodFrom": "YYYY-MM-DD",
  "periodTo": "YYYY-MM-DD",
  "expectedLedgerClosingBalances": [
    { "ledgerKeyOrName": "", "closingBalance": "", "balType": "Dr | Cr" }
  ],
  "expectedTrialBalance": {
    "totalDebit": "",
    "totalCredit": "",
    "difference": ""
  },
  "expectedProfitAndLoss": {
    "openingStock": "",
    "netSales": "",
    "netPurchases": "",
    "closingStock": "",
    "stockAdjustmentSeparateLine": "",
    "grossProfit": "",
    "indirectExpenses": "",
    "indirectIncomes": "",
    "netProfit": ""
  },
  "expectedBalanceSheet": {
    "assetsTotal": "",
    "liabilitiesAndCapitalTotal": "",
    "difference": ""
  },
  "expectedStockSummary": [
    { "itemCode": "", "closingQty": "", "closingValue": "", "isProvisional": null }
  ],
  "expectedBillWiseAgeing": [
    { "partyCode": "", "docNo": "", "outstanding": "", "bucket": "0-30 | 31-60 | 61-90 | 90+" }
  ],
  "expectedGstr1Summary": {
    "b2b": {},
    "b2cl": {},
    "b2cs": {},
    "cdnr": {},
    "cdnur": {},
    "hsn": {},
    "docsIssued": {}
  },
  "expectedGstr3bSummary": {
    "table3_1": {},
    "table4_A_eligibleItc": {},
    "table4_B_reversedItc": {},
    "netCashPayable": {}
  },
  "expectedBankReconciliation": {
    "bankLedgerName": "",
    "bankBookBalance": "",
    "unpresentedCheques": "",
    "unclearedDeposits": "",
    "statementClosingBalance": ""
  },
  "expectedMigrationChecks": {
    "perCompanyVarianceCountAboveThreshold": null,
    "quarantinedRowCount": null
  }
}
```

# DECISIONS.md: Accounting, Tax, Engineering & Architecture Decisions

All accounting policy decisions, GST rules verified with CA (`VERIFY-WITH-CA`), and performance targets are recorded here with date and rationale before Stage 3 / implementation.

## Status
- Initialized in **Stage 0** (2026-12-16).
- **Stage 3A APPROVED (`2026-12-17`) with conditions:** 11 policy groups resolved; remaining `OPEN-OWNER-INPUT` items (including Group 2A paisa inconsistency / flat-₹10 wording, IRP rounding tolerance, and Compensation Cess history) recorded below. Waiting for owner to author and OS-lock `/tests/golden/` and signal **`GOLDEN-READY`** before starting Stage 3.

---

## Resolved Decisions

### Group 1 — Rounding Policy & Money Precision (`2026-12-17` — Approved by Owner / CA)
- **1A — Tax Calculation Level & Authoritative Totals:**
  - **Line-level, per-head rounding:** For every invoice line, compute `CGST = round(taxable × (rate / 2))` and `SGST = round(taxable × (rate / 2))` independently (`CGST` always equals `SGST` when intra-state rates apply) and `IGST = round(taxable × rate)` to 2 dp using `ROUND_HALF_UP`. Invoice tax totals equal the sum of exact line heads.
  - **Sales (strict server authority):** Backend recomputes all line, tax, round-off, and net amounts via the shared calculation module and **rejects mismatches** from client payloads.
  - **Purchases (vendor-authoritative with variance flag):** Vendor-printed tax and total are authoritative and accepted; the shared engine displays the system-computed values and **warns if total tax differs by more than ₹1.00 per invoice (never blocks)**.
- **1B — Scale, Data Types, API Wire Format & Migration:**
  - PostgreSQL column types: **`NUMERIC(14,2)`** for all monetary amounts/totals/taxes/round-off, **`NUMERIC(14,4)`** for quantities and unit rates/prices, and **`NUMERIC(7,4)`** for percentages (GST rates, cess %, discount %).
  - **API boundary:** Monetary and decimal fields are serialized as **decimal strings** in JSON payloads and responses (never JS `number`).
  - **Dependency approved:** `decimal.js` approved as the single precision decimal library shared across backend and frontend calculation modules.
  - **Migration rule:** Migrate existing `Float` and `String?` DB columns to `NUMERIC` with a **per-company before/after verification report** comparing pre- and post-migration balances and totals.
  - **Unit-cost precision** deferred to **Group 3 (Inventory Valuation)**.
- **1C — Arithmetic Method & Invoice Total Round-Off:**
  - **Method:** Symmetric **`ROUND_HALF_UP`** (symmetric for invoices and credit/debit notes).
  - **Invoice Total Round-Off (`Nearest ₹1`):** Enabled by default on Sales/Credit Notes (configurable per company toggle to exact paise `0.00`), symmetric on Credit Notes; Purchase / Purchase Return supports editable vendor round-off to match supplier bills.
- **1D — Round-Off Ledger:**
  - Auto-provision a single **system-protected `Round Off` ledger** per company under **`Indirect Expenses`**, strictly **excluded from GST** (`NON_GST` / non-taxable), receiving debit/credit round-off variance postings so `Total Debit == Total Credit` holds on every voucher.
- **1E — Return-Level Rounding (CGST Act s.170):**
  - Return-level figures in statutory GST returns are rounded to the **nearest rupee under CGST Act s.170**, kept **completely separate from invoice-level rounding** (`Round Off` ledger postings).

### Group 2 — Calculation Order & Post-Supply Discounts (`2026-12-17` — Approved by Owner / CA)
- **2A — Tax-Inclusive Items & Line Discount Rule (`OPTION B`, `2026-12-17` — Approved by Owner / CA; Ready for Golden Dataset):**
  - **Rule (`Option B`):**
    1. `taxable = round(gross / (1 + rate))` (`ROUND_HALF_UP`)
    2. `each head = round(taxable × rate / 2)` (`ROUND_HALF_UP`, per Group 1A so `CGST == SGST` on intra-state and `tax == rate × taxable` on every document)
    3. `Round Off = gross - (taxable + heads)` (posted to `Round Off` ledger per 1D). **Round Off first reconciles taxable + tax to the inclusive gross. If the nearest-₹1 setting is on, it is then applied to the invoice total, and Round Off shows the combined difference.**
    4. Printed / payable invoice total = `gross` (or nearest-₹1 rounded invoice total when enabled), with the `Round Off` line explicitly shown.
  - **Multi-line invoices:** Round per line as in Group 1, and accumulate `Round Off` at invoice level. **Warn if `|Round Off| > ₹1.00`** (same threshold as the Purchase variance warning).
  - **Discounts on inclusive items:**
    - A **flat / percentage discount on an inclusive price** (`counter / retail discount`) comes off the **tax-inclusive price first**, and the net inclusive amount is then split by the **Option B** rule.
    - A **pre-tax trade discount** is a **separate discount type**, entered against taxable value (stored & printed tax-exclusive).
  - **Owner Worked Examples Recorded (`18%`, for independent CA verification into `/tests/golden/`):**
    - `999.00` inclusive -> `taxable 846.61`, `CGST 76.19`, `SGST 76.19`, `Round Off +0.01`, `total 999.00`
    - `100.00` inclusive -> `taxable 84.75`, `CGST 7.63`, `SGST 7.63`, `Round Off -0.01`, `total 100.00`
    - `100.00` inclusive less flat `10.00` (`net 90.00`) -> `taxable 76.27`, `CGST 6.86`, `SGST 6.86`, `Round Off +0.01`, `total 90.00`
    - `118.00` inclusive less `10%` (`net 106.20`) -> mandatory golden case (`2A`)
  - **`OPEN-OWNER-INPUT` retained:** **IRP rounding tolerance** remains **unconfirmed**.
- **2B — Invoice-Level Discount:**
  - Option 1 approved: allocate invoice-level pre-tax discount **pro-rata over all lines (including exempt lines)** using **largest-remainder rounding** before line tax/GST.
  - **Purchases:** Vendor-printed line/invoice figures remain authoritative (subject to Group 1A ₹1.00 tax variance warning).
- **2C — Additional Charges (`Freight`, `Packing`, `Insurance`, `Other Charges`):**
  - Option 1 approved: default GST-taxable, **apportioned pro-rata onto goods lines** into taxable value; also allow an **optional separate SAC line**.
  - **Pure-agent non-GST reimbursements:** Disabled (**off by default**) and show a statutory warning when enabled (`VERIFY-WITH-CA`, CGST Rule 33).
- **2D — Canonical Invoice Calculation Sequence & Special Cases:**
  - Sequence confirmed: Gross -> Less Item Discount -> Less Pro-Rata Invoice Discount -> Plus Pro-Rata Taxable Charges (apportioned into line taxable; optional separate SAC line) -> Line-Level GST Heads & Cess (skipped automatically for Composition / Unregistered suppliers) -> Non-Taxable Pure-Agent Reimbursements (if enabled with warning) -> Manual / Opt-In TCS -> Invoice Round-Off -> Net Invoice Payable.
  - **RCM:** Tax liability under Reverse Charge (`isRcm`) is **excluded from supplier payable** (self-assessed liability & ITC accounted separately).
  - **TDS:** Income-Tax TDS is **not part of invoice total** (deducted/accounted outside invoice total payable).
  - **TCS:** Remains manual / opt-in; TCS calculation base configurable per statutory nature — finalized in **Group 7**.
- **2E — Post-Supply Discounts (`CGST Act s.15(3)(b)`):**
  - Option 1 approved (dual **GST Credit Note** + **Financial / Non-GST Credit Note**).
  - **Effective-dated gate rules in RulePack (`VERIFY-WITH-CA`):** Notification `03/2026-Central Tax` (`26 Oct 2026`) brought sections `153–155` of the Finance Act 2026 into force on **`01-Nov-2026`**. From `01-Nov-2026`, a post-supply discount is excluded from value if the supplier issues a `s.34` Credit Note and the recipient reverses the related ITC; prior agreement and invoice linkage are no longer required by `s.15(3)(b)`, while the `s.34(2)` time limit still applies. Marked **`VERIFY-WITH-CA`** until the owner confirms the official Gazette text; treatment of post-supply discounts on **pre-`1 Nov 2026` supplies** remains an **`OPEN-OWNER-INPUT`** question. All gate conditions must live in the versioned effective-dated RulePack, not hardcoded in transaction code.
  - **Purchase side requirement:** On receipt of a post-supply discount Credit Note affecting GST, the application **must prompt ITC reversal**.

### Group 3 — Inventory Valuation, Negative Stock, Adjustments & Cost Precision (`2026-12-17` — Approved by Owner / CA)
- **3A — Costing Method & Inward Cost Base (`AS-2 / ICDS II`):**
  - Implement a common **costing-method interface** selectable **per company** (locked per company, not per FY; changing method requires a formal accounting-policy change record with reason, effective date, and audit log). **Weighted Average** ships first; **FIFO** sits behind the same interface; **LIFO is unsupported** (`VERIFY-WITH-CA`, AS-2 / ICDS II). Costs carry across Financial Years.
  - **Cost base:** Purchase price net of trade discount + apportioned supplier-billed freight/packing (per Group 2C), **excluding** eligible GST ITC, **including** blocked/ineligible GST tax (`s.17(5)` / Composition / Unregistered). Separately billed third-party transporter freight (landed cost allocation): not in v1, but schema/interface designed to support it cleanly.
- **3B — Value-Driven Costing, Precision & Returns:**
  - **Value-driven movements:** Stock movements store exact `qty` and `value` (`NUMERIC(14,2)`); unit cost (`NUMERIC(14,4)` derived for display/rates) is **never authoritative** on settlement — **final unit takes the exact remaining value** so `Opening + Inward - Outward == Closing` to the exact paisa *(Mandatory golden test: 7 units purchased for `1000.00`, sold singly across 7 issues -> COGS sums to `1000.00`, Closing Value `0.00`)*.
  - Store computed **COGS value** on every outward line.
  - **Sales Return** re-enters inventory at the **original Sale's unit COGS**; **Purchase Return** exits at debit-note value with any residual booked to a purchase variance ledger if the goods were already sold.
- **3C — Accounting Model (`Periodic` + Valuation Snapshot):**
  - **Periodic inventory model** with engine-valued closing stock (`movements` still store values so perpetual inventory can be enabled later behind the same data).
  - Freeze a **valuation snapshot** at every period lock / FY close.
  - **Reconciliation invariants:** Engine closing stock equals sum of movements; Trial Balance reads the **frozen snapshot** once a period/FY is locked.
- **3D — Negative Stock Control & Concurrency:**
  - Enforce **server-side hard block by default** inside `$transaction` using `SELECT ... FOR UPDATE` on item/variant rows locked in **sorted order** to prevent deadlocks.
  - Validate running stock balance **chronologically from the voucher date forward** across all subsequent dates (including when editing or deleting historical purchases/inwards).
  - Admin/authorized permission override allowed only when explicitly permitted, **audit-logged with mandatory reason**.
  - When negative stock is allowed/present: value provisionally at last known cost (falling back to Item Master valuation/purchase rate) and mark the valuation **provisional**. **Block period/FY locking** while any item is negative unless explicitly overridden with an audit-logged reason.
  - **Mandatory concurrency test:** Two parallel sales racing for the last `1` available unit -> **exact one succeeds, one fails cleanly**.
- **3E — Variant Grain & Stock Adjustment Vouchers:**
  - **Grain:** `Item + ItemVariant` (`variantId` when variants are enabled; base item otherwise).
  - Add a **Stock Adjustment Voucher** carrying `qty` and `value` in the stock ledger, with **NO GL posting under the periodic model** (avoids double counting with `Purchase A/c` + `Closing Stock`); surface stock write-offs/adjustments as a **separate explanatory line in Trading Account analysis**.
  - Mandatory reason codes (`damage`, `shrinkage/theft`, `expiry write-off`, `free sample/gift`) feed **ITC reversal triggers under CGST Act s.17(5)(h)** (`VERIFY-WITH-CA`); exact treatment configurable, **finalised in Group 4**.

### Group 4 — ITC, Reversals, GSTR-2B / IMS & Effective-Dated GST 2.0 Rules (`2026-12-17` — Approved by Owner / CA)
- **4A — Purchase / Expense ITC Nature, Classification & `s.17(5)(h)` Stock Reversals:**
  - `itcEligibility` represents **statutory nature fixed at booking** (`ELIGIBLE`, `INELIGIBLE_17_5` with category, `INELIGIBLE_POS`, `INELIGIBLE_REG_TYPE`); **time-bar (`LAPSED`) is a claim status, never an eligibility value**.
  - Capture per-line `useType` (`TAXABLE`, `EXEMPT`, `COMMON`, `NON_BUSINESS`) and source flags (`RCM`, `IMPORT_BOE`, `SEZ`, `ISD`).
  - Ineligible GST capitalises into item cost (per 3A) or posts directly to the expense head (never to Input ITC Asset).
  - **Stock write-off (`s.17(5)(h)` from 3E):** Store **eligible-ITC value** alongside stock value in stock movements (`3B`); write-off (`damage`, `shrinkage/theft`, `expiry write-off`, `free sample/gift`) reverses **ITC actually availed on those units** (proportional + final-unit flush per 3B), **not** current rate × average cost. Post **only the GST portion** (`Dr ITC Reversal Loss head / Cr Input GST`; stock value stays unposted per 3E). User confirmation required; **period lock blocked while reversal prompts are pending**. `GSTR-3B Table 4(B)(1)` mapping stored in rulepack (`VERIFY-WITH-CA`).
- **4B — Rule 37 (180-Day Unpaid Supplier), Rule 37A & Rules 42/43:**
  - **Rule 37:** Clock starts at **invoice date**. Reversal is proportional to unpaid `value + tax`, computed per tax head (`1A`). Warn at `150` days; propose explicit reversal in the GSTR-3B period after day `180`, including `s.50` interest as a proposal (`VERIFY-WITH-CA` on statutory rate & start date). Propose **re-availment** upon subsequent payment (`s.16(4)` time-bar does **not** apply to Rule 37 re-availment). Excludes RCM; Schedule I & `s.15(2)(b)` third-party payments treated as paid. Contra/set-off against receivables counts as payment **only if company setting is enabled (default OFF)**. GSTR-3B table mappings reside in rulepack.
  - **Rule 37A:** Deferred to **v2**, but `claimStatus` model must accommodate it without schema break.
  - **Rules 42/43:** Conditional wizard (Option 1), active **only when a company has both Taxable and Exempt outward supplies**. Period lock **warns** if exempt supplies exist in the period and no Rule 42 calculation/run is recorded.
- **4C — GSTR-2B Reconciliation & IMS Status-Driven Hybrid (`s.16(2)(aa)` / `Rule 36(4)`):**
  - **At Purchase booking:** Tax posts to normal `Input CGST / SGST / IGST / Cess` ledgers, while each line holds `claimStatus` (`PENDING`, `HELD`, `CLAIMABLE`, `CLAIMED`, `REVERSED`, `LAPSED`).
  - **GSTR-3B Table 4(A) & Hard Claim Gate:** Derived strictly from `claimStatus`. Hard gate: claim per head `<= min(books eligible, GSTR-2B figure)`. `PENDING` and `HELD` lines are **never claimable** (`s.16(2)(aa)`, `Rule 36(4)` as substituted w.e.f. `01-Jan-2022`).
  - **Reconciliation invariant:** `Input GST Ledger - Pending/Held - Lapsed = Claimable`, tied to imported Electronic Credit Ledger. Match tolerance is a company setting affecting matching only, **never** the claimed rupee amount.
  - **`LAPSED` (`s.16(4)`):** Proposes an explicit write-off journal for user confirmation.
  - **v1 Scope & RulePack:** `v1` uses manual GSTR-2B / IMS JSON upload (portal/GSP APIs later). Keep `imsMandatory` flag in rulepack tagged **`VERIFY-WITH-CA`**.
- **4D — GST 2.0 Effective-Dated Rates (`ItemTaxRate`, `needsRateReview` & Slab/Cess History):**
  - Resolve tax rate from **`ItemTaxRate` by voucher `transDate`**; RulePack slab list (`0, 0.25, 1.5, 3, 5, 18, 40` post-`22-Sep-2025`, legacy `12/28` pre-`22-Sep-2025`) is a **validity check only** — **never auto-map** `12->5/18` or `28->18/40`. Verify complete slab & cess history including `1.5%` and `40%` against official notifications (`VERIFY-WITH-CA`).
  - **Backfill & Migration:** Backfill `ItemTaxRate` from historical `TransItem.itemTaxrate` values (`source = 'BACKFILLED'`) and list for CA review; **never stamp current `Item.gst` backwards**.
  - **Post-`22-Sep-2025` enforcement:** Hard-block `12%`/`28%` on vouchers dated on/after `22-Sep-2025`; override requires explicit permission + `s.14` reason + audit log. Pre-`22-Sep-2025` voucher dates retain old slabs; Credit/Debit Notes follow original invoice rate/date (`VERIFY-WITH-CA`).
  - Items with `needsRateReview = true` that sit on a currently valid slab require **one-time manager confirmation (recorded)**; **Simple Mode operators see `"ask your manager"` rather than a silent or confusing hard stop**. Replace all hardcoded slab arrays across UI & OCR (`snapToGstSlab`) with RulePack.
  - **Mandatory Golden Tests:** `Rule 37 reversal / s.50 interest / re-availment`, `s.17(5)(h) ITC-per-unit write-off`, `effective rate on 21-Sep-2025 vs 22-Sep-2025`, and `GSTR-2B short by ₹1.00`.

### Group 5 — Simple Mode Default Ledger Mappings & `voucher_lines` Architecture (`2026-12-17` — Approved by Owner / CA)
- **Foundational Architecture Decision — `voucher_lines` Multi-Line Double-Entry Ledger:**
  - **All accounting postings are stored as balanced debit/credit lines in a new `voucher_lines` table, with `TransBook` acting as the voucher header** (`Dr = Cr` enforced in app AND DB). Rationale: compound entries (`Dr Cash + Dr Round Off + Cr Sales + Cr Output CGST + Cr Output SGST`) cannot be expressed with the existing single `(drLedgerId, crLedgerId)` pair on `TransBook`, and Groups 6 onward depend on multi-line postings.
- **5A — System Default Chart of Accounts & `systemKey` Registry:**
  - Option 1 (`per-head consolidated ledgers`) approved, expanded with:
    - **`Opening Stock` / `Closing Stock` / `Stock-in-Hand`** handling required by the periodic valuation model (`3C`);
    - **`TCS Payable`** (to back `SalesTransaction.tcsAmount`), **RCM Input & RCM Output per tax head** (`CGST/SGST/IGST/Cess`), and **`Advance from Customers`** liability for receipts on account;
    - Consolidate GST tax heads (`Output CGST/SGST/IGST/Cess`, `Input CGST/SGST/IGST/Cess`), `Sales`, `Sales Return`, `Purchase`, `Purchase Return`, `Purchase Price Variance`, `Discount Allowed`, `Discount Received`, `ITC Reversal Loss`, `GST Interest Expense`, `Cash-in-Hand`, and `Round Off` (`1D`).
  - Defer **`Electronic Credit / Cash Ledger`** to **v2**.
  - **Identity by fixed `systemKey`** (e.g. `SALES`, `OUTPUT_CGST`, `ROUND_OFF`, `ADVANCE_FROM_CUSTOMERS`), **never by ledger name string matching**.
  - Retiring the duplicate root `"Cash"` group vs `"Cash-in-Hand"` is deferred to **Stage 5 migration planning** for existing companies; do **not** automatically mutate existing companies' group structures.
- **5B — Default Revenue / Purchase Ledger vs Tax Classification:**
  - Option 1 approved (single default `Sales A/c` & `Purchase A/c` for Simple Mode with optional per-item/advanced overrides).
  - **Exempt, Nil-rated, and Export turnover** (for Rule 42, GSTR-1, and GSTR-3B) **must come strictly from line-level `supplyNature` (and header `supplyCategory`), NOT from which revenue ledger was selected**.
- **5C — Walk-In / Counter Cash Sales vs Credit & Part-Paid Sales:**
  - Option 1 approved (`Cash / UPI` paid walk-in sales post directly to `Cash-in-Hand` or mapped `Bank Account`; Credit sales require a real `Sundry Debtor` ledger), with these rules:
    - A buyer with a **GSTIN must be a real party ledger even for a cash sale**.
    - **Part-paid sales:** Posted as a full Credit Sale to the Debtor **plus** a linked Receipt (`PaymentAllocation`), **never** as a split Cash+Debtor posting on the invoice header.
    - Store `B2CL`/`B2CS` place-of-supply data directly on the voucher (`TransBook`/`SalesTransaction`).
    - Cash transaction limits (**`s.269ST`, `s.40A(3)`**) deferred to **Group 7 (`VERIFY-WITH-CA`)**.
- **5D — Mapping Governance & Posting Safeguards:**
  - Admin/CA-only configuration enforced server-side.
  - Mapping changes are **audit-logged with `who`, `when`, `old value`, and `new value`**.
  - Each posted voucher stores its **resolved ledger IDs** cleanly on `voucher_lines`, and edits preserve them unless explicitly changed by an authorized user.
  - Backend posting **refuses with an error** if any required mapping is missing or the mapped ledger belongs to the wrong accounting group nature.

### Group 6 — Entity Type, Schedule III & Companies (Accounts) Rules, 2021 Audit Trail (`2026-12-17` — Approved by Owner / CA)
- **6A — Company Legal Entity Type (`entityType`):**
  - Add mandatory **`entityType`** on `Company` (`PROPRIETORSHIP`, `PARTNERSHIP`, `LLP`, `PRIVATE_LIMITED`, `PUBLIC_LIMITED`, `OPC`, `HUF`, `TRUST_AOP_SOCIETY`).
  - **Immutability:** Editable by Administrator **only while the company has ZERO vouchers**. Once any voucher exists, `entityType` becomes **immutable** (conversion e.g. Proprietorship -> Pvt Ltd is a new legal entity creating a new company with opening balances brought forward via a controlled **"conversion" workflow** designed in **Stage 5**).
  - **Existing companies migration:** Set `entityType = NULL` and **block posting new vouchers** until an Administrator explicitly selects it (never guess a default).
  - `entityType` governs capital/drawings/partners' accounts, Schedule III applicability, audit-trail rules (`6C`), MSME and tax-audit applicability flags.
  - **Client mix:** Recorded as `OPEN-OWNER-INPUT` in [REQUIREMENTS.md](./REQUIREMENTS.md); not assumed.
- **6B — Statutory Group Mapping & Schedule III Financial Statements (`VERIFY-WITH-CA`):**
  - Add `statutoryHead` and `nature` to every `LedgerGroup` (stored as data, not code); allow a **per-ledger Current vs Non-Current override** since group alone cannot determine current classification.
  - **Phase 1 (v1):** Trading + Profit & Loss + Balance Sheet for ALL entity types driven by `statutoryHead` + `nature` + per-ledger classification.
  - **Phase 2:** Vertical **Schedule III (Division I)** format for companies (`PRIVATE_LIMITED`, `PUBLIC_LIMITED`, `OPC`) **only if the owner's client mix requires it** (tracked on Roadmap). Exact Schedule III line-item list marked **`VERIFY-WITH-CA`**.
  - **Explicit Scope Exclusion:** **Schedule III Division II (Ind AS) and Division III are OUT OF SCOPE** (recorded as explicit product limitation).
  - Trade payables/receivables ageing and MSME disclosures use existing `Ledger.msmeType` / `udyamRegNo` fields (`schema.prisma:299-301`).
- **6C — Mandatory Always-On Audit Trail (`Edit Log`) Across All Entity Types:**
  - **Always on & non-disableable:** No setting, flag, or admin override can turn it off. (Applies to non-companies as well, aligned with **CGST Rule 56(15)** edit/delete log requirements for all registered persons — mark `VERIFY-WITH-CA`.)
  - **Atomic persistence:** Every `audit_logs` write executes **inside the same `prisma.$transaction`** as the underlying change; if the audit write fails, the business mutation fails cleanly (never swallow errors).
  - **Tamper-resistant DB protection & soft-delete rule:** Remove `ON DELETE CASCADE` from `audit_logs`; enforce PostgreSQL trigger blocking `UPDATE` and `DELETE`; replace `permanentDelete` with archive/soft-delete once any vouchers exist. Application DB role must **NOT own `audit_logs`** and must hold **`INSERT` and `SELECT` privileges only** (no `ALTER`, `TRIGGER`, or `TRUNCATE`).
  - **Full audit scope:** Log all vouchers (`CREATE` / `MODIFY` / `CANCEL` / `REVERSE` / `DELETE`, including `voucher_lines`) **AND** master/config changes (`Ledger` create/edit/opening bal, `Item` rates, `ItemTaxRate`, rounding policy, default ledger mappings, period lock/unlock, user/permission changes, `entityType`, and company settings).
  - **Log payload & hash chain:** Record `who` (`userId`), `when` (DB server timestamp), `what` (`entityType` + `entityId`), `action`, `oldValues`, and `newValues` (incl. `voucher_lines`). Maintain a **per-company tamper-evident hash chain** designed without global write serialization (document concurrency contention trade-off in **Stage 5**).
  - **DB-level CDC & honest limitation:** Evaluate PostgreSQL trigger-based change capture for direct-DB edits in **Stage 5**. **Documented limitation:** on a desktop PC, a local DB/OS administrator can still alter data or spoof the OS clock; these controls make tampering **detectable**, not mathematically impossible.
  - **Auditor access, backup survival & retention:** Provide a **Read-Only Auditor role** to view/export the log; audit logs must survive backup & restore and be excluded from any purge/reset feature; retain for **at least 8 financial years** for companies (`VERIFY-WITH-CA`), applied uniformly across all entity types unless the owner directs otherwise.

### Group 7 — Extended Statutory Scope: BRS, Income-Tax & GST TDS/TCS, Fixed Assets, MSME & Cash Limits (`2026-12-17` — Approved by Owner / CA)
- **General Architectural Rules for Direct-Tax & Statutory Rules:**
  - **Stable internal keys + effective-dated legal metadata:** Because the **Income-tax Act, 2025** replaces the 1961 Act for tax years from `1 April 2026` with renumbered sections (`VERIFY-WITH-CA`), every rule must use a **stable internal key** (e.g., `TDS_PROF_FEES`, `CASH_PAYMENT_LIMIT`, `CASH_RECEIPT_LIMIT`, `MSME_DISALLOWANCE`) storing old & new section numbers as effective-dated RulePack metadata — never hardcode `"194J"` or `"40A(3)"` in logic.
  - Every threshold, rate, limit, and due date lives in the versioned **RulePack** with effective dates (`VERIFY-WITH-CA` until owner sign-off).
- **7A — Bank Reconciliation (BRS) (`Mode 3`, Two-Step Delivery):**
  - **Step 1 (`v1 core`):** Manual reconciliation — mark cleared items, enter statement closing balance, show BRS bridge.
  - **Step 2 (`v1` if time permits, else `v1.1`):** CSV/Excel statement import with per-bank column-mapping template; auto-match **only suggests** matches for explicit user confirmation (never silent auto-clear).
  - **Persistence & Locking:** Store reconciliation state in a separate **`bank_reconciliation`** table (`voucher_line_id`, `clearanceDate`, `statementRef`, `reconciledBy`, `reconciledAt`) without mutating posted vouchers. Changing/un-clearing a reconciled line is audit-logged (`6C`); editing a reconciled voucher line is blocked until reconciliation is reopened.
  - **Required Vouchers:** Confirm **`Contra` and `Journal` vouchers** (bank charges, interest, cheque bounce) are included in the voucher design (`voucher_lines`).
  - **Post-Dated Cheques (PDC):** Allow cheque date separate from voucher date; exclude PDCs from BRS "unpresented" until the cheque date arrives.
- **7B — Income-Tax TDS / TCS & GST TDS / TCS (`VERIFY-WITH-CA`):**
  - **Deductor Side (Client deducts TDS):** Time of deduction = **earlier of credit to party's account or payment**, so TDS is computed at **Purchase / Expense booking** as well as Advance Payments (`VERIFY-WITH-CA`). Track cumulative threshold **per party, per section, per FY** via an atomic `tds_ledger` table written inside the posting transaction. Base excludes GST when shown separately on invoice (`VERIFY-WITH-CA`). Rate resolution covers section rate, higher rate for missing PAN, and lower/nil certificate with validity dates (`VERIFY-WITH-CA`; RulePack decides non-filer rules). Maintain per-section sub-ledgers under `TDS Payable` (`systemKey` per `5A`). Add Challan payment voucher (`BSR code`, `challan serial`, `date`), reports (`TDS payable by section`, `deducted-not-deposited`, `due-date list`), CSV/Excel exports in `v1`; `.fvu` / 26Q return files in `v2`.
  - **Deductee Side (Customers deduct TDS from client receipts — added for client workflows):** Add **`TDS Receivable`** asset ledger (`systemKey`). Receipt vouchers can capture TDS deducted (`Dr Bank`, `Dr TDS Receivable`, `Cr Customer`), settling the invoice in full. Add `TDS Receivable by Customer & Section` report for manual Form 26AS / AIS matching in `v1`.
  - **TCS on Sales:** Stays manual/opt-in (`2D`); migrate `SalesTransaction.tcsAmount` from `Float` to `NUMERIC(14,2)`. **Do NOT assume old `206C(1H)` TCS-on-sale-of-goods still applies** (withdrawn from `1 April 2025` per owner understanding — `VERIFY-WITH-CA`); RulePack controls enabled TCS natures per owner sign-off.
  - **GST TDS (`s.51`) & E-Commerce TCS (`s.52`):** Defer `GSTR-7` / `GSTR-8` filing modules to `v2`, **but add a `GST TDS/TCS Credit Receivable` ledger (`systemKey`) in `v1`** so ECO sellers / govt contractors can record credits now.
- **7C — Fixed Assets & Lightweight Asset Registry (`VERIFY-WITH-CA`):**
  - **v1:** Support `CAPITAL_GOODS` purchases (`4A`), manual depreciation `Journal`, **AND a lightweight `assets` data table** (`assetLedgerId`, `description`, `purchaseDate`, `putToUseDate`, `cost`, `gstItcAvailed`) so asset data is captured from day one without retroactive re-keying.
  - **Stage 5 & v2:** Asset sale/disposal is a taxable supply and can trigger capital-goods ITC reversal (track in **Stage 5**, `VERIFY-WITH-CA`). Automated WDV/SLM depreciation engine and RulePack block rates ship in **`v2`**.
- **7D — MSME Payment Tracking (`s.43B(h)`, MSMED Act s.15 — `VERIFY-WITH-CA`):**
  - Store MSME status **effective-dated on the party** (`msmeType`, `udyamRegNo`, `validFrom`) and **snapshot it onto each Purchase voucher at booking** (`status at time of supply`, `VERIFY-WITH-CA`).
  - Applies strictly to **Micro and Small** suppliers (Medium excluded). Make **trader-type Udyam inclusion a RulePack flag** (default `covered` + CA review flag, `VERIFY-WITH-CA`).
  - Limit = `15` days without written agreement / up to `45` days with agreement, counted from acceptance / deemed acceptance (`VERIFY-WITH-CA`), capturing agreement flag and agreed days per supplier or voucher. Queue tracks days remaining from `PaymentAllocation` with RulePack lead-time alerts; year-end report lists unpaid overdue at `31 March` and post-year-end payments before return due date (`clause number` & `exact deduction rule` marked `VERIFY-WITH-CA`).
- **7E — Cash Transaction Limits (`s.40A(3)` & `s.269ST` Classes — `VERIFY-WITH-CA`):**
  - **Payment disallowance rule (`CASH_PAYMENT_LIMIT` / `s.40A(3)`):** Non-blocking warning on save, optional exemption/Rule 6DD tag, and compliance exception report.
  - **Receipt prohibition rule (`CASH_RECEIPT_LIMIT` / `s.269ST`):** Warning + mandatory reason note + exception report; **NO hard-block toggle** (completed cash receipts must be recorded truthfully rather than driven off-books; penalty falls on receiver, `VERIFY-WITH-CA`).
  - **Aggregation & Scope:** Server-side aggregation per **party per day across all cash voucher types** (`Cash Sale`, `Cash Receipt`, `Cash Purchase`, `Cash Expense`, `Cash Payment`) inside `$transaction`, re-checked on backdated/edited vouchers. `"Single event / occasion"` is captured as a user-attested tag (cannot be inferred automatically). All thresholds & transporter limits are effective-dated RulePack values (`VERIFY-WITH-CA`).

### Group 8 — Credit / Debit Note Policy & Section 34 Time Limits (`2026-12-17` — Approved by Owner / CA, `VERIFY-WITH-CA`)
- **General Rules & `OPEN-OWNER-INPUT`:**
  - All statutory references remain **`VERIFY-WITH-CA`**, implemented strictly inside the effective-dated **RulePack** (never in code).
  - **Amended `s.34(1)` / `s.15(3)(b)` Effective `1 Nov 2026` (`VERIFY-WITH-CA`):** Notification `03/2026-Central Tax` (`26 Oct 2026`) brought sections `153–155` of the Finance Act 2026 into force on **`1 Nov 2026`**. From that date, a post-supply discount is excluded from value if the supplier issues a `s.34` Credit Note and the recipient reverses the related ITC (prior agreement and invoice linkage are no longer required by `s.15(3)(b)`, while the `s.34(2)` time limit still applies). Marked **`VERIFY-WITH-CA`** until the owner confirms the official Gazette text; RulePack will carry two effective-dated branches (`before 1 Nov 2026` vs `on/after 1 Nov 2026`), and treatment of discounts on **pre-`1 Nov 2026` supplies** remains an **`OPEN-OWNER-INPUT`** question.
- **8A — Explicit 5-Workflow Note Taxonomy on Shared `voucher_lines`:**
  - **Only reasons that physically return goods move stock**; price/rate/service/post-supply discount notes are value-only.
  - **Stock cost on returns:** Sales Return restores stock at the cost recorded on the **original sale line** (not current weighted average); Purchase Return reduces stock at **original purchase cost** (detailed together with `Group 3` valuation snapshot in **Stage 5**).
  - **Outward GST Credit Note (`s.34(1)`)** & **Outward GST Debit Note (`s.34(3)`):** Upward/downward tax & taxable value adjustments linked cleanly to `voucher_lines`.
  - **Outward Financial (Non-GST) Credit Note:** Posts `Dr Discount/Rebate Allowed (FULL tax-inclusive amount, since GST cannot be reduced) / Cr Customer`. Zero GST ledger effect, zero GSTR-1 entry, zero stock movement.
  - **Inward Financial Credit Note:** Posts `Dr Supplier / Cr Discount Received`; no ITC change (`VERIFY-WITH-CA`).
  - **Purchase Return vs Supplier Credit Note:** Our own Purchase Return voucher is **not** itself a supplier GST Credit Note — add **`supplierCnNo`** and **`supplierCnDate`**. **ITC reversal default is CONSERVATIVE:** reverse Input ITC when the Purchase Return is booked (exact period rule for reversal on supplier CN marked `VERIFY-WITH-CA`).
  - **Inward Supplier Debit Note:** Follows `itcEligibility` fixed at booking, then `claimStatus` gated by GSTR-2B/IMS (`Group 4`); `s.16(4)` limit runs from the **Debit Note's own date** (`VERIFY-WITH-CA`).
  - Cancel-vs-Credit-Note policy is settled in **Group 11 (Voucher Lifecycle)**.
- **8B — Linking, Partial / Multiple Notes & Concurrent Cumulative Cap:**
  - **Mandatory invoice link by default (`refTransId`).** Delinked/consolidated mode is **permission-gated**, requires an explicit reason, is audit-logged (`6C`), and captures original invoice date(s), rate, and POS.
  - **Server-enforced per-line cap under row lock on the original invoice:** `returnable = original line + linked debit notes - prior credit notes` (ignoring cancelled notes; exact debit-note cap treatment marked `VERIFY-WITH-CA`). Concurrent over-returns prevented via lock.
  - Replace `excludeReturned` filter with **`remaining returnable quantity/value > 0`**.
  - Enforce `noteDate >= original invoice date` on the server; linked notes **cannot change the original invoice's party**.
- **8C — Section 34(2) Statutory Time Limits (`VERIFY-WITH-CA`):**
  - Outward tax-reducing Credit Notes test the **original supply's FY** against cut-off **AND** the declaration return period (`noteDate`'s month, not today's date). The `s.34(2)` time limit continues to apply post-`1 Nov 2026` under Finance Act 2026 (Notification `03/2026-Central Tax`, `26 Oct 2026`, ss. `153–155`; **`VERIFY-WITH-CA`** against official Gazette text).
  - Pre-amendment baseline cut-off = earlier of **`30 November` after FY end** and **user-entered `GSTR-9` annual return filing date** (`VERIFY-WITH-CA` against amended text; treatment of discounts on **pre-`1 Nov 2026` supplies** remains an **`OPEN-OWNER-INPUT`** question).
  - Past cut-off: **block GST tax reduction and offer conversion to a Financial Credit Note (`8A`)**, with a permission-gated + reason + audit-logged override for exceptional CA cases (e.g., actual `GSTR-9` date facts).
  - Warn if `noteDate` falls in a period already marked as filed (links to **Group 11** period locks).
  - GST Debit Notes are not limited by the Credit Note cut-off (`s.50` interest exposure reviewed per CA, `VERIFY-WITH-CA`).
- **8D — Rate/POS Inheritance & E-Invoice Scope (`OPEN-OWNER-INPUT`):**
  - Linked notes inherit GST rate, cess, POS, `supplyCategory`, and RCM flag from the **original invoice**.
  - **Critical date rule:** The `12%`/`28%` hard block (`4D`, from `22 Sep 2025`) keys on the **original invoice's supply date** so Credit Notes against pre-`22-Sep-2025` invoices legally carry historical rates; for delinked notes, operator enters original period and RulePack resolves the rate.
  - `CDNR` vs `CDNUR` classification & unregistered-buyer cases marked **`VERIFY-WITH-CA`**.
  - E-Invoice (`Credit & Debit Notes` carry reference to preceding invoice for applicable taxpayers): **`OPEN-OWNER-INPUT` recorded in [REQUIREMENTS.md](./REQUIREMENTS.md)** on whether IRN generation / JSON export is in scope.
- **8E — Numbering Series & Rule 53 Compliance (`VERIFY-WITH-CA`):**
  - Separate series **per GSTIN, per document type, per FY**; DB unique key on `(companyId, gstinId, fyId, transType/docSubType, docNo)`.
  - Server-side counter under row lock; **numbers are never reused** (cancelled vouchers remain in sequence as `CANCELLED` for GSTR-1 Document Summary Table 13).
  - Max **16 characters** including prefix & FY text — generator checks and **refuses** on overflow (never truncates). Allowed characters: letters, digits, `-`, `/` (`Rule 53` wording marked **`VERIFY-WITH-CA`**).

### Group 9 — Import / Export, Migration, Print Snapshots & Verified Backup (`2026-12-17` — Approved by Owner / CA)
- **General Rehearsal & Schema Governance:**
  - All migrations, imports, and restores are rehearsed strictly on **`test_rw` with masked data**; live `gstdb` / customer upgrades are executed solely by the owner from a written runbook, never by the agent.
  - Official statutory schemas (`GSTR-1`, `E-Way Bill`, invoice formats) stay **`VERIFY-WITH-CA`**, supplied by the owner and stored in `docs/reference/` with download date & version.
- **9A — Exports & Imports (`v1`, `v1.1`, `v2`):**
  - **Exports (`v1`):** CSV, formatted `.xlsx`, and PDF across all `§11` reports, registers, and read-only audit log — reading from the **exact same server query** as the screen (`no second calc`), decimal strings formatted to 2dp numeric cells (never floats), formula-injection guard (`=`, `+`, `-`, `@` prefixing), permission-gated & audit-logged (`who`, `what`, `when`, `rowCount`).
  - **GSTR-1 & EWB:** `v1` first delivers reconciled `GSTR-1` report tables (`B2B`, `B2CL`, `B2CS`, `CDNR`, `CDNUR`, `HSN`, `Docs Issued`), then builds offline JSON after golden tests pass, validated against owner-supplied schema versioned in RulePack. Fix E-Way Bill JSON to use saved values & Ship-To (`v1`). E-Invoice JSON/IRN depends on `OPEN-OWNER-INPUT` (`8D`).
  - **Tally XML Export:** Deferred to **`v2`** (`OPEN-OWNER-INPUT`: confirm if any CA workflow needs it in `v1`).
  - **GSTR-2B / IMS JSON Import:** Manual upload in `v1` (`4C`).
  - **Excel / CSV Master & Opening Import (`v1`):** Dry-run preview, row-level error report, atomic commit, file-size cap, zero formula evaluation, import batch ID, idempotent duplicate check, audit-logged, Mod-36 GSTIN validation. Opening balances at FY start must balance (`Dr == Cr`, any variance flagged explicitly to **`Opening Balance Difference`**, never absorbed silently), including bill-by-bill open invoices and opening stock qty & value. Choose spreadsheet parsing library deliberately after running `npm audit` against the official npm registry in Stage 5/6 (`no dependencies added during audit`).
  - **Tally XML Import:** **`v1.1`** for **Masters + Opening Balances** (`clients start at an opening-balance date; history stays in Tally`); full Daybook voucher migration is a separate **`v2`** project (`OPEN-OWNER-INPUT`: client count currently on Tally).
- **9B — Legacy DB & Version Upgrade Migration Safeguards:**
  - Pre-migration automatic verified `pg_dump` (abort migration if backup/verification fails).
  - Baseline migration generated from actual deployed schema replacing bootstrap SQL; `schema_version` + minimum-app-version handshake refuses outdated clients; single-process migration lock; **rollback = restore pre-migration backup** (do not rely on down-migrations).
  - `Float`/`String` -> `NUMERIC`: per-company pre/post report per voucher & per ledger (list every variance `> ₹0.01`, put unparseable strings into a **`QUARANTINE`** list, never silent zero); **owner approves each company's report before commit**.
  - Historical polarity remediation: construct `voucher_lines` from transaction **facts** (not inverted columns), archive original columns for forensics, mark `BACKFILLED`, never mutate filed periods (adjustments go to open period), and produce a **per-party balance impact report** for owner/CA approval.
  - Backfill `NULL` `fyId`/`gstinId` by date (`ambiguous -> review queue`). Post-migration gate: require Trial Balance `Dr == Cr`, else mark **`MIGRATION_INCOMPLETE`** and block posting.
  - State clearly in product & Auditor report that pre-migration audit history is unavailable and the immutable audit trail (`6C`) begins at migration. Execute parallel-run with legacy app in **Stage 8**.
- **9C — Statutory & Voucher Print Templates + Immutable Voucher Snapshots (`VERIFY-WITH-CA`):**
  - Print reads **saved values only (`0` math in JSX)**, built from an **immutable voucher snapshot captured at posting** (seller/buyer name, address, GSTIN, state, POS, item descriptions, HSN, and bank details — future master edits never alter historical reprints).
  - RulePack validates required invoice fields (`Rule 46/53` & HSN digit thresholds `VERIFY-WITH-CA`). Print stored IRN / Ack No & Date / Signed QR when e-invoiced (`never generate locally`). Credit & Debit Notes print original invoice number & date. Support configurable reprint copy label / watermark; hide `Dr`/`Cr` on Simple Mode customer bills; store logos/stamps/signatures with size caps as files rather than DB blobs where practical.
  - Automated PDF text-extraction verification test comparing printed vs saved totals; fix `TaxInvoiceModal.jsx:16` `party.state` bug in **Stage 6**.
- **9D — Backup & Verified Test-Restore (`CLAUDE.md §3`, `6C`):**
  - Encrypted `pg_dump` custom archive + SHA-256 (owner-held key), stored outside app folder with retention & at least one off-machine copy (cloud upload out of scope for now; data residency `VERIFY-WITH-CA`). Raw DB folder copy is unsupported.
  - Backup becomes **"verified" ONLY after a test restore into scratch DB passes `Dr == Cr`, Trial Balance zero diff, and `audit_logs` hash-chain validation**.
  - Backup manifest records `audit_logs` chain HEAD hash so restoring an older backup is detectable as a rollback and logged as an event. Restore is Admin-only, requires confirmation, takes a pre-restore safety backup, and is audit-logged. Companies (Accounts) Rules `3(5)` daily backup applicability to local desktop installs marked **`VERIFY-WITH-CA`**.

### Group 10 — Performance Targets & Reference Volume (**PROVISIONAL until Owner Confirms with Real Client Data**, `2026-12-17`)
- **10A — Reference & Stress Benchmark Volumes (Synthetic Seeded Data on `test_rw` Only):**
  - **Reference Tier:** `10,000` vouchers/month (`1,20,000/FY`), `5` years kept (`~6 lakh` total vouchers), `5–15` lines/invoice, `50,000` items (incl. variants), `5,000` party ledgers, `5` concurrent users. Minimum machine: `Windows 10/11`, `4` cores (i3-class), `8 GB` RAM, **SSD (HDD unsupported)**.
  - **Stress Tier:** `25,000` vouchers/month (`3,00,000/FY`), `8` years kept (`~24 lakh` total vouchers, matching `6C` 8-year retention), `p95 50` / max `500` lines/invoice, `1,00,000` items (incl. variants), `25,000` party ledgers, `10` concurrent users (`16 GB` RAM recommended on LAN server).
  - **Dataset Rules:** Deterministic, seeded, synthetic on **`test_rw` only** (never derived from masked client copy); realistic Pareto skew (large parties & fast-moving items, plus backdated, return, and cancelled vouchers).
- **10B — Maximum Acceptable Latency Targets (`p95`, Local PostgreSQL on Minimum Machine):**
  - Save/post invoice (`<= 15` lines): **`< 1 s` (Reference)** / **`< 2 s` (Stress)**
  - Save/post invoice (`500` lines): **`< 3 s` (Reference)** / **`< 6 s` (Stress)**
  - Print preview: **`< 2 s` / `< 4 s`**; Save as PDF: **`< 3 s` / `< 5 s`**
  - Trial Balance / P&L / Balance Sheet (`1 FY` live): **`< 3 s` / `< 10 s`**; locked period from snapshot: **`< 1 s` / `< 2 s`**
  - `GSTR-1` or `GSTR-3B` data (`1 period`): **`< 5 s` / `< 10 s`**; `GSTR-2B` match (`5,000` rows): **`< 10 s` / `< 20 s`**
  - Stock summary: **`< 3 s` / `< 8 s`**; full-catalog closing valuation: **`< 10 s` / `< 25 s`** (`< 3 s` from frozen snapshot)
  - Register / ledger statement page (`50` rows): **`< 1 s` / `< 2 s`**; Party/item dropdown typeahead: **`< 300 ms` / `< 500 ms`**
  - **Additional Budgets:** UI thread never freezes `> 200 ms` (heavy reports run off main thread); `10` simultaneous saves show **zero deadlocks** with `p95 < 2 s`; `5,000`-row opening import `< 60 s`; backup & verification run in background without blocking posting.
- **Benchmark Methodology & Regression Gate:**
  - Minimum `30` runs per benchmark recording `p50`, `p95`, `p99`, cold/warm cache, and machine spec in `docs/testing/test-results.md`, plus `EXPLAIN` plans for any query missing target (no schema changes during audit; index/query proposals go to **Stage 5**).
  - **Regression Gate:** `> 20%` slowdown vs Stage 3 baseline blocks progression until owner-approved. **Correctness always outranks speed** (`snapshots/caches` invalidate deterministically on backdated edits or period unlock; **never weaken `6C` audit hash-chain or `3D`/`8B`/`8E` row locks** for speed — record contention in **Stage 5** if found).

### Group 11 — Voucher Lifecycle, Period Locking & IRN / E-Way Bill Cancellation (`2026-12-17` — Approved by Owner / CA, `VERIFY-WITH-CA`)
- **General Lifecycle & Concurrency Guarantees:**
  - All voucher types (`Sales`, `Purchase`, `SalesReturn`/`Credit Note`, `PurchaseReturn`/`Debit Note`, `Payment`, `Receipt`, `Journal`, `Contra`, `Expense`) share one unified state machine.
  - Every state transition and permission check is enforced **server-side**; add PostgreSQL constraints/triggers so posted `voucher_lines` cannot be updated or deleted even by an application bug.
  - Every transition checks current status under a row lock (`SELECT ... FOR UPDATE` or optimistic version column) so two concurrent users cannot post or cancel the same voucher simultaneously.
- **11A — Voucher States (`DRAFT`, `PENDING_APPROVAL`, `POSTED`, `CANCELLED`):**
  - Stored statuses: `DRAFT`, `PENDING_APPROVAL`, `POSTED`, `CANCELLED` (**`"Reversed/Credited"` is derived from linked Credit Notes per `8B` cap**, not stored as a status flag).
  - **`DRAFT`:** Uses a separate `DRF-...` sequence (`no` statutory invoice number), creates **zero** `voucher_lines`, **zero** stock movements, **zero** GST/return inclusion, and **zero** stock reservation (documented explicitly). Creators can delete drafts (audit-logged). **Invoice date is set/confirmed at POSTING, not at draft creation.**
  - **`POSTED`:** Statutory number assigned **inside the posting transaction** (`rollback` never burns a number). Financial content (`party`, `items`, `qty`, `rates`, `tax`, `dates`, `GSTIN`, `addresses`) is strictly immutable (`permanentDelete` route removed per `6C`). Non-financial logistics metadata (`vehicleNo`, `transporter`, `LR no`, `remarks`) is editable only from a **configured whitelist**, audit-logged with old/new values (`VERIFY-WITH-CA` whether transport edits require a new E-Way Bill Part B update).
  - **`CANCELLED`:** Keeps original row & sequence number (needed for GSTR-1 Document Summary Table 13); stores `cancelReason`, `cancelledBy`, `cancelledAt`; posts a **linked reversal dated the original voucher date** (allowed only in an open period). Ledgers show both original and reversal labelled `CANCELLED`; reports net them. Stock reverses at original cost; **if goods from a Purchase were already sold, cancelling that Purchase is hard-blocked (`3D`)**.
- **11B — Cancel vs Credit Note Routing (`VERIFY-WITH-CA`):**
  - Cancelling a `POSTED` voucher is allowed only when all pre-conditions hold (`open period`, `return unfiled/unlocked`, `no IRN > 24h`, `no active EWB`, `no linked receipts/allocations/notes`, `not BRS-reconciled`). Otherwise route the user to the **Credit Note (`Group 8`)**.
  - If the Credit Note's GST reduction is also time-barred (`8C`), guide explicitly to a **Financial Credit Note (`8A`)** and escalate to CA (no dead end).
  - Cancelling an invoice with linked Receipts requires unlinking them first; if a Receipt sits in a locked period, cancel is blocked.
  - Return **Amendment** (correcting a filed return e.g. wrong buyer GSTIN) is distinct from a Credit Note, out of scope for `v1`, and logged as a **Stage 5 policy question (`VERIFY-WITH-CA`)**.
- **11C — E-Invoice IRN & E-Way Bill Cancellation Gates (`VERIFY-WITH-CA`):**
  - Gates read stored fields (`irnStatus`, `ackDate`, `ewayBillNo`, cancellation flags) so enforcement works with or without online IRP/GSP integration (`Group 8 OPEN-OWNER-INPUT`).
  - When integration is absent/manual, provide **manual entry UI** for `IRN` (`64` hex characters validated, `VERIFY-WITH-CA`), Ack No/Date, QR, and IRN/EWB cancellation status.
  - **IRN Gate:** Block voucher cancel when IRN is generated and past the RulePack cancellation window (`irnCancelWindowHours`, `VERIFY-WITH-CA`), OR while an active un-cancelled EWB exists. **EWB Gate:** Block while an active EWB is un-cancelled. Admin override requires a mandatory reason, audit log (`6C`), and UI disclaimer that overriding stored data errors does not alter statutory law.
- **11D — Role & Permission Gates on State Transitions:**
  - Enforced per **action** on server (`Stage 5 permission-matrix`): Drafts editable by creator (or Manager for others'); optional `"Require approval before posting"` toggle (default OFF; plus optional stricter `"approver != creator"` toggle); Simple Billing can post directly (`Save & Print`) but **cannot cancel or reverse**; Cancel/Reverse limited to Accountant / Manager / Admin with mandatory reason; Lock/Unlock period restricted to Admin / CA only; all permission/role edits audit-logged; **last Admin cannot be removed or downgraded**.
- **11E — Period Locking (`BOOKS_LOCK`, `RETURN_LOCK`) & Financial Year Close:**
  - **`BOOKS_LOCK`:** Company-wide `"locked through date"`. **`RETURN_LOCK`:** Per `(companyId, gstinId, returnType, period)`.
  - **Dates & FY:** Store voucher dates as **IST `DATE` values** (never UTC timestamps that could shift across midnight); FY runs `1 Apr – 31 Mar`. Maintain separate **voucher accounting date** and **supplier invoice date** (`March purchase booked in April` — Stage 5 confirms schema).
  - Posting checks lock state under a **shared row lock inside `$transaction`** so concurrent locking cannot race past posting.
  - **Pre-Lock Checklist:** **Blockers** (`Dr != Cr`, negative stock per `3D`, unposted drafts dated in period); **Warnings** (`Group 4A s.17(5)(h)` / `4B` Rule 42 ITC items — stay warnings unless owner explicitly promotes them to blockers!).
  - **Return Filing Freeze:** Marking a return filed (`ARN` + filing date) freezes a hashed **return data snapshot** so later book-vs-filed variances remain reportable.
  - **Unlocking:** Admin/CA only, mandatory reason, audit-logged, deterministic snapshot invalidation, plus extra confirmation if `RETURN_LOCK`ed.
  - **FY Close:** **Do NOT post physical closing vouchers.** Carry forward closing balances dynamically as computed opening balances, automatically recomputed (and audit-logged) if a prior year changes (`Stage 5` designs FY close & P&L transfer to Capital/Reserves).

---

## Stage 3A Completion Checklist (All 11 Groups Resolved — `2026-12-17`)
1. ~~**Rounding policy**~~ — **Resolved (`2026-12-17`)**
2. ~~**Calculation order**~~ — **Resolved (`2026-12-17`)**
3. ~~**Inventory valuation**~~ — **Resolved (`2026-12-17`)**
4. ~~**ITC & GST 2.0 rules**~~ — **Resolved (`2026-12-17`)**
5. ~~**Simple Mode default ledger mappings**~~ — **Resolved (`2026-12-17`)**
6. ~~**Entity type, Schedule III & Companies (Accounts) Rules 2021 audit-trail applicability**~~ — **Resolved (`2026-12-17`)**
7. ~~**Extended scope decisions**~~ — **Resolved (`2026-12-17`)**
8. ~~**Credit/Debit Note policy & Section 34 time limits**~~ — **Resolved (`2026-12-17`; `s.34(1)` Nov 2026 text `OPEN-OWNER-INPUT`)**
9. ~~**Import/Export (Tally, Excel, JSON), legacy migration & print formats**~~ — **Resolved (`2026-12-17`; schemas/Tally details `OPEN-OWNER-INPUT`)**
10. ~~**Performance targets**~~ — **Resolved provisionally (`2026-12-17`)**
11. ~~**Voucher lifecycle & period locking**~~ — **Resolved (`2026-12-17`)**

---

## Consolidated `OPEN-OWNER-INPUT` & `VERIFY-WITH-CA` Register (Groups 1–11, `2026-12-17`)

### A. `OPEN-OWNER-INPUT` Items (Owner Input Needed)
*(Items marked `[BLOCKS GOLDEN]` block specific golden test cases; items marked `[CAN WAIT]` can be supplied prior to Stage 5/6.)*

1. ~~**Group 2A (`Paisa Inconsistency & Flat-₹10 Wording`):**~~ **RESOLVED (`2026-12-17`) — Option B (`round-off` absorbs odd paisa so `tax == rate × taxable`) + inclusive discount off gross first (separate pre-tax trade discount type); `2A` cases ready for golden dataset.**
2. **[BLOCKS GOLDEN / `VERIFY-WITH-CA`] Group 2A (`IRP Rounding Tolerance`):** **Unconfirmed** — confirm official IRP line-item vs header GST validation rounding tolerances (`docs/reference/`).
3. **[BLOCKS GOLDEN ONLY FOR POST-`1 Nov 2026` CASES / `VERIFY-WITH-CA`] Group 2E / 8C (`s.15(3)(b)` & `s.34(1)` Effective `1 Nov 2026` & Pre-`1 Nov 2026` Supplies):** Notification `03/2026-Central Tax` (`26 Oct 2026`) brought sections `153–155` of the Finance Act 2026 into force on `1 Nov 2026` (post-supply discount excluded if supplier issues a `s.34` credit note and recipient reverses related ITC; prior agreement and invoice linkage no longer required by `s.15(3)(b)`; `s.34(2)` time limit still applies). Confirm the **official Gazette text** (`VERIFY-WITH-CA`) and decide the **treatment of discounts on pre-`1 Nov 2026` supplies** (`OPEN-OWNER-INPUT`); mark post-`1 Nov 2026` golden cases **`PENDING`** until confirmed.
4. **[BLOCKS GOLDEN FOR DIRECT-TAX CASES] Group 7 (`TDS, Cash-Limit & MSME Specific Rules`):** Sign off effective-dated RulePack values (`rate`, `threshold`, `1961 -> 2025` mappings) for golden test inputs on TDS at credit, cash limits, and MSME day count.
5. **[CAN WAIT] Group 4B / 11E (`Pre-Lock Checklist Severity`):** Confirm whether `Group 4A` (`s.17(5)(h)` prompts) & `4B` (`Rule 42` check) stay **warnings** on Pre-Lock Checklist (`11E`) or should become **hard blockers**.
6. **[CAN WAIT] Group 6A / 6B (`REQUIREMENTS.md §14`):** Confirm target **client mix** across entity types and whether Phase 2 corporate Schedule III vertical financial statements (`6B`) are needed.
7. **[CAN WAIT] Group 7B:** Confirm which **TCS natures** (`Sales`) belong in the active RulePack list.
8. **[CAN WAIT] Group 8D (`REQUIREMENTS.md §14`):** Confirm whether online **E-Invoice IRN generation / IRP JSON export** is in scope for `v1` or deferred (manual IRN entry/gates remain supported).
9. **[CAN WAIT FOR STAGE 3 REPORT GOLDENS / NEEDED BEFORE JSON BUILD] Group 9 General / 9A (`REQUIREMENTS.md §14`):** Supply current official **`GSTR-1`** and **`E-Way Bill`** JSON schema / offline-tool files + download dates & versions (`docs/reference/`).
10. **[CAN WAIT] Group 9A (`REQUIREMENTS.md §14`):** Confirm whether any CA workflow requires **Tally XML Export** in `v1` (currently `v2`), and estimate **how many clients are on Tally**.
11. **[CAN WAIT] Group 10 (`10A`/`10B`):** Confirm/adjust provisional Reference (`10k/mo`, `~6L total`) and Stress (`25k/mo`, `~24L total`) volumes & latency targets against real client data.
12. **[CAN WAIT — Stage 5 Policy Question] Group 11B:** Confirm future design scope/phase for GST Return **Amendment** workflows (e.g., wrong buyer GSTIN in a filed return).

### B. `VERIFY-WITH-CA` Statutory & Compliance Items (All Coded Rules Live in Effective-Dated RulePack)
1. **[BLOCKS GOLDEN FOR SLAB/CESS CASES] Rates, Slabs, Compensation Cess & HSN (`22 Sep 2025` GST 2.0, `4D`, `8D`, `9C`):** Verify full GST slab history (`0%, 0.25%, 1.5%, 3%, 5%, 18%, 40%`, legacy `12%/28%`) **AND Compensation Cess rate / non-ad-valorem history**, IRP rounding tolerances (**unconfirmed**), Rule 46/53 invoice/CN/DN particulars & charsets (`<= 16` chars `[A-Za-z0-9/-]`), HSN digit thresholds by AATO (`4` vs `6` vs `2` SAC), and `CDNR` vs `CDNUR` unregistered-buyer rules against official CBIC notifications.
2. **Value of Supply, Charges & Discounts (`2C`, `2E`, `8C`):** Verify CGST `s.15(2)` incidental charges, Rule 33 pure-agent conditions, and `s.15(3)(b)` / `s.34` post-supply discount conditions & recipient ITC reversal rules — including Notification `03/2026-Central Tax` (`26 Oct 2026`, Finance Act 2026 ss. `153–155` w.e.f. `1 Nov 2026`) against official Gazette text, and treatment of discounts on pre-`1 Nov 2026` supplies.
3. **ITC Eligibility, Reversals, Rule 37 & 2B/IMS (`4A`, `4B`, `4C`, `7C`):** Verify `s.17(5)` categories, `s.17(5)(h)` reversal treatment & `GSTR-3B Table 4(B)(1)` mapping, Rule 37 `180`-day clock/`s.50` interest rate & start date/contras/`Table 4(B)(2)` & re-availment (`s.16(4)` exemption), `Rule 36(4)`/`s.16(2)(aa)` 2B cap & `imsMandatory` flag, and capital goods disposal/ITC reversal (`s.18(6)`, `Stage 5`). **Watch note:** The 57th GST Council (`8 Oct 2026`) recommended changes to blocked ITC (including free samples and write-offs) and IMS — **do not apply them until notified**.
4. **Credit / Debit Note Time Limits & Series (`8A`–`8E`, `11B`):** Verify inward financial CN ITC treatment, linked DN cap formula (`8B`), `s.34(2)` annual cut-off (`30 Nov` / earlier `GSTR-9` filing) & declaration period test, period rule for ITC reversal on supplier CN (`8A`), interest on late GST Debit Notes (`8C`), and Rule 53 formatting rules.
5. **E-Invoice & E-Way Bill (`11A`, `11C`):** Verify 64-hex IRN format, `irnCancelWindowHours` (`24h`), E-Way Bill cancellation/state intra-threshold rules, and whether modifying non-financial transport details (`vehicleNo`, `LR`, `transporter`) requires an EWB Part B update.
6. **Inventory Valuation (`3A`):** Verify AS-2 / ICDS II compliance (`Weighted Average` / `FIFO` allowed, `LIFO` excluded) & ITC-exclusive inward cost basis.
7. **Schedule III, Audit Trail & Backup Rules (`6B`, `6C`, `9D`):** Verify exact Schedule III Division I line-item list (`Phase 2`), `8`-FY retention, CGST Rule `56(15)` edit/delete log applicability, and Companies (Accounts) Rules `3(5)` daily backup & data-residency requirements for local desktop installs.
8. **Direct Tax (`Income-tax Act, 2025` Transition, `7B`, `7D`, `7E`):** Verify effective-dated section mappings (`1961 Act` vs `2025 Act` w.e.f. `1 Apr 2026`), TDS time of deduction (`credit` vs `payment`), GST-exclusive TDS base, non-PAN higher rate / lower-deduction certificate rules, non-filer rule status, withdrawal of `206C(1H)` (`1 Apr 2025`) & active TCS natures, MSME `s.43B(h)` status snapshot / `15` vs `45` day acceptance clock / trader-type inclusion / Tax Audit Clause number, and `s.40A(3)` (`Rule 6DD`, transporter limits) & `s.269ST` penalty/exemption rules.

---

**Stage 3A APPROVED (`2026-12-17`) with Conditions — Waiting for Owner to author & OS-lock `/tests/golden/` and signal `GOLDEN-READY` (Do NOT start Stage 3 yet; empty field template provided in [docs/testing/golden-case-template.md](./testing/golden-case-template.md)).**

# REQUIREMENTS.md: Product requirements (source: owner's original brief)

Anything not listed here is out of scope until the owner approves it. Propose additions as QUESTION FOR ME.

## 1. Known problems (causes unknown; investigate and establish actual causes)
1. Incorrect accounting calculations.
2. Incorrect financial reports.
3. Data mismanagement and inconsistencies.
4. Bugs in existing workflows.
5. Potentially duplicated or inconsistent business logic.
6. Possible mismatches between transaction entries, ledgers and reports.
7. Complex workflows that are hard for ordinary business operators.

## 2. Naming
The three modes are also the three experience levels: Simple Billing = Simple Mode, Billing + Stock = Business Mode, Complete Accounting = Advanced Mode. All use the SAME accounting engine.

## 3. Mode 1: Simple Billing (ordinary billing operators)
- Create sales bills; edit permitted draft bills; print invoices.
- Customer management; basic product management.
- Basic sales history; basic sales reports; simple dashboard.
- Basic payment and receipt handling, if the administrator enables it.
- Do not show complicated accounting features unless specifically granted. Minimal accounting terminology.

## 4. Mode 2: Billing + Stock Management
- All permitted Simple Billing features.
- Product/item master; item groups and categories.
- Stock opening, inward, outward, adjustment, balance, valuation; low-stock alerts; stock reports.
- Purchase entry; purchase returns; sales returns; sales stock deduction.
- Basic customer and supplier outstanding information.
- Stock availability visible during billing.
- Do not automatically expose the complete accounting system.

## 5. Mode 3: Complete Accounting (accountants and advanced users)
- All applicable billing and inventory features; complete sales, purchase and inventory accounting.
- Journal, payment, receipt and contra vouchers; debit and credit notes.
- Chart of accounts; ledgers; cost centres where supported.
- Trial Balance, Profit & Loss, Balance Sheet, Cash Flow; advanced reports.
- GST configuration and GST reports; bank reconciliation.
- Receivable and payable management; financial-year management; accounting adjustments.

## 6. User-wise configuration
- The administrator assigns a mode to each user independently (for example: User A Simple Billing, User B Billing + Stock, User C Complete Accounting). Users in the same company need not have identical functionality.
- The administrator assigns a preset, then customises individual permissions.
- Custom permissions beyond the three presets must be supported.

## 7. Permission model
- Scopes: user-wise feature, role-based, module-level, action-level, company-level, financial-year (where applicable).
- Actions: view, create, edit, delete, approve, cancel, print, export, report access.
- Examples: a billing user may create and print invoices but not delete or cancel posted invoices; a stock operator may record inward/outward movements but not change stock valuation settings; an accountant has the full accounting system but cannot change administrator settings.
- Keep four concepts separate: Mode/profile (intended level), Role (job), Permission (exact actions), Company access (which company's data).
- Inspect existing user/role/permission tables first and reuse them if reliable. Conceptual structure only (not mandatory names): users, roles, permissions, role_permissions, user_permissions, user_module_profiles, user_company_access, permission_audit_logs. Do not create a duplicate permission system.
- The final effective permission is computed in one place and used consistently.

## 8. UI per mode
- The interface adapts to the mode; it must not simply show every module with disabled buttons.
- Simple: simple navigation, clear billing screen, easy customer and item selection, simple sales reports.
- Billing + Stock: billing and inventory navigation, stock availability during billing, purchase and stock-movement screens, stock reports.
- Complete Accounting: full accounting navigation, ledgers and vouchers, GST and financial reports, advanced configuration.
- One consistent design language across all modes.

## 9. Security
- Permissions enforced in backend/API and database operations, not only the UI.
- A user without permission must not reach restricted functionality by direct API request, typed URL, modified frontend state, calling restricted application functions, or accessing another company's records.
- Every sensitive action is validated against the authenticated user, company and permissions.
- Audit logs for permission changes and sensitive operations.

## 10. Mode changes and historical data
- Changing a mode never deletes or alters accounting data.
- Simple -> Complete: existing records stay accessible per the new permissions.
- Complete -> Simple: historical accounting records stay intact and available to authorised users.
- Restricting the interface never removes underlying functionality or history.

## 11. Reports (each must reconcile to posted entries and drill down to vouchers and ledger entries)
Day Book; Cash Book; Bank Book; General Ledger; Customer Ledger; Supplier Ledger; Trial Balance; Profit & Loss; Balance Sheet; Cash Flow; Sales Register; Purchase Register; Stock Reports; GST Reports; Receivables; Payables; Outstanding Ageing.

## 12. Non-functional
- Desktop (Electron) and web give the same results from the same shared logic.
- Reliable backup and restoration.
- Performance targets are set by the owner in /docs/DECISIONS.md.
- Do not change the technology stack without a measurable technical reason; no unnecessary microservices.

## 13. Beyond this list
Use your own accounting and technical knowledge to point out missing functionality, but list it as a proposal with justification. Do not build it without approval.

---

## 14. Open Owner Inputs (`OPEN-OWNER-INPUT`)
- **[OPEN-OWNER-INPUT] Target Client Mix (`from Stage 3A Group 6A`):** Owner to confirm expected customer distribution across legal entity types (`PROPRIETORSHIP`, `PARTNERSHIP`, `LLP`, `PRIVATE_LIMITED`, `PUBLIC_LIMITED`, `OPC`, `HUF`, `TRUST_AOP_SOCIETY`) and whether Phase 2 corporate Schedule III vertical financial statements (`6B`) are needed for target clients. **Not assumed by engineering/audit.**
- **[OPEN-OWNER-INPUT] E-Invoice IRN Generation / JSON Export Scope (`from Stage 3A Group 8D`):** Owner to confirm whether IRP E-Invoice IRN generation (online GSP sandbox/API and/or offline NIC JSON bulk export) — including Credit/Debit Note preceding-invoice IRN references for taxpayers above AATO threshold (`VERIFY-WITH-CA`) — is in scope for `v1` or deferred.
- **[OPEN-OWNER-INPUT / `VERIFY-WITH-CA`] Amended `s.15(3)(b)` & `s.34(1)` w.e.f. `1 Nov 2026` (`from Stage 3A Group 2E / 8C`):** Notification `03/2026-Central Tax` (`26 Oct 2026`) brought sections `153–155` of the Finance Act 2026 into force on `1 Nov 2026`: from that date, a post-supply discount is excluded from value if the supplier issues a `s.34` credit note and the recipient reverses the related ITC (prior agreement and invoice linkage are no longer required by `s.15(3)(b)`; the `s.34(2)` time limit still applies). Marked **`VERIFY-WITH-CA`** until owner confirms official Gazette text; **treatment of discounts on pre-`1 Nov 2026` supplies** remains an open question (`before 1 Nov 2026` vs `on/after 1 Nov 2026` RulePack branches).
- **[WATCH NOTE — DO NOT APPLY UNTIL NOTIFIED] 57th GST Council (`8 Oct 2026`):** Recommended changes to blocked ITC (including free samples and write-offs) and IMS. Do **not** apply them until officially notified.
- **[OPEN-OWNER-INPUT] Official Statutory Schema Files & Versions (`from Stage 3A Group 9 General/9A`):** Owner to supply current official GSTN `GSTR-1` and `E-Way Bill` JSON schema / offline-tool files (stored in `docs/reference/` with download date and version).
- **[OPEN-OWNER-INPUT] Tally XML Export in `v1` (`from Stage 3A Group 9A`):** Confirm whether any CA workflow requires Tally XML export in `v1` (currently deferred to `v2`).
- **[OPEN-OWNER-INPUT] Clients Currently on Tally (`from Stage 3A Group 9A`):** Specify approximately how many target clients are migrating from Tally (informs `v1.1` Masters + Opening Balances XML import priority).

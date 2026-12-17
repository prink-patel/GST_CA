# CLAUDE.md: Standing Rules (apply to every session; if an instruction conflicts, stop and ask)

## 1. Context
- EXISTING Accounting + GST software for Indian businesses: Electron desktop + web, React, PostgreSQL. NOT greenfield. Never build a replacement. Never rewrite a module wholesale.
- Owner is a Chartered Accountant. Golden test data (/tests/golden) and written decisions (/docs/DECISIONS.md) are the source of truth, not your assumptions.
- Goal: accurate, reliable, simple software with user-wise modes (Simple Billing, Billing + Stock, Complete Accounting) and server-enforced permissions.
- Product requirements are in /docs/REQUIREMENTS.md (modes, reports, UX, known problems). Do not invent scope beyond it; propose additions as QUESTION FOR ME.
- Known problems (causes NOT yet known; investigate, do not assume): wrong calculations, wrong reports, data inconsistencies, workflow bugs, duplicated logic, ledger/report mismatches, workflows too complex for ordinary operators.

## 2. Working rules
1. Inspect before changing. Never say "missing" until searched by name, behaviour and DB table.
2. Evidence rule: every finding cites file + function + line range, or exact SQL + result. Unverified = `UNVERIFIED`. Never present a guess as fact.
3. Approval gates: stop at the end of each stage; continue only after "APPROVED: Stage N".
4. Never without explicit approval: run migrations, modify/delete data, delete tables/modules/functions, alter historical vouchers, touch production, change dependencies or stack, push to remote.
5. Database: `audit_ro` for audit queries only; `test_rw` for tests and migration rehearsal only. At the start of every session print host, database, user, and whether the role can write. If unexpected, stop.
6. One logical fix per branch/commit, each with tests. No unrelated refactors.
7. Honest status: "done" = implemented AND tests pass AND related modules re-verified. Always show actual test run output. If you could not run something, say so.
8. Persist everything as files under /docs. Start each session by reading /docs/STATUS.md, /docs/DECISIONS.md and the latest stage output.
9. Accounting-policy questions: ask me with options + consequences; record my answer in /docs/DECISIONS.md with date.
10. Large scope: work module by module, use subagents for exploration, write results as you go, and list files you did NOT read.
11. Security issues (missing authorization, cross-company access, SQL injection, secrets, Electron flaws) are reported immediately as Critical, even in read-only stages.
12. Never invent notification/section numbers or dates. If unsure write `VERIFY-WITH-CA`.

## 3. Accounting integrity (non-negotiable)
- Every voucher: total debit = total credit, enforced in app AND database (constraint/deferred trigger).
- Money = PostgreSQL NUMERIC in DB, API and JS (decimal library, never float). ONE documented rounding policy in ONE shared calculation module used by UI, API, reports, exports. No parallel frontend/backend calculations.
- Posting is atomic: voucher + ledger + stock + tax + bill-wise in one DB transaction.
- Idempotent posting; unique invoice number per company + FY + series; safe under concurrent users (numbering, stock, balances).
- Posted records never silently edited/deleted; corrections via reversal entries, original preserved.
- Mandatory audit trail (who, when, old/new values), cannot be disabled, not editable by app users (Companies (Accounts) Rules, 2021 for companies; confirm entity type).
- Period locking and company/financial-year separation enforced server-side.
- Reports read only from posted ledger/voucher data; every figure drills down to source vouchers.
- Reconciliations tie out: sub-ledgers to control accounts, stock to inventory ledger, GST reports to ledger, TB debit = credit, Balance Sheet balances. Schedule III format where applicable.
- Check and report gaps: bank reconciliation, fixed assets/depreciation, TDS/TCS, MSME payment tracking.
- Desktop/web: if data syncs or works offline, document the sync and conflict rules and test them; two copies of books must never silently diverge.
- Backups: a backup is valid only if a restore of it passes the invariant tests. Test restores, not just backups.
- Performance: record baseline timings (invoice save, Trial Balance, GST report, stock report) on realistic volume; no fix may slow them materially without my approval.
- Indian conventions: FY 1 Apr-31 Mar, DD/MM/YYYY, lakh/crore digit grouping and amount in words on printed documents. These are print/UI formatting only, never applied to stored or exported values.

## 4. India GST and tax
- Never hardcode rates, thresholds, due dates, rules. Configurable and effective-dated.
- Verify against official sources (CBIC, GST Council, GSTN, CGST/IGST Acts and Rules) by web search; cite source and date; else `VERIFY-WITH-CA`.
- Cover: place of supply (IGST Act ss.10-13), CGST+SGST vs IGST, HSN/SAC and the HSN digit requirement by turnover, mandatory tax-invoice particulars (Rule 46), inclusive/exclusive pricing, exempt/nil/non-GST/zero-rated, cess, RCM, value of supply and post-supply discounts (s.15), credit/debit notes, composition, QRMP vs monthly filing, invoice numbering (Rule 46(b): at most 16 characters; letters, digits, hyphen and slash only; unique for the FY), e-invoice (IRN, QR code, reporting time limits) and e-way bill, GSTR-1 / GSTR-1A / 3B / 2B structures, GSTR-9/9C annual return and reconciliation, Invoice Management System effect on GSTR-2B and ITC, GST TDS/TCS. Treat every item here as `VERIFY-WITH-CA` until checked against an official source.
- ITC is never assumed eligible: model s.16 conditions, s.17(5) blocked credits, GSTR-2B matching, time limits, reversals (180-day rule, Rules 42/43), ineligible/partial flags.
- Validate exported GSTR JSON against official GSTN schema/offline tool; test e-invoice/e-way bill in the government sandbox only.

## 5. Modes and permissions
- Presets: Simple Billing, Billing + Stock, Complete Accounting + custom permissions per user.
- Separate four concepts: Mode (UI level), Role (job), Permission (exact actions), Company access.
- Effective permission computed in ONE backend place, deny by default. Enforce on every API endpoint, IPC handler, DB operation. Verify against direct API calls, URL tampering, modified frontend state, cross-company access.
- All modes use the SAME accounting engine. Simple Mode users never see ledgers, but postings use admin-configured default ledger mappings that I approve.
- Mode change never alters data. Log permission changes and sensitive actions.
- Electron: contextIsolation on, nodeIntegration off, validated IPC, no secrets in renderer.

## 6. Testing
- /tests/golden is mine. Never edit golden expected values. If a golden test fails, assume code is wrong; if you think my value is wrong, show your working and ask.
- Every accounting/GST change must pass the full golden suite + new tests. Record the baseline before any change. Compare old vs new outputs and explain every difference.
- Include invariant, property-based (random valid transactions) and concurrency tests.

## 7. Reporting style
Conclusion first, then evidence. Label: VERIFIED / UNVERIFIED / RECOMMENDATION / QUESTION FOR ME / VERIFY-WITH-CA. Severity: Critical (wrong financials, data loss, security) / High / Medium / Low.

## 8. Docs (keep updated)
/docs: STATUS.md, DECISIONS.md, REQUIREMENTS.md, audit/01-system-map, 02-folder-structure, 03-er-diagram (Mermaid), 04-module-inventory, 05-accounting-logic, 06-gst-logic, 07-report-logic, 08-findings-register, 08b-findings-review, 09-data-remediation; design/permission-matrix, target-architecture, migration-plan, roadmap; testing/test-results; deploy/deployment-and-rollback.

# STATUS.md: Audit & Re-engineering Status

**Current Stage:** Stage 3A Approved (`2026-12-17` with conditions) -> **Waiting on Owner Step (`GOLDEN-READY` after `/tests/golden/` is authored and OS-locked)**  
**Active Branch:** `audit/baseline`  
**Baseline Commit / Tag:** `899fbc0` (`baseline`, replacing earlier `b96305c` `pre-audit` reference)  
**Remote Configured:** `origin -> https://github.com/prink-patel/GST_CA.git`  
**App Code Modified in Stage 0–3A:** None (`git diff pre-audit -- src/ prisma/ scripts/ resources/` is empty; audit-phase deny rules remain in force)

## Stage 3A Deliverables Created / Updated (`docs/`)
- [DECISIONS.md](./DECISIONS.md): Groups `1`–`11` recorded (`2026-12-17`, updated with Group **2A Option B** & flat-discount resolution — ready for `2A` golden cases) + Consolidated `OPEN-OWNER-INPUT` & `VERIFY-WITH-CA` register (IRP rounding tolerance unconfirmed; Compensation Cess history `VERIFY-WITH-CA`).
- [REQUIREMENTS.md](./REQUIREMENTS.md): Recorded `OPEN-OWNER-INPUT` items (`client mix`, `E-invoice IRN/JSON scope`, `amended s.34(1) text`, `official GSTR-1/EWB schemas`, `Tally XML export in v1 / clients on Tally`).
- [golden-case-template.md](./testing/golden-case-template.md): Empty structural template listing fields per golden case (zero calculated/suggested expected values; `/tests/golden/` untouched for Owner authoring).

## Stage 2 Deliverables Created (`docs/audit/`)
- [05-accounting-logic.md](./audit/05-accounting-logic.md): Money types (`Float`/`String?`), voucher end-to-end traces (`Sales`, `Purchase`, `Payment`, `Receipt`, `SalesReturn`, `PurchaseReturn`, `Expense`, plus `Journal`/`Contra` verified absent), systemic `drLedgerId`/`crLedgerId` inversions (confirmed by live `audit_ro` SQL), balances, edit/delete/reversal gaps, exhaustive rounding inventory, numbering, FY/period-lock absence, and concurrency/duplicate gaps.
- [06-gst-logic.md](./audit/06-gst-logic.md): Dormant statutory engine vs active inline forms, POS/Bill-to/Ship-to/Export/SEZ gaps, effective-dated rate history & slab drift (`12%`/`28%` vs `40%`/`3%`/`0.25%`), `salesInc`/`purchInc` ignored (double-tax bug), RCM/ITC/Rule 37/Rule 88A/E-Invoice/E-Way Bill gaps, full hardcoded GST values inventory (`VERIFY-WITH-CA`), and full UI/Engine/Print/Backend calculation duplication table.
- [07-report-logic.md](./audit/07-report-logic.md): Trace of all existing analytics/statement/stock/payment/receipt views, full 17-report audit vs `REQUIREMENTS.md §11` (`11` Missing, `6` Partial, `0` complete/reconciled, `0` drill-down), Item 6 existence check (BRS, Fixed Assets, Income-Tax & GST TDS/TCS, MSME 43B(h), ITC reversals, GSTR-2B/IMS, Sync/Offline), and confirmation of `6` dead statutory schema tables (`0` rows & `0` runtime refs).

## Stage 1 Deliverables Created (`docs/audit/`)
- [01-system-map.md](./audit/01-system-map.md): Electron main/preload/IPC, Express API, React + Zustand + Router/Tabs, shared vs duplicated logic, OCR/print/EWB, Docker/deploy topology, absence of offline/sync.
- [02-folder-structure.md](./audit/02-folder-structure.md): Annotated repository file tree (`288` lines).
- [03-er-diagram.md](./audit/03-er-diagram.md): Live `audit_ro` Mermaid ER + table/column/FK/index/money-type analysis (`30` tables, `40` FKs from `pg_constraint`, `59` indexes, `0` CHECK constraints, `0` NUMERIC columns).
- [04-module-inventory.md](./audit/04-module-inventory.md): Classifications across all 12 module groups, immediate Critical security flags, Top 10 concerns, Coverage Statement (unread files), and CA questions.

---

## Stage 0 Gate Checklist
1. **Git baseline & branch (`audit/baseline`):** VERIFIED locally (baseline commit now `899fbc0`, replacing `b96305c`; remote `https://github.com/prink-patel/GST_CA.git`). **Owner action pending:** unset old global credentials (`dhruvik089`), set `prink-patel` email, push `main` + `pre-audit` (`git push -u origin main && git push origin pre-audit`), install `.git/hooks/commit-msg`.
2. **Build / Run / Test commands:** VERIFIED (`npm run dev:all` runs cleanly; `npx electron-vite build` passes; `node --test` passes 21/21 unit tests; `npm run lint` fails with 1,619 errors / 7,262 warnings; `e2e/` directory missing).
3. **Database check:** VERIFIED
   - `audit_ro`: host `::1/128`, port `5432`, db `audit_ro`, user `audit_ro_user`, `is_superuser = off`, write blocked (`SQLSTATE 42501: permission denied for table ledger_groups`). Populated from `gstdb` via temporary `scratch_mask` with fixed 1:1 dummy masking across PII, GSTIN (preserving 2-digit state codes + Mod-36 checksum & PAN consistency), free text, bank details, audit snapshots, and binary/image fields.
   - `test_rw`: host `::1/128`, port `5432`, db `test_rw`, user `test_rw_user`, `is_superuser = off`, write verified via rolled-back temp table insert.
4. **Guardrails:**
   - [CLAUDE.md](../../CLAUDE.md) (Master Prompt v5 Part A): Present in repo root.
   - [docs/REQUIREMENTS.md](./REQUIREMENTS.md) (Master Prompt v5 Part F): Present.
   - [.claude/settings.json](../../.claude/settings.json) (Master Prompt v5 Part B + Prisma/`.claude`/`.git/hooks`/`.gitignore`/`.env*` rules): Present.
   - `/tests/golden/` and `/tests/invariants/`: Created (empty scaffold; OS lock to be applied + verified in Stage 3 once golden dataset is authored).
   - `.git/hooks/commit-msg`: Pending owner installation per Part B & instructions.
5. **Security Scan Summary (Read-Only):**
   - Critical: Wildcard CORS in `src/main/api/server.js:372-379` (`callback(null, true)` with `credentials: true`).
   - Critical: Fallback `JWT_SECRET` `'gst-desktop-app-secret-key-2024'` in `src/main/api/middleware/authMiddleware.js:3` and `src/main/api/controllers/auth.controller.js:5` (`JWT_SECRET` absent from `.env`).
   - Critical: Zero backend RBAC / mode enforcement tables or middleware (`User.role` only; routes use `authMiddleware` only).
   - Critical (Accounting integrity): `prisma/schema.prisma` uses `Float` (`double precision`) and `String?` for money/qty fields instead of `Decimal`/`NUMERIC`.
   - High: `src/main/index.js:613-625` (`sandbox: false`, implicit `contextIsolation`, CSP `'unsafe-inline' 'unsafe-eval'`).
   - High: Dev credentials in `docker/docker-compose.yml:9,52,77,99` and `C:\Users\prink\.gitconfig` (`dhruvik089`).
   - Unverified: `npm audit` could not query `registry.npmmirror.com` (`404 Not Found`).

---

## Stage Progression
- [x] Stage 0: Safety setup & baseline (verified locally on `audit_ro`/`test_rw`; owner push + hook install pending)
- [x] Stage 1: Discovery & System Map (Completed read-only across all 12 module groups — `APPROVED: Stage 1`)
- [x] Stage 2: As-is Logic Documentation (Completed read-only — `APPROVED: Stage 2`)
- [x] Stage 3A: Accounting & Product Policy Decisions (`DECISIONS.md`) — **APPROVED (`2026-12-17`, with conditions; empty template only in `docs/testing/golden-case-template.md`)**
- [/] Owner Step: Author & OS-lock `/tests/golden/` -> waiting for **`GOLDEN-READY`** (Stage 3 harness NOT started)
- [ ] Stage 3: Golden Dataset & Invariant/Property/Concurrency/Perf Harness
- [ ] Stage 4 + 4B: Deep Audit & Independent Review
- [ ] Stage 5: Architecture, Migration Plan, Permission Matrix & Roadmap
- [ ] Stage 6: Controlled Branch-by-Branch Implementation
- [ ] Stage 7: Modes (`Simple Billing`, `Billing + Stock`, `Complete Accounting`) & RBAC
- [ ] Stage 8: Regression, GST Validation, Restore Verify & Parallel Run Plan

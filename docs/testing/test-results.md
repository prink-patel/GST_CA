# test-results.md: Baseline & Test Verification Log

## Stage 0 Baseline Run (2026-12-16)
- **Branch:** `audit/baseline`
- **Baseline Commit:** `899fbc0` (`baseline`, was `b96305c` `pre-audit`, 211 files)
- **Target Test Database:** `test_rw` (`usr: test_rw_user`, `host: ::1/128`, `port: 5432`, `is_su: off`)
- **Audit Database:** `audit_ro` (`usr: audit_ro_user`, `host: ::1/128`, `port: 5432`, `is_su: off`, write-blocked `42501 permission denied for table ledger_groups`)

### 1. Existing Unit Tests (`node --test`)
Command:
```powershell
$env:DATABASE_URL="postgresql://test_rw_user:<TEST_RW_PASSWORD>@localhost:5432/test_rw?schema=public"
node --test scripts/test-gst-rules.mjs scripts/test-stock-auditor.mjs
```
Result: **21/21 passed, 0 failed** (`tests 21`, `pass 21`, `fail 0`, duration `2701.45ms`):
- `scripts/test-gst-rules.mjs`: tests 1–7 PASS (Mod-36 GSTIN, GST 2.0 vs pre-Sep-2025 slabs, Bill-to/Ship-to POS, B2B/B2CL/B2CS derivation, invoice calculation, Rule 88A set-off, IRN 30-day & EWB 180-day guards). Note: tests pure module math (`src/shared/gstRules.js` & `src/renderer/src/services/gstTaxEngine.js`), does not execute DB posting integration.
- `scripts/test-stock-auditor.mjs`: tests 8–21 PASS (paise integer math, GST invoice financial validation, OCR/table extraction, formatting & Custom Name Adder).

### 2. Build Check
Command: `npx electron-vite build`
Result: **PASS** (main + preload + 163 renderer modules transformed).

### 3. Lint Check
Command: `npm run lint` (`eslint --cache .`)
Result: **FAIL** — `8,881 problems (1,619 errors, 7,262 warnings)`, including `Parsing error: Unexpected token with` at `src/shared/gstRules.js:1`.

### 4. End-to-End Tests (Playwright)
Command: `npm run test:e2e`
Result: **NOT RUN / MISSING** — `playwright.config.js` configures `testDir: './e2e'`, which does not exist in the repository.

### 5. Dependency Vulnerability Audit
Command: `npm audit --json`
Result: **UNABLE TO RUN** — configured registry (`registry.npmmirror.com`) returned `404 Not Found` for `/security/audits/quick`.

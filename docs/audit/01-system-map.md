# 01-system-map.md: System Architecture & Runtime Topology Map

**Audit DB:** `audit_ro` (`user: audit_ro_user`, `host: ::1/128`, `port: 5432`, `is_superuser: off`)  
**Repository Branch:** `audit/baseline` (Baseline tag: `pre-audit`)

---

## 1. High-Level Topology & Runtime Modes

```text
+-------------------------------------------------------------------+
|                     DESKTOP MODE (Electron 39)                    |
|  Main Process (src/main/index.js)                                 |
|   ├── Single-instance lock & .env setup promptWindow (data URL)   |
|   ├── Packaged schema bootstrapper (resources/db/schema-bootstrap)|
|   ├── Dev prisma db push runner (--skip-generate)                 |
|   └── Starts embedded Express API (src/main/api/server.js :3001)  |
|  Preload (src/preload/index.js) -> window.electron, window.api={} |
|  Renderer (React 19 + Vite 7 + Zustand + Tailwind v4)             |
+-------------------------------+-----------------------------------+
                                | HTTP JSON (/api/*) + Bearer JWT
                                v
+-------------------------------------------------------------------+
|                     BACKEND API + SHARED LAYER                    |
|  Express 4 (src/main/api/server.js)                               |
|   ├── authMiddleware (JWT decode -> req.userId only)              |
|   ├── 15 Protected Route Groups + /api/auth + /api/health         |
|   ├── Shared Logic: src/shared/{gstRules.js, itemDisplayFormatter}|
|   └── Services: documentAuditor.service.js (OCR / Ollama / Gemini)|
+-------------------------------+-----------------------------------+
                                | Prisma Client v5.22.0
                                v
+-------------------------------------------------------------------+
|                     POSTGRESQL 16/18 (Live Only)                  |
|  No SQLite, no IndexedDB, no offline queue, no desktop<->web sync |
+-------------------------------------------------------------------+

+-------------------------------------------------------------------+
|                     WEB / DOCKER MODE                             |
|  docker/docker-compose.yml -> nginx:1.27 (:80)                    |
|   ├── /           -> app:5173 (vite.docker.config.mjs)            |
|   ├── /api/       -> api:3000 (node src/main/api/server.js)       |
|   ├── /dbgate/    -> dbgate:3000 (DB admin exposed on HTTP)       |
|   └── /manage/    -> filebrowser:80 (/srv files)                  |
+-------------------------------------------------------------------+
```

---

## 2. Layer-by-Layer Architecture

### A. Electron Main, Preload & IPC
- **Main Entry (`src/main/index.js`, L1–823):**
  - Enforces single instance (`app.requestSingleInstanceLock`, L42–55).
  - Resolves PostgreSQL `DATABASE_URL` (`loadDatabaseUrlFromEnvFiles`, L563–602) from `app.getPath('userData')/.env` (packaged) or `cwd/.env` (dev); if missing, opens a frameless DB setup prompt (`promptForDatabaseConfig`, L325–529) using `nodeIntegration: true` and `contextIsolation: false` (`L397–400`) over a `data:text/html` URL (`L527`).
  - Dev startup runs `prisma db push --skip-generate` (`ensureLocalDatabaseSchema`, L288–323); packaged startup checks 14 `REQUIRED_TABLES` (`L23–38`) and executes `resources/db/schema-bootstrap.sql` (`ensurePackagedDatabaseSchema`, L120–149).
  - Main window (`createWindow`, L606–727): `sandbox: false`, omits explicit `contextIsolation: true`/`nodeIntegration: false`, injects CSP (`script-src 'self' 'unsafe-inline' 'unsafe-eval'`, L625), delegates `window.open` to `shell.openExternal(details.url)` without URL scheme validation (`L681–684`).
- **Preload (`src/preload/index.js`, L1–16):**
  - Exposes `@electron-toolkit/preload`'s generic `electronAPI` as `window.electron` and an empty `{}` as `window.api`. Only IPC channel used on main window is `ipcMain.on('ping')` (`src/main/index.js:736`); renderer talks to backend entirely over HTTP (`localhost` API).

### B. Backend Express API (`src/main/api/`)
- **Server (`src/main/api/server.js`, active L347–455; dead legacy L1–344):**
  - Listens on `API_PORT || 3001` (`scripts/dev-all.mjs` chooses `3005–3010` in dev; Docker runs `:3000`).
  - **CORS:** `origin: (origin, cb) => cb(null, true), credentials: true` (L372–379) — accepts all origins.
  - **Auth:** `/api/health` and `/api/auth` are public; all 15 business routes mount `authMiddleware` (`src/main/api/middleware/authMiddleware.js:5–44`), which validates JWT signature via `JWT_SECRET || 'gst-desktop-app-secret-key-2024'` (`L3`) and assigns `req.userId`. **Zero RBAC, mode, or tenant middleware exists.**
  - **Error Handler (`src/main/api/middleware/errorHandler.js:1–31`):** Hardcodes `'Company...'` messages for all `P2002`/`P2025` Prisma errors and leaks `err.message` on 500s.
  - **Audit Logger (`src/main/api/utils/auditLogger.js:7–34`):** Writes to `audit_logs`, swallows DB exceptions silently, and is only called in `sales.controller.js:1381`.

### C. Frontend React Architecture (`src/renderer/src/`)
- **Routing & Tabs (`App.jsx`, `Router.jsx`, `Layout.jsx`, `TabBar.jsx`, `TabContent.jsx`, `componentRegistry.js`):**
  - `HashRouter` + custom MDI tab bar (`uiStore.js`) where routes (`TabRoute`) open components from `componentRegistry.js` inside `TabContent.jsx` (`Layout.jsx:25,30`).
  - `ProtectedRoute` (`Router.jsx:270–293`) checks only `isAuthenticated` from `authStore`; **missing `<Route>` definitions** for `/items/units`, `/items/stock`, and `/reports/analytics` (`menuStructure.jsx:26,32,116`), which fall through to `*`.
- **State (`src/renderer/src/store/`):**
  - `authStore.js`: Persists raw JWT `token`, `user`, `isAuthenticated` in `localStorage` (`'auth-storage'`).
  - `companyStore.js`: Persists `currentCompany` in `localStorage` (`'company-storage'`), fetches `/companies/current` directly without `handleUnauthorized`.
  - `settingsStore.js`: Active L1320–1500 (~88% commented history), fetches/saves JSON preferences per `companyId` via `/api/settings` without localStorage persist.
  - `uiStore.js`: Multi-tab workspace state (sidebar, open tabs, active tab).
- **API Client Pattern:**
  - `utils/apiBaseUrl.js` resolves `VITE_API_BASE_URL` -> Electron `http://localhost:3001/api` -> `/api` (web nginx).
  - `services/apiHelper.js` provides centralized fetch wrappers (`expenseApi`, `stockApi`, `unitApi`), while 11 other `*Api.js` files duplicate `handleResponse` / `getAuthHeaders` / `handleUnauthorized`. `src/renderer/src/utils/api.js` is dead unused code.

### D. Shared Business Logic vs Duplication
- **Shared Modules (`src/shared/`):**
  - `gstRules.js` (`computeGstinCheckDigit`, `validateGstinOffline`, `getApplicableSlabs`, `checkEInvoice30DayGuard`, `checkEwayBillEligibility`) reading `resources/rulepacks/rulepack-2026.12.json`.
  - `itemDisplayFormatter.js` (`formatItemDisplayName`, `formatItemDisplayCode`) shared cleanly by `ItemGroupDisplaySettingsPanel.jsx`, `DynamicItemPicker.jsx`, and tests.
- **Duplicated / Parallel Calculations:**
  - Frontend `src/renderer/src/services/gstTaxEngine.js` computes line/summary taxes, round-off, HSN summary, ITC set-off, and amount-in-words purely on the client.
  - `SalesMasterAdd.jsx`, `SalesReturnAdd.jsx`, `PurchaseMasterAdd.jsx`, `PurchaseReturnAdd.jsx`, `ExpenseMasterAdd.jsx` compute totals in component JS; backend controllers persist UI totals blindly (`sales`, `purchase`) or recalculate partially (`expense`, while trusting header `netAmount`).
  - `TaxInvoiceModal.jsx` and `ewayBillUtils.js` recompute totals again using `GstTaxEngine`, diverging from saved `TransBook.netAmount` / charges.

### E. Document Scanning / OCR / Printing / Export
- **Document Auditor (`src/main/api/services/documentAuditor.service.js`, L1–2133):** Supports stock catalogs, Form GST REG-06 / party PDFs, and purchase bills via `pdfjs-dist` -> local Python (`scripts/ocr_auditor.py` PyMuPDF + OpenCV + RapidOCR) -> `tesseract.js` -> optional local Ollama or cloud Gemini Vision (`apiKey` passed via `?key=` URL param, `ollamaUrl` from `req.body`).
- **Printing & Sharing:** Hidden iframe HTML injection in `utils/printElement.js` used by `TaxInvoiceModal.jsx` (A4/A5/Thermal) + `utils/whatsappShare.js` (`wa.me` deep link).
- **E-Way Bill JSON:** Client-side builder in `utils/ewayBillUtils.js` (`EwayBillGenerateModal.jsx`, `EwayBillPreviewModal.jsx`); **no direct IRP/GSP API queue** implemented yet (though `PortalJob` table exists in schema).

### F. Desktop vs. Web Differences & Offline/Sync
- Both Desktop and Web run identical React + Express + Prisma code against PostgreSQL.
- Vite configs diverge (`electron.vite.config.mjs` vs `docker/vite.docker.config.mjs`), Docker deployment (`docker-compose.yml`) runs Vite dev mode (`npx vite`) and `prisma db push --accept-data-loss`, and **no offline storage, local SQLite/IndexedDB cache, conflict resolution, or sync engine exists**.

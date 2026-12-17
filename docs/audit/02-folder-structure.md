# 02-folder-structure.md: Annotated Repository Tree

**Root:** `adtani-gst-desktop-app-169b9c482914/` (Git repo `https://github.com/prink-patel/GST_CA.git`, branch `audit/baseline`, tag `pre-audit`)
**Sibling workspace folders (outside git root):** `../stock-pdf-extractor-desktop/` (standalone Express stock PDF->JSON port 3099), `../stock-json-converter/` (empty)

```text
├── .claude/
│   └── settings.json
├── .vscode/
│   ├── extensions.json
│   ├── launch.json
│   └── settings.json
├── build/
│   ├── entitlements.mac.plist
│   ├── icon.icns
│   ├── icon.ico
│   └── icon.png
├── deploy/
│   └── auto.deploy.sh
├── docker/
│   ├── docker-compose.yml  # Postgres + DbGate + Filebrowser + dev-mode Vite & Express containers
│   ├── Dockerfile.gst-dev
│   ├── nginx.conf
│   └── vite.docker.config.mjs
├── docs/
│   ├── audit/
│   │   ├── .gitkeep
│   │   └── 03-er-diagram.md
│   ├── deploy/
│   │   └── .gitkeep
│   ├── design/
│   │   └── .gitkeep
│   ├── testing/
│   │   └── test-results.md
│   ├── DECISIONS.md
│   ├── REQUIREMENTS.md
│   └── STATUS.md
├── prisma/
│   ├── migrations/
│   │   ├── 20260521041719_add_ledger_groups/
│   │   │   └── migration.sql
│   │   ├── 20260611040936_add_ref_trans_id_to_trans_book/
│   │   │   └── migration.sql
│   │   ├── 20260612101625_add_payment_tables/
│   │   │   └── migration.sql
│   │   ├── 20260614034922_add_user_model/
│   │   │   └── migration.sql
│   │   └── migration_lock.toml
│   └── schema.prisma  # 29 models; money/qty fields use Float/String rather than NUMERIC
├── resources/
│   ├── db/
│   │   └── schema-bootstrap.sql  # Auto-generated DDL used by packaged Electron app on first boot
│   ├── rulepacks/
│   │   └── rulepack-2026.12.json  # GST slabs, thresholds, and statutory rules baseline
│   └── icon.png
├── scripts/
│   ├── dev-all.mjs  # Local dev orchestrator choosing free API port 3005..3010 + electron-vite dev
│   ├── generate-bootstrap-sql.mjs
│   ├── ocr_auditor.py  # Python PyMuPDF + OpenCV + RapidOCR CLI worker
│   ├── reset-items.mjs
│   ├── seed-ledger-groups.js
│   ├── test-gst-rules.mjs  # Unit tests (GST rules, tax engine, Rule 88A, IRN/EWB guards)
│   └── test-stock-auditor.mjs  # Unit tests (OCR/stock extraction, REG-06 party extraction, GST invoice extraction, custom naming)
├── src/
│   ├── main/
│   │   ├── api/
│   │   │   ├── controllers/
│   │   │   │   ├── analytics.controller.js
│   │   │   │   ├── auth.controller.js
│   │   │   │   ├── company.controller.js
│   │   │   │   ├── expense.controller.js
│   │   │   │   ├── item.controller.js
│   │   │   │   ├── itemGroup.controller.js
│   │   │   │   ├── ledger.controller.js
│   │   │   │   ├── ledgerGroup.controller.js
│   │   │   │   ├── payment.controller.js
│   │   │   │   ├── purchase.controller.js
│   │   │   │   ├── receipt.controller.js
│   │   │   │   ├── sales.controller.js
│   │   │   │   ├── settings.controller.js
│   │   │   │   ├── stock.controller.js
│   │   │   │   └── unit.controller.js
│   │   │   ├── middleware/
│   │   │   │   ├── authMiddleware.js
│   │   │   │   └── errorHandler.js
│   │   │   ├── routes/
│   │   │   │   ├── analytics.routes.js
│   │   │   │   ├── auth.routes.js
│   │   │   │   ├── company.routes.js
│   │   │   │   ├── expense.routes.js
│   │   │   │   ├── item.routes.js
│   │   │   │   ├── itemGroup.routes.js
│   │   │   │   ├── ledger.routes.js
│   │   │   │   ├── ledgerGroup.routes.js
│   │   │   │   ├── payment.routes.js
│   │   │   │   ├── purchase.routes.js
│   │   │   │   ├── receipt.routes.js
│   │   │   │   ├── rulepack.routes.js
│   │   │   │   ├── sales.routes.js
│   │   │   │   ├── settings.routes.js
│   │   │   │   ├── stock.routes.js
│   │   │   │   └── unit.routes.js
│   │   │   ├── services/
│   │   │   │   └── documentAuditor.service.js  # OCR + Ollama + Gemini document extraction for stock lists, GST certificates, purchase bills
│   │   │   ├── utils/
│   │   │   │   └── auditLogger.js
│   │   │   └── server.js  # Express app (15 protected routes + auth/health), open CORS, 4 legacy commented versions
│   │   ├── database/
│   │   │   └── client.js  # PrismaClient singleton with dev query logging
│   │   └── index.js  # Electron main process, .env setup promptWindow, packaged DB bootstrapper, Express lifecycle
│   ├── preload/
│   │   └── index.js  # contextBridge exposing @electron-toolkit/preload + empty api object
│   ├── renderer/
│   │   ├── src/
│   │   │   ├── assets/
│   │   │   │   ├── base.css
│   │   │   │   ├── electron.svg
│   │   │   │   ├── main.css
│   │   │   │   └── wavy-lines.svg
│   │   │   ├── components/
│   │   │   │   ├── common/
│   │   │   │   │   ├── ConfirmModal.jsx
│   │   │   │   │   ├── DataGrid.jsx
│   │   │   │   │   ├── DeleteConfirmSection.jsx
│   │   │   │   │   ├── DynamicItemPicker.jsx
│   │   │   │   │   ├── EmptyTab.jsx
│   │   │   │   │   ├── EwayBillGenerateModal.jsx
│   │   │   │   │   ├── EwayBillPreviewModal.jsx
│   │   │   │   │   ├── ItemGroupDisplaySettingsPanel.jsx
│   │   │   │   │   ├── LedgerPdfScanModal.jsx
│   │   │   │   │   ├── LedgerStatementModal.jsx
│   │   │   │   │   ├── PageFooter.jsx
│   │   │   │   │   ├── PageHeader.jsx
│   │   │   │   │   ├── PurchaseBillScanModal.jsx
│   │   │   │   │   ├── QuickPartyDrawer.jsx
│   │   │   │   │   ├── SideDrawer.jsx
│   │   │   │   │   ├── StockJsonUploadModal.jsx
│   │   │   │   │   ├── StockPdfUploadModal.jsx
│   │   │   │   │   ├── TaxInvoiceModal.jsx
│   │   │   │   │   └── VariantGeneratorPanel.jsx
│   │   │   │   └── layout/
│   │   │   │       ├── Layout.jsx
│   │   │   │       ├── Sidebar.jsx
│   │   │   │       ├── TabBar.jsx
│   │   │   │       ├── TabContent.jsx
│   │   │   │       └── Topbar.jsx
│   │   │   ├── config/
│   │   │   │   ├── componentRegistry.js
│   │   │   │   └── menuStructure.jsx
│   │   │   ├── pages/
│   │   │   │   ├── auth/
│   │   │   │   │   └── AuthPage.jsx
│   │   │   │   ├── companies/
│   │   │   │   │   ├── CompanyMaster.jsx
│   │   │   │   │   ├── CompanyMasterAdd.jsx
│   │   │   │   │   ├── CompanyMasterDelete.jsx
│   │   │   │   │   ├── CompanyMasterUpdate.jsx
│   │   │   │   │   └── CompanyMasterView.jsx
│   │   │   │   ├── items/
│   │   │   │   │   ├── ItemsGroupMaster.jsx
│   │   │   │   │   ├── ItemsGroupMasterAdd.jsx
│   │   │   │   │   ├── ItemsGroupMasterDelete.jsx
│   │   │   │   │   ├── ItemsGroupMasterUpdate.jsx
│   │   │   │   │   ├── ItemsGroupMasterView.jsx
│   │   │   │   │   ├── ItemsMaster.jsx
│   │   │   │   │   ├── ItemsMasterAdd.jsx
│   │   │   │   │   ├── ItemsMasterDelete.jsx
│   │   │   │   │   ├── ItemsMasterUpdate.jsx
│   │   │   │   │   ├── ItemsMasterView.jsx
│   │   │   │   │   ├── StockSummary.jsx
│   │   │   │   │   └── UnitMaster.jsx
│   │   │   │   ├── ledgers/
│   │   │   │   │   ├── LedgersGroupMaster.jsx
│   │   │   │   │   ├── LedgersGroupMasterAdd.jsx
│   │   │   │   │   ├── LedgersGroupMasterDelete.jsx
│   │   │   │   │   ├── LedgersGroupMasterUpdate.jsx
│   │   │   │   │   ├── LedgersGroupMasterView.jsx
│   │   │   │   │   ├── LedgersMaster.jsx
│   │   │   │   │   ├── LedgersMasterAdd.jsx
│   │   │   │   │   ├── LedgersMasterDelete.jsx
│   │   │   │   │   ├── LedgersMasterUpdate.jsx
│   │   │   │   │   └── LedgersMasterView.jsx
│   │   │   │   ├── reports/
│   │   │   │   │   └── BusinessAnalytics.jsx
│   │   │   │   ├── settings/
│   │   │   │   │   └── Settings.jsx
│   │   │   │   └── transactions/
│   │   │   │       ├── ExpenseMaster.jsx
│   │   │   │       ├── ExpenseMasterAdd.jsx
│   │   │   │       ├── ExpenseMasterDelete.jsx
│   │   │   │       ├── ExpenseMasterUpdate.jsx
│   │   │   │       ├── ExpenseMasterView.jsx
│   │   │   │       ├── Payment.jsx
│   │   │   │       ├── PaymentAdd.jsx
│   │   │   │       ├── PaymentDelete.jsx
│   │   │   │       ├── PaymentUpdate.jsx
│   │   │   │       ├── PaymentView.jsx
│   │   │   │       ├── PurchaseMaster.jsx
│   │   │   │       ├── PurchaseMasterAdd.jsx
│   │   │   │       ├── PurchaseMasterDelete.jsx
│   │   │   │       ├── PurchaseMasterUpdate.jsx
│   │   │   │       ├── PurchaseMasterView.jsx
│   │   │   │       ├── PurchaseReturn.jsx
│   │   │   │       ├── PurchaseReturnAdd.jsx
│   │   │   │       ├── PurchaseReturnDelete.jsx
│   │   │   │       ├── PurchaseReturnUpdate.jsx
│   │   │   │       ├── PurchaseReturnView.jsx
│   │   │   │       ├── Receipt.jsx
│   │   │   │       ├── ReceiptAdd.jsx
│   │   │   │       ├── ReceiptDelete.jsx
│   │   │   │       ├── ReceiptUpdate.jsx
│   │   │   │       ├── ReceiptView.jsx
│   │   │   │       ├── SalesMaster.jsx
│   │   │   │       ├── SalesMasterAdd.jsx
│   │   │   │       ├── SalesMasterDelete.jsx
│   │   │   │       ├── SalesMasterUpdate.jsx
│   │   │   │       ├── SalesMasterView.jsx
│   │   │   │       ├── SalesReturn.jsx
│   │   │   │       ├── SalesReturnAdd.jsx
│   │   │   │       ├── SalesReturnDelete.jsx
│   │   │   │       ├── SalesReturnUpdate.jsx
│   │   │   │       └── SalesReturnView.jsx
│   │   │   ├── router/
│   │   │   │   └── Router.jsx
│   │   │   ├── services/
│   │   │   │   ├── analyticsApi.js
│   │   │   │   ├── apiHelper.js
│   │   │   │   ├── authApi.js
│   │   │   │   ├── companyApi.js
│   │   │   │   ├── expenseApi.js
│   │   │   │   ├── gstTaxEngine.js  # Frontend GST calculation engine (duplication check in Stage 2)
│   │   │   │   ├── itemApi.js
│   │   │   │   ├── itemGroupApi.js
│   │   │   │   ├── ledgerApi.js
│   │   │   │   ├── ledgerGroupApi.js
│   │   │   │   ├── paymentApi.js
│   │   │   │   ├── purchaseApi.js
│   │   │   │   ├── receiptApi.js
│   │   │   │   ├── salesApi.js
│   │   │   │   ├── settingsApi.js
│   │   │   │   ├── stockApi.js
│   │   │   │   └── unitApi.js
│   │   │   ├── store/
│   │   │   │   ├── authStore.js
│   │   │   │   ├── companyStore.js
│   │   │   │   ├── settingsStore.js  # Zustand settings store synced via /api/settings (large commented history)
│   │   │   │   └── uiStore.js
│   │   │   ├── theme/
│   │   │   │   └── theme.js
│   │   │   ├── utils/
│   │   │   │   ├── api.js  # Unused legacy REST/IPC wrapper (dead code)
│   │   │   │   ├── apiBaseUrl.js
│   │   │   │   ├── authUtils.js
│   │   │   │   ├── ewayBillUtils.js
│   │   │   │   ├── printElement.js
│   │   │   │   └── whatsappShare.js
│   │   │   ├── App.jsx
│   │   │   ├── index.css
│   │   │   └── main.jsx
│   │   └── index.html
│   └── shared/
│       ├── gstRules.js  # Shared GSTIN Mod-36, POS, supply category & rulepack helpers
│       └── itemDisplayFormatter.js  # Dynamic item name/SKU formatter for group displaySettings
├── tests/
│   ├── golden/
│   │   └── .gitkeep
│   └── invariants/
│       └── .gitkeep
├── .dockerignore
├── .editorconfig
├── .env.template
├── .gitignore
├── .prettierignore
├── .prettierrc.yaml
├── bitbucket-pipelines.yml  # Legacy Bitbucket CI deployment to admin.adtani.org
├── CLAUDE.md
├── electron-builder.yml  # NSIS x64 Windows installer config (primary)
├── electron.vite.config.mjs  # Desktop Electron-Vite config (renderer proxy -> :3001, @renderer alias, base ./)
├── env.template
├── eslint.config.mjs
├── package-lock.json
├── package.json  # Scripts, deps (Electron 39, React 19, Express 4, Prisma 5, Tailwind 4, Zustand 5, Tesseract, pdfjs), duplicated electron-builder config
├── playwright.config.js
├── prisma.config.ts  # Prisma CLI schema path config
├── README.md
├── start-all.bat
└── tailwind.config.js
```
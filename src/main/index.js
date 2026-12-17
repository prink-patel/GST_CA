import dotenv from 'dotenv'
dotenv.config()

import { electronApp, is, optimizer } from '@electron-toolkit/utils'
import { PrismaClient } from '@prisma/client'
import { execFile } from 'child_process'
import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs'
import { dirname, join } from 'path'
import { promisify } from 'util'
import icon from '../../resources/icon.png?asset'

let isBootstrapping = true
let mainWindow = null
let prisma = null
let startServer = null
let stopServer = null
let isQuitting = false
let serverInstance = null // Track server instance
const execFileAsync = promisify(execFile)
const IDEMPOTENT_SCHEMA_ERROR_CODES = new Set(['42P07', '42701', '42710'])

const REQUIRED_TABLES = [
  'companies',
  'items',
  'item_groups',
  'ledger_groups',
  'ledgers',
  'trans_books',
  'purchase_transactions',
  'sales_transactions',
  'trans_items',
  'app_settings',
  'payment_transactions',  
  'payment_modes',          
  'payment_allocations',
  'units'
]



const gotSingleInstanceLock = app.requestSingleInstanceLock()
if (!gotSingleInstanceLock) {
  app.quit()
}

app.on('second-instance', () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (mainWindow.isMinimized()) {
      mainWindow.restore()
    }
    mainWindow.show()
    mainWindow.focus()
  }
})

function splitSqlStatements(sql) {
  const withoutLineComments = sql
    .split(/\r?\n/)
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n')

  const statements = []
  let current = ''
  let inSingleQuote = false
  let inDoubleQuote = false

  for (let i = 0; i < withoutLineComments.length; i += 1) {
    const char = withoutLineComments[i]
    const nextChar = withoutLineComments[i + 1]

    if (char === "'" && !inDoubleQuote) {
      current += char
      if (inSingleQuote && nextChar === "'") {
        current += nextChar
        i += 1
      } else {
        inSingleQuote = !inSingleQuote
      }
      continue
    }

    if (char === '"' && !inSingleQuote) {
      inDoubleQuote = !inDoubleQuote
      current += char
      continue
    }

    if (char === ';' && !inSingleQuote && !inDoubleQuote) {
      const statement = current.trim()
      if (statement) {
        statements.push(statement)
      }
      current = ''
      continue
    }

    current += char
  }

  const trailing = current.trim()
  if (trailing) {
    statements.push(trailing)
  }

  return statements
}

function extractPgErrorCode(error) {
  const directCode = error?.meta?.code
  if (typeof directCode === 'string' && directCode.length === 5) {
    return directCode
  }

  const message = error instanceof Error ? error.message : String(error)
  const match = message.match(/\b[0-9A-Z]{5}\b/)
  return match ? match[0] : null
}

async function ensurePackagedDatabaseSchema() {
  if (!app.isPackaged) {
    return
  }

  const bootstrapPath = join(process.resourcesPath, 'db', 'schema-bootstrap.sql')
  if (!existsSync(bootstrapPath)) {
    throw new Error(`Missing bootstrap SQL: ${bootstrapPath}`)
  }

  const sql = readFileSync(bootstrapPath, 'utf8')
  const statements = splitSqlStatements(sql)
  if (statements.length === 0) {
    return
  }

  for (const statement of statements) {
    try {
      await prisma.$executeRawUnsafe(statement)
    } catch (error) {
      const pgCode = extractPgErrorCode(error)
      if (pgCode && IDEMPOTENT_SCHEMA_ERROR_CODES.has(pgCode)) {
        continue
      }

      const details = error instanceof Error ? error.message : String(error)
      throw new Error(`Schema bootstrap failed: ${details}`)
    }
  }
}

function isSchemaMissingError(error) {
  const code = error?.code || extractPgErrorCode(error)
  if (code === 'P2021' || code === 'P2022' || code === '42P01') {
    return true
  }

  const message = error instanceof Error ? error.message : String(error)
  const normalized = message.toLowerCase()
  return normalized.includes('table') && normalized.includes('does not exist')
}

async function getMissingRequiredTables() {
  const quotedTableList = REQUIRED_TABLES.map(
    (tableName) => `'${tableName.replace(/'/g, "''")}'`
  ).join(', ')
  const rows = await prisma.$queryRawUnsafe(`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name IN (${quotedTableList})
  `)

  const existing = new Set(rows.map((row) => row.table_name))
  return REQUIRED_TABLES.filter((tableName) => !existing.has(tableName))
}

async function ensureRequiredDbStructures() {
  if (!app.isPackaged) {
    return
  }

  const missingBefore = await getMissingRequiredTables()
  if (missingBefore.length === 0) {
    return
  }

  await ensurePackagedDatabaseSchema()

  const missingAfter = await getMissingRequiredTables()
  if (missingAfter.length > 0) {
    throw new Error(`Database schema is incomplete. Missing tables: ${missingAfter.join(', ')}`)
  }
}

function escapeHtml(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function extractDatabaseUrl(envContent) {
  for (const line of envContent.split(/\r?\n/)) {
    const match = line.match(/^\s*DATABASE_URL\s*=\s*(.*)\s*$/)
    if (!match) continue

    const raw = match[1].trim()
    if ((raw.startsWith('"') && raw.endsWith('"')) || (raw.startsWith("'") && raw.endsWith("'"))) {
      return raw.slice(1, -1)
    }

    return raw
  }

  return ''
}

function buildEnvContentWithDatabaseUrl(existingEnvContent, databaseUrl) {
  const sanitizedDatabaseUrl = databaseUrl.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
  const databaseLine = `DATABASE_URL="${sanitizedDatabaseUrl}"`

  if (!existingEnvContent?.trim()) {
    return `${databaseLine}\n`
  }

  const hasDatabaseLine = /^\s*DATABASE_URL\s*=.*$/m.test(existingEnvContent)
  if (hasDatabaseLine) {
    return existingEnvContent.replace(/^\s*DATABASE_URL\s*=.*$/m, databaseLine)
  }

  const needsTrailingNewline = !existingEnvContent.endsWith('\n')
  return `${existingEnvContent}${needsTrailingNewline ? '\n' : ''}${databaseLine}\n`
}

function parseDatabaseUrlParts(databaseUrl) {
  const defaults = {
    user: 'gst',
    password: 'gst',
    server: 'localhost:5432',
    database: 'gstdb'
  }

  if (!databaseUrl?.trim()) {
    return defaults
  }

  try {
    const url = new URL(databaseUrl)
    const user = decodeURIComponent(url.username || '') || defaults.user
    const password = decodeURIComponent(url.password || '') || defaults.password
    const server = url.host || defaults.server
    const database = decodeURIComponent(url.pathname.replace(/^\//, '') || '') || defaults.database

    return { user, password, server, database }
  } catch {
    return defaults
  }
}

function buildPostgresDatabaseUrl({ user, password, server, database }) {
  const encodedUser = encodeURIComponent((user || '').trim())
  const encodedPassword = encodeURIComponent((password || '').trim())
  const normalizedServer = (server || '').trim()
  const encodedDatabase = encodeURIComponent((database || '').trim())

  return `postgresql://${encodedUser}:${encodedPassword}@${normalizedServer}/${encodedDatabase}?schema=public`
}

async function validateDatabaseConnection(databaseUrl) {
  const testPrisma = new PrismaClient({
    datasources: {
      db: { url: databaseUrl }
    }
  })

  try {
    await testPrisma.$connect()
    return { ok: true }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return { ok: false, error: message }
  } finally {
    await testPrisma.$disconnect().catch(() => {})
  }
}

async function ensureLocalDatabaseSchema() {
  if (!process.env.DATABASE_URL || app.isPackaged) {
    return
  }

  try {
    const schemaPath = join(process.cwd(), 'prisma', 'schema.prisma')

    const { stdout, stderr } = await execFileAsync(
      'node',
      [
        join(process.cwd(), 'node_modules', 'prisma', 'build', 'index.js'),
        'db',
        'push',
        '--skip-generate',
        '--schema',
        schemaPath
      ],
      {
        env: process.env,
        timeout: 60000
      }
    )

    if (stdout?.trim()) {
      console.log('[Prisma DB Push]', stdout.trim())
    }

    if (stderr?.trim()) {
      console.warn('[Prisma DB Push stderr]', stderr.trim())
    }
  } catch (error) {
    const details = error instanceof Error ? error.message : String(error)
    console.error('[Prisma DB Push failed]', details)
  }
}

async function promptForDatabaseConfig(initialConfig, destinationLabel) {
  return new Promise((resolve) => {
    let settled = false
    let validating = false

    const done = (value) => {
      if (settled) return
      settled = true
      ipcMain.removeListener('database-url:submit', onSubmit)
      ipcMain.removeListener('database-url:cancel', onCancel)
      resolve(value)
    }

    const onSubmit = async (_event, value) => {
      if (validating) {
        return
      }

      if (!value || typeof value !== 'object') {
        if (!promptWindow.isDestroyed()) {
          promptWindow.webContents.send(
            'database-url:validation-error',
            'Please provide valid database details.'
          )
        }
        return
      }

      validating = true
      if (!promptWindow.isDestroyed()) {
        promptWindow.webContents.send('database-url:validation-state', {
          validating: true,
          message: 'Validating database connection...'
        })
      }

      const databaseUrl = buildPostgresDatabaseUrl(value)
      const validation = await validateDatabaseConnection(databaseUrl)
      validating = false

      if (!validation.ok) {
        if (!promptWindow.isDestroyed()) {
          promptWindow.webContents.send('database-url:validation-state', {
            validating: false,
            message: validation.error || 'Unable to connect to database.'
          })
        }
        return
      }

      done(value)
      if (!promptWindow.isDestroyed()) promptWindow.close()
    }

    const onCancel = () => {
      done(null)
      if (!promptWindow.isDestroyed()) promptWindow.close()
    }

    ipcMain.on('database-url:submit', onSubmit)
    ipcMain.on('database-url:cancel', onCancel)

    const promptWindow = new BrowserWindow({
      width: 760,
      height: 460,
      show: false,
      autoHideMenuBar: true,
      resizable: false,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      modal: true,
      webPreferences: {
        nodeIntegration: true,
        contextIsolation: false
      }
    })

    promptWindow.on('closed', () => {
      done(null)
    })

    const initialUser = escapeHtml(initialConfig?.user || '')
    const initialPassword = escapeHtml(initialConfig?.password || '')
    const initialServer = escapeHtml(initialConfig?.server || '')
    const initialDatabase = escapeHtml(initialConfig?.database || '')
    const escapedDestinationLabel = escapeHtml(destinationLabel || '.env')
    const html = `<!doctype html>
<html>
<head>
  <meta charset="UTF-8" />
  <title>Database Setup</title>
  <style>
    body { font-family: Segoe UI, sans-serif; margin: 0; background: #f5f7fb; color: #1b1f24; }
    .wrap { padding: 20px 20px 16px; box-sizing: border-box; min-height: 100vh; display: flex; flex-direction: column; }
    h2 { margin: 0 0 8px; font-size: 20px; }
    .intro { margin: 0 0 12px; color: #4b5563; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 12px; }
    .field { display: flex; flex-direction: column; }
    .field-full { grid-column: 1 / -1; }
    label { margin: 0 0 6px; font-size: 12px; color: #475569; font-weight: 600; }
    input { width: 100%; box-sizing: border-box; padding: 10px 12px; font-size: 14px; border: 1px solid #cbd5e1; border-radius: 8px; }
    input:focus { outline: none; border-color: #2563eb; box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.16); }
    .hint { margin-top: 8px; font-size: 12px; color: #64748b; }
    .error { margin-top: 8px; font-size: 12px; color: #b91c1c; min-height: 16px; }
    .actions { margin-top: 12px; padding-top: 10px; border-top: 1px solid #e2e8f0; display: flex; justify-content: flex-end; gap: 8px; }
    button { border: 0; border-radius: 8px; padding: 9px 14px; font-size: 14px; cursor: pointer; }
    .cancel { background: #e2e8f0; color: #111827; }
    .save { background: #2563eb; color: white; }
  </style>
</head>
<body>
  <div class="wrap">
    <h2>First Launch Database Setup</h2>
    <p class="intro">Enter PostgreSQL connection details. The app will generate DATABASE_URL automatically.</p>
    <div class="grid">
      <div class="field">
        <label for="dbUser">DB User</label>
        <input id="dbUser" value="${initialUser}" placeholder="gst" autofocus />
      </div>
      <div class="field">
        <label for="dbPassword">DB Password</label>
        <input id="dbPassword" type="password" value="${initialPassword}" placeholder="gst" />
      </div>
      <div class="field field-full">
        <label for="dbServer">DB Server</label>
        <input id="dbServer" value="${initialServer}" placeholder="localhost:5432" />
      </div>
      <div class="field field-full">
        <label for="dbName">DB Name</label>
        <input id="dbName" value="${initialDatabase}" placeholder="gstdb" />
      </div>
    </div>
    <div class="hint">This value will be stored at ${escapedDestinationLabel}</div>
    <div class="error" id="errorMsg"></div>
    <div class="actions">
      <button class="cancel" id="cancelBtn">Cancel</button>
      <button class="save" id="saveBtn">Save</button>
    </div>
  </div>
  <script>
    const { ipcRenderer } = require('electron')
    const dbUser = document.getElementById('dbUser')
    const dbPassword = document.getElementById('dbPassword')
    const dbServer = document.getElementById('dbServer')
    const dbName = document.getElementById('dbName')
    const errorMsg = document.getElementById('errorMsg')

    const saveBtn = document.getElementById('saveBtn')

    const validate = () => {
      if (!dbUser.value.trim()) return 'DB User is required.'
      if (!dbPassword.value.trim()) return 'DB Password is required.'
      if (!dbServer.value.trim()) return 'DB Server is required.'
      if (!dbName.value.trim()) return 'DB Name is required.'
      return ''
    }

    const save = () => {
      const error = validate()
      if (error) {
        errorMsg.textContent = error
        return
      }

      errorMsg.textContent = ''
      ipcRenderer.send('database-url:submit', {
        user: dbUser.value.trim(),
        password: dbPassword.value.trim(),
        server: dbServer.value.trim(),
        database: dbName.value.trim()
      })
    }

    const cancel = () => ipcRenderer.send('database-url:cancel')

    saveBtn.addEventListener('click', save)
    document.getElementById('cancelBtn').addEventListener('click', cancel)

    ipcRenderer.on('database-url:validation-state', (_event, payload) => {
      const validating = Boolean(payload?.validating)
      saveBtn.disabled = validating
      saveBtn.textContent = validating ? 'Checking...' : 'Save'
      errorMsg.textContent = payload?.message || ''
    })

    ipcRenderer.on('database-url:validation-error', (_event, message) => {
      saveBtn.disabled = false
      saveBtn.textContent = 'Save'
      errorMsg.textContent = message || 'Please provide valid database details.'
    })

    const inputs = [dbUser, dbPassword, dbServer, dbName]
    inputs.forEach((input) => input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') save()
      if (event.key === 'Escape') cancel()
    }))
  </script>
</body>
</html>`

    promptWindow.once('ready-to-show', () => promptWindow.show())
    promptWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`)
  })
}

async function ensurePrimaryEnvFile() {
  const primaryEnvPath = app.isPackaged
    ? join(app.getPath('userData'), '.env')
    : join(process.cwd(), '.env')

  if (existsSync(primaryEnvPath)) {
    return true
  }

  const templatePath = app.isPackaged
    ? join(process.resourcesPath, 'env', 'env.template')
    : join(process.cwd(), 'env.template')
  const templateContent = existsSync(templatePath)
    ? readFileSync(templatePath, 'utf8')
    : 'DATABASE_URL=""\n'

  const templateDatabaseUrl = extractDatabaseUrl(templateContent)
  const parsedInitialConfig = parseDatabaseUrlParts(templateDatabaseUrl)
  const enteredDatabaseConfig = await promptForDatabaseConfig(parsedInitialConfig, primaryEnvPath)

  if (!enteredDatabaseConfig) {
    app.quit()
    return false
  }

  const enteredDatabaseUrl = buildPostgresDatabaseUrl(enteredDatabaseConfig)
  const envContent = buildEnvContentWithDatabaseUrl(templateContent, enteredDatabaseUrl)
  mkdirSync(dirname(primaryEnvPath), { recursive: true })
  writeFileSync(primaryEnvPath, envContent, 'utf8')
  return true
}

async function loadDatabaseUrlFromEnvFiles() {
  if (process.env.DATABASE_URL) {
    return true
  }

  const candidateEnvPaths = []

  if (app.isPackaged) {
    const ensured = await ensurePrimaryEnvFile()
    if (!ensured) {
      return false
    }

    const userEnvPath = join(app.getPath('userData'), '.env')
    candidateEnvPaths.push(userEnvPath)
    candidateEnvPaths.push(join(process.resourcesPath, '.env'))
  } else {
    const ensured = await ensurePrimaryEnvFile()
    if (!ensured) {
      return false
    }

    candidateEnvPaths.push(join(process.cwd(), '.env'))
    candidateEnvPaths.push(join(app.getAppPath(), '.env'))
  }

  for (const envPath of candidateEnvPaths) {
    if (!existsSync(envPath)) {
      continue
    }

    dotenv.config({ path: envPath, override: false })

    if (process.env.DATABASE_URL) {
      return true
    }
  }

  return true
}

// ------------- WINDOW CREATION -------------

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 900,
    height: 670,
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  // Fix CSP to allow local API only
  mainWindow.webContents.session.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [
          "default-src 'self'; connect-src 'self' http://localhost:3001 http://localhost:*; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:"
        ]
      }
    })
  })

  const forceShowTimer = setTimeout(() => {
    if (!mainWindow.isDestroyed() && !mainWindow.isVisible()) {
      mainWindow.show()
    }
  }, 2500)

  mainWindow.on('ready-to-show', () => {
    clearTimeout(forceShowTimer)
    mainWindow.show()
  })

  // -------- CLOSE BUTTON WARNING POPUP --------
  mainWindow.on('close', (event) => {
    if (isQuitting) return

    event.preventDefault()

    dialog
      .showMessageBox(mainWindow, {
        type: 'warning',
        title: 'Confirm Close',
        message: 'Are you sure you want to close the application?',
        detail: 'Any unsaved changes may be lost.',
        buttons: ['Yes, Close', 'Cancel'],
        defaultId: 1,
        cancelId: 1,
        noLink: true
      })
      .then(({ response }) => {
        if (response === 0) {
          isQuitting = true
          mainWindow.destroy()
        }
      })
  })
  // --------------------------------------------

  mainWindow.on('closed', () => {
    clearTimeout(forceShowTimer)
    mainWindow = null
  })

  mainWindow.on('unresponsive', () => {
    console.warn('[Main Window] Renderer became unresponsive')
  })

  mainWindow.webContents.on('render-process-gone', (_event, details) => {
    console.error('[Main Window] Render process gone:', details)
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  const devServerUrl = process.env['ELECTRON_RENDERER_URL']
  let retriedDevLoad = false

  mainWindow.webContents.on(
    'did-fail-load',
    (_event, errorCode, errorDescription, validatedURL) => {
      clearTimeout(forceShowTimer)

      if (!mainWindow.isDestroyed() && !mainWindow.isVisible()) {
        mainWindow.show()
      }

      if (!is.dev) {
        dialog.showErrorBox(
          'UI failed to load',
          `The application UI failed to load.\n\nError: ${errorDescription} (${errorCode})\nURL: ${validatedURL || 'N/A'}`
        )
      }

      if (is.dev && devServerUrl && !retriedDevLoad) {
        retriedDevLoad = true
        setTimeout(() => {
          if (!mainWindow.isDestroyed()) {
            mainWindow.loadURL(devServerUrl).catch((err) => {
              console.error('[Retry Load] Failed:', err)
            })
          }
        }, 1000)
      }
    }
  )

  if (is.dev && devServerUrl) {
    mainWindow.loadURL(devServerUrl).catch((err) => {
      console.error('[Initial Load] Failed:', err)
    })
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html')).catch((err) => {
      console.error('[Load File] Failed:', err)
    })
  }
}

app.whenReady().then(async () => {
  electronApp.setAppUserModelId('com.electron')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  ipcMain.on('ping', () => console.log('pong'))

  const envReady = await loadDatabaseUrlFromEnvFiles()
  if (!envReady) {
    return
  }

  if (!process.env.DATABASE_URL) {
    const expectedPath = join(app.getPath('userData'), '.env')
    dialog.showErrorBox(
      'Database configuration missing',
      `DATABASE_URL is not set. Create ${expectedPath} with a valid DATABASE_URL entry and restart the app.`
    )
    app.quit()
    return
  }

  try {
    const dbModule = await import('./database/client.js')
    prisma = dbModule.default

    //  FIX: Import and start server BEFORE creating window
    const apiServerModule = await import('./api/server.js')
    startServer = apiServerModule.startServer
    stopServer = apiServerModule.stopServer

    await ensureLocalDatabaseSchema()
    await prisma.$connect()
    await ensureRequiredDbStructures()

    //  CRITICAL: Start Express server and WAIT for it
    console.log('[Server] Starting Express API server...')
    serverInstance = await startServer()
    console.log('[Server] Express API server started successfully on port 3001')

  } catch (err) {
    const message = isSchemaMissingError(err)
      ? 'Database structure is missing or incomplete.\n\nThe app attempted an automatic repair, but could not finish it.\n\nPlease verify the database user has CREATE/ALTER privileges and relaunch the app.'
      : String(err)

    dialog.showErrorBox('Database initialization failed, or, Server start-up failure', message)
    isBootstrapping = false
    app.quit()
    return
  }

  //  Only create window AFTER server is confirmed running
  createWindow()
  isBootstrapping = false

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (isBootstrapping) {
    return
  }

  if (is.dev || process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('will-quit', () => {
  if (is.dev) {
    process.exit(0)
  }
})

app.on('before-quit', async () => {
  isQuitting = true
  try {
    if (stopServer) {
      console.log('[Server] Stopping Express API server...')
      await stopServer()
      console.log('[Server] Express API server stopped')
    }
    if (prisma) {
      console.log('[Prisma] Disconnecting...')
      await prisma.$disconnect()
      console.log('[Prisma] Disconnected')
    }
  } catch (err) {
    console.error('[Shutdown] Error:', err)
  }
})
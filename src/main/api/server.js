// // src/main/api/server.js

// import express from 'express'
// import cors from 'cors'
// import { pathToFileURL } from 'url'
// import { errorHandler } from './middleware/errorHandler.js'
// import companyRoutes from './routes/company.routes.js'
// import itemGroupRoutes from './routes/itemGroup.routes.js'
// import itemRoutes from './routes/item.routes.js'
// import ledgerGroupRoutes from './routes/ledgerGroup.routes.js'
// import ledgerRoutes from './routes/ledger.routes.js'
// import purchaseRoutes from './routes/purchase.routes.js'
// import settingsRoutes from './routes/settings.routes.js'

// const app = express()
// const PORT = process.env.API_PORT || 3001

// app.use(
//   cors({
//     origin: ['http://localhost:5173', 'http://localhost:4173', 'file://'],
//     methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
//     allowedHeaders: ['Content-Type', 'Authorization']
//   })
// )

// app.use(express.json({ limit: '50mb' }))
// app.use(express.urlencoded({ extended: true, limit: '50mb' }))

// // Health check
// app.get('/api/health', (req, res) => {
//   res.json({ success: true, message: 'API is running.' })
// })

// // Routes
// app.use('/api/companies', companyRoutes)
// app.use('/api/item-groups', itemGroupRoutes)
// app.use('/api/items', itemRoutes)
// app.use('/api/ledger-groups', ledgerGroupRoutes)
// app.use('/api/ledgers', ledgerRoutes)
// app.use('/api/purchases', purchaseRoutes)
// app.use('/api/settings', settingsRoutes)

// // Error Handler (must be last)
// app.use(errorHandler)

// let serverInstance = null

// export const startServer = () => {
//   return new Promise((resolve, reject) => {
//     serverInstance = app.listen(PORT, () => {
//       resolve(serverInstance)
//     })
//     serverInstance.on('error', reject)
//   })
// }

// export const stopServer = () => {
//   return new Promise((resolve) => {
//     if (serverInstance) {
//       serverInstance.close(() => {
//         resolve()
//       })
//     } else {
//       resolve()
//     }
//   })
// }

// export default app

// const isExecutedDirectly = process.argv[1]
//   ? import.meta.url === pathToFileURL(process.argv[1]).href
//   : false

// if (isExecutedDirectly) {
//   startServer().catch((error) => {
//     process.exit(1)
//   })

//   const shutdown = async () => {
//     await stopServer()
//     process.exit(0)
//   }

//   process.on('SIGINT', shutdown)
//   process.on('SIGTERM', shutdown)
// }



// import express from 'express'
// import cors from 'cors'
// import { pathToFileURL } from 'url'
// import { errorHandler } from './middleware/errorHandler.js'
// import companyRoutes    from './routes/company.routes.js'
// import itemGroupRoutes  from './routes/itemGroup.routes.js'
// import itemRoutes       from './routes/item.routes.js'
// import ledgerGroupRoutes from './routes/ledgerGroup.routes.js'
// import ledgerRoutes     from './routes/ledger.routes.js'
// import purchaseRoutes   from './routes/purchase.routes.js'
// import salesRoutes      from './routes/sales.routes.js'
// import settingsRoutes   from './routes/settings.routes.js'

// const app  = express()
// const PORT = process.env.API_PORT || 3001

// app.use(
//   cors({
//     origin: ['http://localhost:5173', 'http://localhost:4173', 'file://'],
//     methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
//     allowedHeaders: ['Content-Type', 'Authorization'],
//   })
// )

// app.use(express.json({ limit: '50mb' }))
// app.use(express.urlencoded({ extended: true, limit: '50mb' }))

// app.get('/api/health', (req, res) => {
//   res.json({ success: true, message: 'API is running.' })
// })

// app.use('/api/companies',     companyRoutes)
// app.use('/api/item-groups',   itemGroupRoutes)
// app.use('/api/items',         itemRoutes)
// app.use('/api/ledger-groups', ledgerGroupRoutes)
// app.use('/api/ledgers',       ledgerRoutes)
// app.use('/api/purchases',     purchaseRoutes)
// app.use('/api/sales',         salesRoutes)
// app.use('/api/settings',      settingsRoutes)

// app.use(errorHandler)

// let serverInstance = null

// export const startServer = () => {
//   return new Promise((resolve, reject) => {
//     serverInstance = app.listen(PORT, () => { resolve(serverInstance) })
//     serverInstance.on('error', reject)
//   })
// }

// export const stopServer = () => {
//   return new Promise((resolve) => {
//     if (serverInstance) serverInstance.close(() => resolve())
//     else resolve()
//   })
// }

// export default app

// const isExecutedDirectly = process.argv[1]
//   ? import.meta.url === pathToFileURL(process.argv[1]).href
//   : false

// if (isExecutedDirectly) {
//   startServer().catch(() => process.exit(1))
//   const shutdown = async () => { await stopServer(); process.exit(0) }
//   process.on('SIGINT',  shutdown)
//   process.on('SIGTERM', shutdown)
// }


// import express from 'express'
// import cors from 'cors'
// import { pathToFileURL } from 'url'
// import { errorHandler } from './middleware/errorHandler.js'
// import companyRoutes     from './routes/company.routes.js'
// import itemGroupRoutes   from './routes/itemGroup.routes.js'
// import itemRoutes        from './routes/item.routes.js'
// import ledgerGroupRoutes from './routes/ledgerGroup.routes.js'
// import ledgerRoutes      from './routes/ledger.routes.js'
// import purchaseRoutes    from './routes/purchase.routes.js'
// import salesRoutes       from './routes/sales.routes.js'
// import settingsRoutes    from './routes/settings.routes.js'

// const app  = express()
// const PORT = process.env.API_PORT || 3001

// app.use(
//   cors({
//     origin: ['http://localhost:5173', 'http://localhost:4173', 'file://'],
//     methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
//     allowedHeaders: ['Content-Type', 'Authorization'],
//   })
// )

// app.use(express.json({ limit: '50mb' }))
// app.use(express.urlencoded({ extended: true, limit: '50mb' }))

// app.get('/api/health', (req, res) => {
//   res.json({ success: true, message: 'API is running.' })
// })

// app.use('/api/companies',     companyRoutes)
// app.use('/api/item-groups',   itemGroupRoutes)
// app.use('/api/items',         itemRoutes)
// app.use('/api/ledger-groups', ledgerGroupRoutes)
// app.use('/api/ledgers',       ledgerRoutes)
// app.use('/api/purchases',     purchaseRoutes)
// app.use('/api/sales',         salesRoutes)
// app.use('/api/settings',      settingsRoutes)

// // ── 404 handler for unmatched routes ─────────────────────────────────────────
// app.use((req, res) => {
//   res.status(404).json({ success: false, error: `Route not found: ${req.method} ${req.originalUrl}` })
// })

// app.use(errorHandler)

// let serverInstance = null

// export const startServer = () => {
//   return new Promise((resolve, reject) => {
//     serverInstance = app.listen(PORT, () => {
//       console.log(`✅ Server running on http://localhost:${PORT}`)
//       console.log(`   Health: http://localhost:${PORT}/api/health`)
//       resolve(serverInstance)
//     })
//     serverInstance.on('error', (err) => {
//       if (err.code === 'EADDRINUSE') {
//         console.error(`❌ Port ${PORT} is already in use. Kill the existing process and restart.`)
//       }
//       reject(err)
//     })
//   })
// }

// export const stopServer = () => {
//   return new Promise((resolve) => {
//     if (serverInstance) serverInstance.close(() => resolve())
//     else resolve()
//   })
// }

// export default app

// const isExecutedDirectly = process.argv[1]
//   ? import.meta.url === pathToFileURL(process.argv[1]).href
//   : false

// if (isExecutedDirectly) {
//   startServer().catch(() => process.exit(1))
//   const shutdown = async () => {
//     console.log('\n🛑 Shutting down server...')
//     await stopServer()
//     process.exit(0)
//   }
//   process.on('SIGINT',  shutdown)
//   process.on('SIGTERM', shutdown)
// }



// import express from 'express'
// import cors from 'cors'
// import { pathToFileURL } from 'url'
// import { errorHandler } from './middleware/errorHandler.js'
// import companyRoutes     from './routes/company.routes.js'
// import itemGroupRoutes   from './routes/itemGroup.routes.js'
// import itemRoutes        from './routes/item.routes.js'
// import ledgerGroupRoutes from './routes/ledgerGroup.routes.js'
// import ledgerRoutes      from './routes/ledger.routes.js'
// import purchaseRoutes    from './routes/purchase.routes.js'
// import salesRoutes       from './routes/sales.routes.js'
// import settingsRoutes    from './routes/settings.routes.js'
// import paymentRoutes     from './routes/payment.routes.js'

// const app  = express()
// const PORT = process.env.API_PORT || 3001

// app.use(
//   cors({
//     origin: ['http://localhost:5173', 'http://localhost:4173', 'file://'],
//     methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
//     allowedHeaders: ['Content-Type', 'Authorization'],
//   })
// )

// app.use(express.json({ limit: '50mb' }))
// app.use(express.urlencoded({ extended: true, limit: '50mb' }))

// app.get('/api/health', (req, res) => {
//   res.json({ success: true, message: 'API is running.' })
// })

// app.use('/api/companies',     companyRoutes)
// app.use('/api/item-groups',   itemGroupRoutes)
// app.use('/api/items',         itemRoutes)
// app.use('/api/ledger-groups', ledgerGroupRoutes)
// app.use('/api/ledgers',       ledgerRoutes)
// app.use('/api/purchases',     purchaseRoutes)
// app.use('/api/sales',         salesRoutes)
// app.use('/api/settings',      settingsRoutes)
// app.use('/api/payments',      paymentRoutes)

// // ── 404 handler for unmatched routes ─────────────────────────────────────────
// app.use((req, res) => {
//   res.status(404).json({ success: false, error: `Route not found: ${req.method} ${req.originalUrl}` })
// })

// app.use(errorHandler)

// let serverInstance = null

// export const startServer = () => {
//   return new Promise((resolve, reject) => {
//     serverInstance = app.listen(PORT, () => {
//       console.log(`✅ Server running on http://localhost:${PORT}`)
//       console.log(`   Health: http://localhost:${PORT}/api/health`)
//       resolve(serverInstance)
//     })
//     serverInstance.on('error', (err) => {
//       if (err.code === 'EADDRINUSE') {
//         console.error(`❌ Port ${PORT} is already in use. Kill the existing process and restart.`)
//       }
//       reject(err)
//     })
//   })
// }

// export const stopServer = () => {
//   return new Promise((resolve) => {
//     if (serverInstance) serverInstance.close(() => resolve())
//     else resolve()
//   })
// }

// export default app

// const isExecutedDirectly = process.argv[1]
//   ? import.meta.url === pathToFileURL(process.argv[1]).href
//   : false

// if (isExecutedDirectly) {
//   startServer().catch(() => process.exit(1))
//   const shutdown = async () => {
//     console.log('\n🛑 Shutting down server...')
//     await stopServer()
//     process.exit(0)
//   }
//   process.on('SIGINT',  shutdown)
//   process.on('SIGTERM', shutdown)
// }



import cors from 'cors'
import express from 'express'
import { pathToFileURL } from 'url'
import { authMiddleware } from './middleware/authMiddleware.js'
import { errorHandler } from './middleware/errorHandler.js'
import authRoutes from './routes/auth.routes.js'
import companyRoutes from './routes/company.routes.js'
import itemRoutes from './routes/item.routes.js'
import itemGroupRoutes from './routes/itemGroup.routes.js'
import ledgerRoutes from './routes/ledger.routes.js'
import ledgerGroupRoutes from './routes/ledgerGroup.routes.js'
import paymentRoutes from './routes/payment.routes.js'
import purchaseRoutes from './routes/purchase.routes.js'
import receiptRoutes from './routes/receipt.routes.js'
import salesRoutes from './routes/sales.routes.js'
import settingsRoutes from './routes/settings.routes.js'
import unitRoutes from './routes/unit.routes.js'
import expenseRoutes from './routes/expense.routes.js'
import stockRoutes from './routes/stock.routes.js'
import rulepackRoutes from './routes/rulepack.routes.js'
import analyticsRoutes from './routes/analytics.routes.js'

const app  = express()
const PORT = process.env.API_PORT || 3001

app.use(
  cors({
    origin: (origin, callback) => callback(null, true),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
)

app.use(express.json({ limit: '50mb' }))
app.use(express.urlencoded({ extended: true, limit: '50mb' }))

app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'API is running.' })
})

// Public routes (no authentication required)
app.use('/api/auth',          authRoutes)

// Protected routes (require authentication)
app.use('/api/companies',     authMiddleware, companyRoutes)
app.use('/api/item-groups',   authMiddleware, itemGroupRoutes)
app.use('/api/items',         authMiddleware, itemRoutes)
app.use('/api/units',         authMiddleware, unitRoutes)
app.use('/api/ledger-groups', authMiddleware, ledgerGroupRoutes)
app.use('/api/ledgers',       authMiddleware, ledgerRoutes)
app.use('/api/purchases',     authMiddleware, purchaseRoutes)
app.use('/api/sales',         authMiddleware, salesRoutes)
app.use('/api/expenses',      authMiddleware, expenseRoutes)
app.use('/api/stock',         authMiddleware, stockRoutes)
app.use('/api/settings',      authMiddleware, settingsRoutes)
app.use('/api/payments',      authMiddleware, paymentRoutes)
app.use('/api/receipts',      authMiddleware, receiptRoutes)
app.use('/api/rulepack',      authMiddleware, rulepackRoutes)
app.use('/api/analytics',     authMiddleware, analyticsRoutes)

// ── 404 handler for unmatched routes ─────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, error: `Route not found: ${req.method} ${req.originalUrl}` })
})

app.use(errorHandler)

let serverInstance = null

export const startServer = () => {
  return new Promise((resolve, reject) => {
    serverInstance = app.listen(PORT, () => {
      console.log(`✅ Server running on http://localhost:${PORT}`)
      console.log(`   Health: http://localhost:${PORT}/api/health`)
      resolve(serverInstance)
    })
    serverInstance.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`❌ Port ${PORT} is already in use. Kill the existing process and restart.`)
      }
      reject(err)
    })
  })
}

export const stopServer = () => {
  return new Promise((resolve) => {
    if (serverInstance) serverInstance.close(() => resolve())
    else resolve()
  })
}

export default app

const isExecutedDirectly = process.argv[1]
  ? import.meta.url === pathToFileURL(process.argv[1]).href
  : false

if (isExecutedDirectly) {
  startServer().catch(() => process.exit(1))
  const shutdown = async () => {
    console.log('\n🛑 Shutting down server...')
    await stopServer()
    process.exit(0)
  }
  process.on('SIGINT',  shutdown)
  process.on('SIGTERM', shutdown)
}

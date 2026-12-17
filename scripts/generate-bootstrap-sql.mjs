import { execFileSync } from 'child_process'
import { mkdirSync, writeFileSync } from 'fs'
import { dirname, join, resolve } from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)
const projectRoot = resolve(__dirname, '..')

const prismaCliPath = join(projectRoot, 'node_modules', 'prisma', 'build', 'index.js')
const schemaPath = join(projectRoot, 'prisma', 'schema.prisma')
const outputPath = join(projectRoot, 'resources', 'db', 'schema-bootstrap.sql')

function makeSqlIdempotent(sql) {
  return sql
    .replace(/CREATE TABLE\s+"([^"]+)"/g, 'CREATE TABLE IF NOT EXISTS "$1"')
    .replace(/CREATE UNIQUE INDEX\s+"([^"]+)"\s+ON/g, 'CREATE UNIQUE INDEX IF NOT EXISTS "$1" ON')
    .replace(/CREATE INDEX\s+"([^"]+)"\s+ON/g, 'CREATE INDEX IF NOT EXISTS "$1" ON')
    .replace(
      /ALTER TABLE\s+"([^"]+)"\s+ADD COLUMN\s+"([^"]+)"/g,
      'ALTER TABLE "$1" ADD COLUMN IF NOT EXISTS "$2"'
    )
}

function generateBootstrapSql() {
  const stdout = execFileSync(
    'node',
    [
      prismaCliPath,
      'migrate',
      'diff',
      '--from-empty',
      '--to-schema-datamodel',
      schemaPath,
      '--script'
    ],
    {
      cwd: projectRoot,
      stdio: ['ignore', 'pipe', 'pipe'],
      encoding: 'utf8'
    }
  )

  const idempotentSql = makeSqlIdempotent(stdout).trim()
  const header = [
    '-- Auto-generated file. Do not edit manually.',
    '-- Regenerate with: npm run db:bootstrap:generate',
    ''
  ].join('\n')

  mkdirSync(dirname(outputPath), { recursive: true })
  writeFileSync(outputPath, `${header}${idempotentSql}\n`, 'utf8')
  console.log(`Generated bootstrap SQL: ${outputPath}`)
}

generateBootstrapSql()

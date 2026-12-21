import 'dotenv/config'
import { appendFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { createDataSource } from '../src/index'

import type { DataSource } from 'typeorm'

const MIGRATIONS_DIR = path.join(import.meta.dirname, '../src/migrations')

const literal = (sql: string) => `\`${sql.replaceAll('\\', '\\\\').replaceAll('`', '\\`')}\``

/**
 * Migration runner.
 *
 *   run              apply pending migrations
 *   generate <Name>  write a migration from the entity/database diff
 *   revert  undo the latest migration
 *   reset   drop everything, then apply all migrations (development only)
 *   check   fail when the entities and the database schema have drifted apart
 */
async function generate(dataSource: DataSource, name: string | undefined) {
  if (!name || !/^[A-Z][A-Za-z0-9]*$/.test(name)) {
    throw new Error('Usage: db:migrate:generate <PascalCaseName>')
  }
  const { upQueries, downQueries } = await dataSource.driver.createSchemaBuilder().log()
  if (upQueries.length === 0) {
    console.log('No schema changes; nothing to generate')
    return
  }
  const timestamp = Date.now()
  const className = `${name}${timestamp}`
  const fileName = `${timestamp}-${name.replaceAll(/(?<!^)([A-Z])/g, '-$1').toLowerCase()}`
  const statements = (queries: { query: string }[]) =>
    queries.map(({ query }) => `    await queryRunner.query(${literal(query)})`).join('\n')

  await writeFile(
    path.join(MIGRATIONS_DIR, `${fileName}.ts`),
    `import type { MigrationInterface, QueryRunner } from 'typeorm'

export class ${className} implements MigrationInterface {
  name = '${className}'

  async up(queryRunner: QueryRunner): Promise<void> {
${statements(upQueries)}
  }

  async down(queryRunner: QueryRunner): Promise<void> {
${statements(downQueries.toReversed())}
  }
}
`,
  )
  await appendFile(
    path.join(MIGRATIONS_DIR, 'index.ts'),
    `\nimport { ${className} } from './${fileName}'\nmigrations.push(${className})\n`,
  )
  console.log(`Wrote src/migrations/${fileName}.ts and registered it in src/migrations/index.ts`)
}

async function main() {
  const command = process.argv[2] ?? 'run'
  if (!process.env.DATABASE_URL) {
    throw new Error(
      'DATABASE_URL is not set; refusing to fall back to the default PostgreSQL connection',
    )
  }
  const dataSource = await createDataSource().initialize()

  try {
    switch (command) {
      case 'run': {
        const applied = await dataSource.runMigrations({ transaction: 'all' })
        console.log(
          applied.length > 0
            ? `Applied: ${applied.map((migration) => migration.name).join(', ')}`
            : 'No pending migrations',
        )
        break
      }
      case 'generate': {
        await generate(dataSource, process.argv[3])
        break
      }
      case 'revert': {
        await dataSource.undoLastMigration({ transaction: 'all' })
        console.log('Reverted the latest migration')
        break
      }
      case 'reset': {
        if (process.env.NODE_ENV === 'production') {
          throw new Error('Refusing to reset a production database')
        }
        await dataSource.dropDatabase()
        const applied = await dataSource.runMigrations({ transaction: 'all' })
        console.log(`Database reset; applied ${applied.length} migration(s)`)
        break
      }
      case 'check': {
        const { upQueries } = await dataSource.driver.createSchemaBuilder().log()
        if (upQueries.length > 0) {
          for (const { query } of upQueries) console.error(query)
          throw new Error(`Schema drift: ${upQueries.length} statement(s) pending`)
        }
        console.log('Entities match the database schema')
        break
      }
      default: {
        throw new Error(`Unknown command: ${command}`)
      }
    }
  } finally {
    await dataSource.destroy()
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})

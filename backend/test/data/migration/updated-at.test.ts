import path, { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promises as fs } from 'fs'
import { sql } from 'kysely'
import { FileMigrationProvider, Migrator } from 'kysely/migration'
import {
  suite,
  test,
  before,
  beforeEach,
  after,
  afterEach,
} from '../../test.js'

import { TestContext } from '../test-context.js'
import { invalidateSchema } from '../test-helpers.js'
import type { Transaction } from '../../../src/data/database.js'
import { assertDeepEqual } from '../../assert.js'

const directory = dirname(fileURLToPath(import.meta.url))

const beforeUpdatedAt = '2026_12_25_18_10_55_add_storage_added_at'
const updatedAt = '2026_12_25_18_41_09_add_updated_at'

const tables = [
  'beer',
  'brewery',
  'container',
  'location',
  'review',
  'storage',
  'style',
]

suite('updated at migration', () => {
  const ctx = new TestContext()

  before(ctx.before)
  beforeEach(ctx.beforeEach)

  after(ctx.after)
  // This test leaves the schema migrated away from the latest version, so
  // the next test file has to build a new database.
  after(invalidateSchema)
  afterEach(ctx.afterEach)

  function createMigrator(): Migrator {
    return new Migrator({
      db: ctx.db.getDb(),
      provider: new FileMigrationProvider({
        fs,
        path,
        migrationFolder: path.join(directory, '../../../src/data/migrations'),
      }),
    })
  }

  test('rows from before were last updated when they were created', async () => {
    const migrator = createMigrator()
    await migrator.migrateTo(beforeUpdatedAt)
    // Rows created before the migration, at a time other than now.
    const createdAt = new Date('2025-06-14T16:20:00.000Z')
    await ctx.db.executeReadWriteTransaction(async (trx: Transaction) => {
      const db = trx.trx()
      const beer = await sql<{ beer_id: string }>`
        INSERT INTO beer (name, created_at) VALUES ('Severin', ${createdAt})
        RETURNING beer_id`.execute(db)
      const container = await sql<{ container_id: string }>`
        INSERT INTO container (type, size, created_at)
        VALUES ('bottle', '0.33', ${createdAt})
        RETURNING container_id`.execute(db)
      const beerId = beer.rows[0].beer_id
      const containerId = container.rows[0].container_id
      await sql`
        INSERT INTO brewery (name, created_at)
        VALUES ('Koskipanimo', ${createdAt})`.execute(db)
      await sql`
        INSERT INTO style (name, created_at)
        VALUES ('IPA', ${createdAt})`.execute(db)
      await sql`
        INSERT INTO location (name, created_at)
        VALUES ('Oluthuone Panimomestari', ${createdAt})`.execute(db)
      await sql`
        INSERT INTO review (beer, container, additional_info, rating, smell,
          taste, time, created_at)
        VALUES (${beerId}, ${containerId}, '', 8, 'Hops', 'Bitter',
          ${createdAt}, ${createdAt})`.execute(db)
      await sql`
        INSERT INTO storage (beer, container, best_before, created_at)
        VALUES (${beerId}, ${containerId}, '2026-06-01', ${createdAt})`.execute(
        db,
      )
    })

    await migrator.migrateTo(updatedAt)
    for (const table of tables) {
      /* eslint-disable-next-line no-await-in-loop --
       * One table at a time, so that a failure names its table.
       */
      const rows = await sql<{ updated_at: Date }>`
        SELECT updated_at FROM ${sql.id(table)}`.execute(ctx.db.getDb())
      assertDeepEqual(
        { table, rows: rows.rows },
        { table, rows: [{ updated_at: createdAt }] },
      )
    }

    await migrator.migrateTo(beforeUpdatedAt)
    const columns = await sql<{ table_name: string }>`
      SELECT table_name FROM information_schema.columns
      WHERE table_schema = 'public' AND column_name = 'updated_at'`.execute(
      ctx.db.getDb(),
    )
    assertDeepEqual(columns.rows, [])
    const functions = await sql<{ proname: string }>`
      SELECT proname FROM pg_proc
      WHERE proname = 'set_updated_at'`.execute(ctx.db.getDb())
    assertDeepEqual(functions.rows, [])
  })
})

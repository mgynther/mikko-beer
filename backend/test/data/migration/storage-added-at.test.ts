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
import * as beerRepository from '../../../src/data/beer/beer.repository.js'
import * as containerRepository from '../../../src/data/container/container.repository.js'
import { assertDeepEqual } from '../../assert.js'
import { buildNewBeer } from '../beer/builders.js'
import { buildNewContainer } from '../container/builders.js'

const directory = dirname(fileURLToPath(import.meta.url))

const beforeAddedAt = '2026_12_25_16_59_11_require_username'
const addedAt = '2026_12_25_18_10_55_add_storage_added_at'

suite('storage added at migration', () => {
  const ctx = new TestContext()

  before(ctx.before)
  beforeEach(ctx.beforeEach)

  after(ctx.after)
  // This test leaves the schema migrated away from the latest version, so
  // the next test file has to build a new database.
  after(invalidateSchema)
  afterEach(ctx.afterEach)

  test('a storage was added when it was created', async () => {
    const migrator = new Migrator({
      db: ctx.db.getDb(),
      provider: new FileMigrationProvider({
        fs,
        path,
        migrationFolder: path.join(directory, '../../../src/data/migrations'),
      }),
    })
    await migrator.migrateTo(beforeAddedAt)
    const createdAt = new Date('2025-06-14T16:20:00.000Z')
    const storageId = await ctx.db.executeReadWriteTransaction(async (trx) => {
      const [beer, container] = await Promise.all([
        beerRepository.insertBeer(trx, buildNewBeer()),
        containerRepository.insertContainer(trx, buildNewContainer()),
      ])
      // A storage stored before the migration, at a time other than now.
      const inserted = await sql<{ storage_id: string }>`
        INSERT INTO storage (beer, container, best_before, created_at)
        VALUES (${beer.id}, ${container.id}, '2026-06-01', ${createdAt})
        RETURNING storage_id`.execute(trx.trx())
      return inserted.rows[0].storage_id
    })

    await migrator.migrateTo(addedAt)
    const upRows = await sql<{ added_at: Date }>`
      SELECT added_at FROM storage
      WHERE storage_id = ${storageId}`.execute(ctx.db.getDb())
    assertDeepEqual(upRows.rows, [{ added_at: createdAt }])

    await migrator.migrateTo(beforeAddedAt)
    const downColumns = await sql<{ column_name: string }>`
      SELECT column_name FROM information_schema.columns
      WHERE table_name = 'storage' AND column_name = 'added_at'`.execute(
      ctx.db.getDb(),
    )
    assertDeepEqual(downColumns.rows, [])
  })
})

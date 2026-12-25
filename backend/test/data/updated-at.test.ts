import { sql } from 'kysely'
import { suite, test, before, beforeEach, after, afterEach } from '../test.js'

import { TestContext } from './test-context.js'
import type { Transaction } from '../../src/data/database.js'
import * as beerRepository from '../../src/data/beer/beer.repository.js'
import * as breweryRepository from '../../src/data/brewery/brewery.repository.js'
import * as containerRepository from '../../src/data/container/container.repository.js'
import * as locationRepository from '../../src/data/location/location.repository.js'
import * as reviewRepository from '../../src/data/review/review.repository.js'
import * as storageRepository from '../../src/data/storage/storage.repository.js'
import * as styleRepository from '../../src/data/style/style.repository.js'
import { assertDeepEqual, assertEqual } from '../assert.js'
import { buildNewBeer } from './beer/builders.js'
import { buildNewBrewery } from './brewery/builders.js'
import { buildNewContainer } from './container/builders.js'
import { buildNewLocation } from './location/builders.js'
import { buildNewReview } from './review/builders.js'
import { buildNewStyle } from './style/builders.js'

interface UpdatedTable {
  table: string
  key: string
}

const updatedTables: UpdatedTable[] = [
  { table: 'beer', key: 'beer_id' },
  { table: 'brewery', key: 'brewery_id' },
  { table: 'container', key: 'container_id' },
  { table: 'location', key: 'location_id' },
  { table: 'review', key: 'review_id' },
  { table: 'storage', key: 'storage_id' },
  { table: 'style', key: 'style_id' },
]

interface Times {
  created_at: Date
  updated_at: Date
}

suite('updated at', () => {
  const ctx = new TestContext()

  before(ctx.before)
  beforeEach(ctx.beforeEach)

  after(ctx.after)
  afterEach(ctx.afterEach)

  // A row in every table that has updated_at, keyed by table.
  async function insertRows(): Promise<Record<string, string>> {
    return await ctx.db.executeReadWriteTransaction(
      async (trx: Transaction) => {
        const beer = await beerRepository.insertBeer(
          trx,
          buildNewBeer({ name: 'Severin' }),
        )
        const brewery = await breweryRepository.insertBrewery(
          trx,
          buildNewBrewery({ name: 'Koskipanimo', country: 'FI' }),
        )
        const style = await styleRepository.insertStyle(
          trx,
          buildNewStyle({ name: 'IPA' }),
        )
        const container = await containerRepository.insertContainer(
          trx,
          buildNewContainer(),
        )
        const location = await locationRepository.insertLocation(
          trx,
          buildNewLocation(),
        )
        const review = await reviewRepository.insertReview(
          trx,
          buildNewReview({
            beer: beer.id,
            container: container.id,
            location: location.id,
          }),
        )
        const storage = await storageRepository.insertStorage(trx, {
          beer: beer.id,
          container: container.id,
          bestBefore: '2027-06-01T00:00:00.000Z',
        })
        return {
          beer: beer.id,
          brewery: brewery.id,
          container: container.id,
          location: location.id,
          review: review.id,
          storage: storage.id,
          style: style.id,
        }
      },
    )
  }

  async function readTimes(
    { table, key }: UpdatedTable,
    id: string,
  ): Promise<Times> {
    const result = await sql<Times>`
      SELECT created_at, updated_at FROM ${sql.id(table)}
      WHERE ${sql.id(key)} = ${id}`.execute(ctx.db.getDb())
    return result.rows[0]
  }

  test('only the domain tables have updated_at', async () => {
    const result = await sql<{ table_name: string }>`
      SELECT table_name FROM information_schema.columns
      WHERE table_schema = 'public' AND column_name = 'updated_at'
      ORDER BY table_name`.execute(ctx.db.getDb())
    assertDeepEqual(
      result.rows.map((row) => row.table_name),
      updatedTables.map(({ table }) => table),
    )
  })

  updatedTables.forEach((updatedTable: UpdatedTable) => {
    const { table } = updatedTable
    test(`a new ${table} was last updated when it was created`, async () => {
      const ids = await insertRows()
      const times = await readTimes(updatedTable, ids[updatedTable.table])
      assertDeepEqual(times.updated_at, times.created_at)
    })

    test(`saving a ${table} updates it even when nothing changes`, async () => {
      const ids = await insertRows()
      const id = ids[updatedTable.table]
      const inserted = await readTimes(updatedTable, id)

      await ctx.db.executeReadWriteTransaction(async (trx: Transaction) => {
        const save = sql`
          UPDATE ${sql.id(updatedTable.table)}
          SET ${sql.id(updatedTable.key)} = ${sql.id(updatedTable.key)}
          WHERE ${sql.id(updatedTable.key)} = ${id}`
        await save.execute(trx.trx())
      })

      const saved = await readTimes(updatedTable, id)
      assertDeepEqual(saved.created_at, inserted.created_at)
      assertEqual(saved.updated_at > inserted.updated_at, true)
    })
  })

  test('saving one row leaves the others as they were', async () => {
    const [severin, lager] = await ctx.db.executeReadWriteTransaction(
      async (trx: Transaction) => [
        await beerRepository.insertBeer(trx, buildNewBeer({ name: 'Severin' })),
        await beerRepository.insertBeer(trx, buildNewBeer({ name: 'Lager' })),
      ],
    )
    const beer = updatedTables[0]
    const lagerBefore = await readTimes(beer, lager.id)

    await ctx.db.executeReadWriteTransaction(async (trx: Transaction) => {
      await beerRepository.updateBeer(trx, {
        id: severin.id,
        name: 'Severin Extra',
      })
    })

    assertDeepEqual(await readTimes(beer, lager.id), lagerBefore)
  })
})

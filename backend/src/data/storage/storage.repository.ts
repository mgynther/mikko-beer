import type { SelectQueryBuilder } from 'kysely'
import { sql } from 'kysely'

import type { Database, KyselyDatabase, Transaction } from '../database.js'
import type {
  DbJoinedStorage,
  StorageRow,
  StorageTable,
} from './storage.table.js'

import type { Pagination } from '../pagination.js'
import { toRowNumbers } from '../pagination.js'
import { contains } from '../record.js'

export interface StorageRequest {
  beer: string
  bestBefore: string
  container: string
}

export interface StorageWithDate {
  id: string
  bestBefore: Date
  beer: string
  container: string
}

export async function insertStorage(
  trx: Transaction,
  storage: StorageRequest,
): Promise<StorageWithDate> {
  const insertedStorage = await trx
    .trx()
    .insertInto('storage')
    .values({
      beer: storage.beer,
      best_before: new Date(storage.bestBefore),
      container: storage.container,
    })
    .returningAll()
    .executeTakeFirstOrThrow()

  return toStorage(insertedStorage)
}

export interface Storage {
  id: string
  bestBefore: string
  beer: string
  container: string
}

export async function updateStorage(
  trx: Transaction,
  storage: Storage,
): Promise<StorageWithDate | undefined> {
  const updatedStorage = await trx
    .trx()
    .updateTable('storage')
    .set({
      best_before: new Date(storage.bestBefore),
      beer: storage.beer,
      container: storage.container,
    })
    .where('storage_id', '=', storage.id)
    .returningAll()
    .executeTakeFirst()

  if (updatedStorage === undefined) return undefined

  return toStorage(updatedStorage)
}

export interface JoinedStorage {
  id: string
  beerId: string
  beerName: string
  bestBefore: Date
  breweries: Array<{
    id: string
    name: string
    country: string | undefined
  }>
  container: {
    id: string
    type: string
    size: string
  }
  createdAt: Date
  hasReview: boolean
  styles: Array<{
    id: string
    name: string
  }>
}

export async function findStorageById(
  db: Database,
  id: string,
): Promise<JoinedStorage | undefined> {
  const storageRows = await db
    .getDb()
    .selectFrom('storage')
    .innerJoin('beer', 'storage.beer', 'beer.beer_id')
    .innerJoin('beer_brewery', 'beer.beer_id', 'beer_brewery.beer')
    .innerJoin('brewery', 'beer_brewery.brewery', 'brewery.brewery_id')
    .innerJoin('beer_style', 'beer.beer_id', 'beer_style.beer')
    .innerJoin('style', 'beer_style.style', 'style.style_id')
    .innerJoin('container', 'storage.container', 'container.container_id')
    .leftJoin('review', 'storage.beer', 'review.beer')
    .where('storage_id', '=', id)
    .select([
      'storage_id',
      'storage.created_at as created_at',
      'best_before',
      'beer.beer_id as beer_id',
      'beer.name as beer_name',
      'brewery.brewery_id as brewery_id',
      'brewery.name as brewery_name',
      'brewery.country as brewery_country',
      'container.container_id as container_id',
      'container.size as container_size',
      'container.type as container_type',
      'style.style_id as style_id',
      'style.name as style_name',
      'review.review_id as review_id',
    ])
    .execute()

  if (storageRows.length === 0) {
    return undefined
  }

  const parsed = parseBreweryStorageRows(storageRows)
  return toJoinedStorages(parsed)[0]
}

export async function deleteStorageById(
  trx: Transaction,
  id: string,
): Promise<void> {
  await trx.trx().deleteFrom('storage').where('storage_id', '=', id).execute()
}

interface StorageTableRn extends StorageTable {
  rn: number
}

// Numbered in the order the list is shown in, so that a page is a slice of
// it. The id settles ties, so that a storage is on one page only.
const listByBestBefore = sql<StorageTableRn>`(
  SELECT
    storage.*,
    ROW_NUMBER() OVER(
      ORDER BY storage.best_before ASC, beer.name ASC, storage.storage_id ASC
    ) rn
  FROM storage
  INNER JOIN beer ON storage.beer = beer.beer_id
  )`

type PossibleListColumns =
  | 'storage.storage_id'
  | 'storage.best_before'
  | 'storage.created_at'
  | 'beer.beer_id as beer_id'
  | 'beer.name as beer_name'
  | 'brewery.brewery_id as brewery_id'
  | 'brewery.name as brewery_name'
  | 'brewery.country as brewery_country'
  | 'style.style_id as style_id'
  | 'style.name as style_name'
  | 'container.container_id as container_id'
  | 'container.type as container_type'
  | 'container.size as container_size'
  | 'review.review_id as review_id'

const listColumns: PossibleListColumns[] = [
  'storage.storage_id',
  'storage.best_before',
  'storage.created_at',
  'beer.beer_id as beer_id',
  'beer.name as beer_name',
  'brewery.brewery_id as brewery_id',
  'brewery.name as brewery_name',
  'brewery.country as brewery_country',
  'style.style_id as style_id',
  'style.name as style_name',
  'container.container_id as container_id',
  'container.type as container_type',
  'container.size as container_size',
  'review.review_id as review_id',
]

export async function lockStorage(
  trx: Transaction,
  key: string,
): Promise<string | undefined> {
  const storage = await trx
    .trx()
    .selectFrom('storage')
    .where('storage_id', '=', key)
    .select('storage_id')
    .forUpdate()
    .executeTakeFirst()

  return storage?.storage_id
}

export async function listStorages(
  db: Database,
  pagination: Pagination,
): Promise<JoinedStorage[]> {
  const { start, end } = toRowNumbers(pagination)

  const storages = await db
    .getDb()
    .selectFrom(listByBestBefore.as('storage'))
    .innerJoin('beer', 'storage.beer', 'beer.beer_id')
    .innerJoin('beer_brewery', 'beer.beer_id', 'beer_brewery.beer')
    .innerJoin('brewery', 'beer_brewery.brewery', 'brewery.brewery_id')
    .innerJoin('beer_style', 'beer.beer_id', 'beer_style.beer')
    .innerJoin('style', 'beer_style.style', 'style.style_id')
    .innerJoin('container', 'storage.container', 'container.container_id')
    .leftJoin('review', 'storage.beer', 'review.beer')
    .select(listColumns)
    .where((eb) => eb.between('rn', start, end))
    .orderBy('rn', 'asc')
    .execute()

  return toJoinedStorages(parseBreweryStorageRows(storages))
}

export async function listStoragesByBeer(
  db: Database,
  beerId: string,
): Promise<JoinedStorage[]> {
  return toJoinedStorages(
    await joinStorageData(
      db.getDb().selectFrom('beer').where('beer.beer_id', '=', beerId),
    ),
  )
}

export async function listStoragesByBrewery(
  db: Database,
  breweryId: string,
): Promise<JoinedStorage[]> {
  return toJoinedStorages(
    await joinStorageData(
      db
        .getDb()
        .selectFrom('beer_brewery as querybrewery')
        .innerJoin('beer', 'querybrewery.beer', 'beer.beer_id')
        .where('querybrewery.brewery', '=', breweryId),
    ),
  )
}

export async function listStoragesByStyle(
  db: Database,
  styleId: string,
): Promise<JoinedStorage[]> {
  return toJoinedStorages(
    await joinStorageData(
      db
        .getDb()
        .selectFrom('beer_style as querystyle')
        .innerJoin('beer', 'querystyle.beer', 'beer.beer_id')
        .where('querystyle.style', '=', styleId),
    ),
  )
}

async function joinStorageData(
  query: SelectQueryBuilder<KyselyDatabase, 'beer', unknown>,
): Promise<DbJoinedStorage[]> {
  const storages = await query
    .innerJoin('storage', 'beer.beer_id', 'storage.beer')
    .innerJoin('beer_brewery', 'beer_brewery.beer', 'beer.beer_id')
    .innerJoin('brewery', 'brewery.brewery_id', 'beer_brewery.brewery')
    .innerJoin('beer_style', 'beer.beer_id', 'beer_style.beer')
    .innerJoin('container', 'container.container_id', 'storage.container')
    .innerJoin('style', 'style.style_id', 'beer_style.style')
    .leftJoin('review', 'storage.beer', 'review.beer')
    .select(listColumns)
    .orderBy('storage.best_before', 'asc')
    .orderBy('beer_name')
    .orderBy('storage.storage_id')
    .execute()

  return parseBreweryStorageRows(storages)
}

export type AnnualStorageStats = Array<{
  year: string
  count: string
}>

export async function getAnnualStorageStats(
  db: Database,
): Promise<AnnualStorageStats> {
  const results = await db
    .getDb()
    .selectFrom('storage')
    .select(({ fn }) => [
      sql<number>`extract(year from best_before)`.as('year'),
      fn.count<number>('storage.storage_id').as('count'),
    ])
    .groupBy('year')
    .orderBy('year', 'asc')
    .execute()

  return results.map((result) => ({
    year: `${result.year}`,
    count: `${result.count}`,
  }))
}

export type MonthlyStorageStats = Array<{
  year: string
  month: string
  count: string
}>

export async function getMonthlyStorageStats(
  db: Database,
): Promise<MonthlyStorageStats> {
  const results = await db
    .getDb()
    .selectFrom('storage')
    .select(({ fn }) => [
      sql<number>`extract(year from best_before)`.as('year'),
      sql<number>`extract(month from best_before)`.as('month'),
      fn.count<number>('storage.storage_id').as('count'),
    ])
    .groupBy(['year', 'month'])
    .orderBy('year', 'asc')
    .orderBy('month', 'asc')
    .execute()

  return results.map((result) => ({
    year: `${result.year}`,
    month: `${result.month}`,
    count: `${result.count}`,
  }))
}

interface InternalJoinedStorage {
  storage_id: string
  best_before: Date
  beer_id: string
  beer_name: string
  brewery_id: string
  brewery_name: string
  brewery_country: string | null
  container_id: string
  container_size: string
  container_type: string
  created_at: Date
  review_id: string | null
  style_id: string
  style_name: string
}

function parseBreweryStorageRows(
  storages: InternalJoinedStorage[],
): DbJoinedStorage[] {
  const storageMap: Record<string, DbJoinedStorage> = {}
  const storageArray: DbJoinedStorage[] = []

  storages.forEach((storage) => {
    if (contains(storageMap, storage.storage_id)) {
      const existing = storageMap[storage.storage_id]
      existing.has_review ||= storage.review_id !== null
      if (
        existing.breweries.find(
          (brewery) => brewery.brewery_id === storage.brewery_id,
        ) === undefined
      ) {
        existing.breweries.push({
          brewery_id: storage.brewery_id,
          name: storage.brewery_name,
          country: storage.brewery_country,
        })
      }
      if (
        existing.styles.find(
          (styles) => styles.style_id === storage.style_id,
        ) === undefined
      ) {
        existing.styles.push({
          style_id: storage.style_id,
          name: storage.style_name,
        })
      }
    } else {
      storageMap[storage.storage_id] = {
        ...storage,
        has_review: storage.review_id !== null,
        breweries: [
          {
            brewery_id: storage.brewery_id,
            name: storage.brewery_name,
            country: storage.brewery_country,
          },
        ],
        styles: [
          {
            style_id: storage.style_id,
            name: storage.style_name,
          },
        ],
      }
      storageArray.push(storageMap[storage.storage_id])
    }
  })

  storageArray.forEach((storage) => {
    storage.breweries.sort((a, b) => a.name.localeCompare(b.name))
    storage.styles.sort((a, b) => a.name.localeCompare(b.name))
  })

  return storageArray
}

function toStorage(storage: StorageRow): StorageWithDate {
  return {
    id: storage.storage_id,
    beer: storage.beer,
    bestBefore: storage.best_before,
    container: storage.container,
  }
}

function toJoinedStorages(storageRows: DbJoinedStorage[]): JoinedStorage[] {
  return storageRows.map((row) => ({
    id: row.storage_id,
    beerId: row.beer_id,
    beerName: row.beer_name,
    bestBefore: row.best_before,
    breweries: row.breweries.map((brewery) => ({
      id: brewery.brewery_id,
      name: brewery.name,
      country: brewery.country ?? undefined,
    })),
    container: {
      id: row.container_id,
      size: row.container_size,
      type: row.container_type,
    },
    createdAt: row.created_at,
    hasReview: row.has_review,
    styles: row.styles.map((style) => ({
      id: style.style_id,
      name: style.name,
    })),
  }))
}

import { sql } from 'kysely'

import type { Database, Transaction } from '../database.js'
import type { BreweryRow } from './brewery.table.js'

import type { Pagination } from '../pagination.js'
import type { SearchByName } from '../search.js'
import { defaultSearchMaxResults, toIlike } from '../search.js'

export interface Brewery {
  id: string
  name: string
  country: string | undefined
}

interface CreateBreweryRequest {
  name: string
  country: string | undefined
}

export async function insertBrewery(
  trx: Transaction,
  brewery: CreateBreweryRequest,
): Promise<Brewery> {
  const insertedBrewery = await trx
    .trx()
    .insertInto('brewery')
    .values({
      name: brewery.name,
      country: brewery.country,
    })
    .returningAll()
    .executeTakeFirstOrThrow()

  return rowToBrewery(insertedBrewery)
}

export async function updateBrewery(
  trx: Transaction,
  brewery: Brewery,
): Promise<Brewery | undefined> {
  const updatedBrewery = await trx
    .trx()
    .updateTable('brewery')
    .set({
      name: brewery.name,
      country: brewery.country ?? null,
    })
    .where('brewery_id', '=', brewery.id)
    .returningAll()
    .executeTakeFirst()

  if (updatedBrewery === undefined) return undefined

  return rowToBrewery(updatedBrewery)
}

export interface BreweryRelationship {
  parent: string
  child: string
}

export async function insertBreweryRelationships(
  trx: Transaction,
  relationships: BreweryRelationship[],
): Promise<void> {
  await trx
    .trx()
    .insertInto('brewery_relationship')
    .values(relationships)
    .execute()
}

export async function deleteBreweryChildRelationships(
  trx: Transaction,
  childBreweryId: string,
): Promise<void> {
  await trx
    .trx()
    .deleteFrom('brewery_relationship')
    .where('brewery_relationship.child', '=', childBreweryId)
    .execute()
}

// Holds off another lock like it and every write to the table until the
// transaction ends, and lets reads through. At READ COMMITTED, which the
// transactions run at, each statement after the lock is granted sees all the
// relationships committed before it, so a check that reads them then works on
// the current hierarchy.
export async function lockBreweryRelationships(
  trx: Transaction,
): Promise<void> {
  const lock = sql`LOCK TABLE brewery_relationship IN SHARE ROW EXCLUSIVE MODE`
  await lock.execute(trx.trx())
}

export async function listBreweryRelationships(
  trx: Transaction,
): Promise<BreweryRelationship[]> {
  return await trx
    .trx()
    .selectFrom('brewery_relationship')
    .select(['parent', 'child'])
    .execute()
}

interface BreweryWithParentsAndChildren extends Brewery {
  children: Brewery[]
  parents: Brewery[]
}

export async function findBreweryById(
  db: Database,
  id: string,
): Promise<BreweryWithParentsAndChildren | undefined> {
  const breweryPromise = db
    .getDb()
    .selectFrom('brewery')
    .where('brewery_id', '=', id)
    .selectAll('brewery')
    .executeTakeFirst()

  const childrenPromise = db
    .getDb()
    .selectFrom('brewery_relationship')
    .innerJoin('brewery', 'brewery_relationship.child', 'brewery.brewery_id')
    .where('brewery_relationship.parent', '=', id)
    .selectAll('brewery')
    .orderBy('brewery.name')
    .execute()

  const parentsPromise = db
    .getDb()
    .selectFrom('brewery_relationship')
    .innerJoin('brewery', 'brewery_relationship.parent', 'brewery.brewery_id')
    .where('brewery_relationship.child', '=', id)
    .selectAll('brewery')
    .orderBy('brewery.name')
    .execute()

  const [breweryRow, children, parents] = await Promise.all([
    breweryPromise,
    childrenPromise,
    parentsPromise,
  ])

  if (breweryRow === undefined) return undefined

  return {
    ...rowToBrewery(breweryRow),
    children: children.map(rowToBrewery),
    parents: parents.map(rowToBrewery),
  }
}

export async function lockBreweries(
  trx: Transaction,
  keys: string[],
): Promise<string[]> {
  const breweries = await trx
    .trx()
    .selectFrom('brewery')
    .where('brewery_id', 'in', keys)
    .select('brewery_id')
    .forUpdate()
    .execute()

  return breweries.map((brewery) => brewery.brewery_id)
}

export async function listBreweries(
  db: Database,
  pagination: Pagination,
): Promise<Brewery[]> {
  const breweries = await db
    .getDb()
    .selectFrom('brewery')
    .selectAll('brewery')
    .orderBy('brewery.name')
    .limit(pagination.size)
    .offset(pagination.skip)
    .execute()

  return breweries.map(rowToBrewery)
}

export async function searchBreweries(
  db: Database,
  searchRequest: SearchByName,
): Promise<Brewery[]> {
  const nameIlike = toIlike(searchRequest)
  const breweries = await db
    .getDb()
    .selectFrom('brewery')
    .selectAll('brewery')
    .where('brewery.name', 'ilike', nameIlike)
    .orderBy('brewery.name')
    .limit(defaultSearchMaxResults)
    .execute()

  return breweries.map(rowToBrewery)
}

function rowToBrewery(row: BreweryRow): Brewery {
  return {
    id: row.brewery_id,
    name: row.name,
    country: row.country ?? undefined,
  }
}

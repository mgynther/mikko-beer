import type {
  Brewery,
  BreweryRelationship,
  BreweryWithParentIds,
  BreweryWithParentsAndChildren,
  CreateBreweryIf,
  CreateBreweryRequest,
  UpdateBreweryIf,
  UpdateBreweryRequest,
} from '../../brewery/brewery.js'

import {
  breweryNotFoundError,
  cyclicBreweryRelationshipError,
  parentBreweryNotFoundError,
} from '../../errors.js'
import type { log } from '../../log.js'
import type { LockIds } from '../../db.js'
import type { Pagination } from '../../pagination.js'
import type { SearchByName } from '../../search.js'
import { createsCycle } from '../graph/creates-cycle.js'
import { areKeysEqual } from '../key.js'

export async function createBrewery(
  createBreweryIf: CreateBreweryIf,
  request: CreateBreweryRequest,
  log: log,
): Promise<BreweryWithParentIds> {
  log(
    'INFO',
    'create brewery with name',
    request.name,
    'and parents',
    request.parents,
  )
  const breweryId = 'validation id for new brewery'

  await createBreweryIf.lockRelationships()
  if (request.parents.length > 0) {
    await lockParents(createBreweryIf.lockBreweries, request.parents)
  }

  const allRelationships = await createBreweryIf.listAllRelationships()
  validateRelationships(allRelationships, breweryId, request.parents)

  const brewery = await createBreweryIf.create({
    name: request.name,
    country: request.country,
  })

  if (request.parents.length > 0) {
    await createBreweryIf.insertParents(brewery.id, request.parents)
  }

  log('INFO', 'created brewery with name', brewery.name, 'and id', brewery.id)
  return {
    ...brewery,
    parents: request.parents,
  }
}

export async function updateBrewery(
  updateBreweryIf: UpdateBreweryIf,
  breweryId: string,
  request: UpdateBreweryRequest,
  log: log,
): Promise<BreweryWithParentIds> {
  log('INFO', 'update brewery with id', breweryId)
  await updateBreweryIf.lockRelationships()
  if (request.parents.length > 0) {
    await lockParents(updateBreweryIf.lockBreweries, request.parents)
  }
  const allRelationships = await updateBreweryIf.listAllRelationships()
  validateRelationships(allRelationships, breweryId, request.parents)

  const brewery = await updateBreweryIf.update({
    id: breweryId,
    name: request.name,
    country: request.country,
  })
  if (brewery === undefined) throw breweryNotFoundError(breweryId)

  const promises = [updateBreweryIf.deleteBreweryChildRelationships(breweryId)]
  if (request.parents.length > 0) {
    promises.push(updateBreweryIf.insertParents(brewery.id, request.parents))
  }
  await Promise.all(promises)

  log('INFO', 'updated brewery with id', breweryId)
  return {
    ...brewery,
    parents: request.parents,
  }
}

export async function findBreweryById(
  find: (id: string) => Promise<BreweryWithParentsAndChildren | undefined>,
  breweryId: string,
  log: log,
): Promise<BreweryWithParentsAndChildren> {
  log('INFO', 'find brewery with id', breweryId)
  const brewery = await find(breweryId)

  if (brewery === undefined) throw breweryNotFoundError(breweryId)

  return brewery
}

export async function listBreweries(
  list: (pagination: Pagination) => Promise<Brewery[]>,
  pagination: Pagination,
  log: log,
): Promise<Brewery[]> {
  log('INFO', 'list breweries', pagination)
  return await list(pagination)
}

export async function searchBreweries(
  search: (searchRequest: SearchByName) => Promise<Brewery[]>,
  searchRequest: SearchByName,
  log: log,
): Promise<Brewery[]> {
  log('INFO', 'search breweries', searchRequest)
  return await search(searchRequest)
}

function validateRelationships(
  allRelationships: BreweryRelationship[],
  breweryId: string,
  parents: string[],
): void {
  if (createsCycle(allRelationships, breweryId, parents)) {
    throw cyclicBreweryRelationshipError
  }
}

async function lockParents(
  lockBreweries: LockIds,
  parentKeys: string[],
): Promise<void> {
  const lockedParents = await lockBreweries(parentKeys)
  if (!areKeysEqual(lockedParents, parentKeys)) {
    throw parentBreweryNotFoundError
  }
}

import { suite, test } from '../../../test.js'

import type {
  Brewery,
  BreweryRelationship,
  CreateBreweryIf,
  CreateBreweryRequest,
  NewBrewery,
  UpdateBreweryIf,
  UpdateBreweryRequest,
} from '../../../../src/logic/brewery/brewery.js'
import {
  breweryNotFoundError,
  cyclicBreweryRelationshipError,
  parentBreweryNotFoundError,
} from '../../../../src/logic/errors.js'
import type { Pagination } from '../../../../src/logic/pagination.js'
import type { SearchByName } from '../../../../src/logic/search.js'
import * as breweryService from '../../../../src/logic/internal/brewery/service.js'

import { dummyLog as log } from '../../dummy-log.js'
import { expectReject } from '../../controller-error-helper.js'
import { assertDeepEqual, assertEqual } from '../../../assert.js'
import {
  buildBrewery,
  buildBreweryWithParentsAndChildren,
} from '../../brewery/builders.js'

const mikkellerUsa = buildBrewery({
  id: '71886b01-da24-41a0-9d98-6d485f2bb166',
  name: 'Mikkeller USA',
  country: 'US',
})
const mikkeller = buildBrewery({
  id: '5b0e9f1c-2d7a-4c63-8e45-a1f3b6d8c902',
  name: 'Mikkeller',
  country: 'DK',
})
const aleSmith = buildBrewery({
  id: 'd4a7c2e8-6f19-4b3d-9c05-7e8a1b2f3c64',
  name: 'AleSmith',
  country: 'US',
})
const parents = [mikkeller.id, aleSmith.id]

suite('brewery service unit tests', () => {
  async function create(newBrewery: NewBrewery): Promise<Brewery> {
    assertDeepEqual(newBrewery, { name: mikkellerUsa.name, country: 'US' })
    return mikkellerUsa
  }

  async function update(brewery: Brewery): Promise<Brewery> {
    assertDeepEqual(brewery, mikkellerUsa)
    return brewery
  }

  async function lockRelationships(): Promise<void> {}

  async function lockParents(ids: string[]): Promise<string[]> {
    assertDeepEqual(ids, parents)
    return ids
  }

  async function lockNoParents(): Promise<string[]> {
    throw new Error('not to be called')
  }

  async function lockOneParent(): Promise<string[]> {
    return [mikkeller.id]
  }

  async function insertParents(
    breweryId: string,
    insertedParents: string[],
  ): Promise<void> {
    assertEqual(breweryId, mikkellerUsa.id)
    assertDeepEqual(insertedParents, parents)
  }

  async function notCalled(): Promise<void> {
    throw new Error('not to be called')
  }

  async function noRelationships(): Promise<BreweryRelationship[]> {
    return []
  }

  // Mikkeller USA is a child of Mikkeller, so Mikkeller cannot be its child.
  async function mikkellerUsaOfMikkeller(): Promise<BreweryRelationship[]> {
    return [{ parent: mikkeller.id, child: mikkellerUsa.id }]
  }

  async function deleteBreweryChildRelationships(
    breweryId: string,
  ): Promise<void> {
    assertEqual(breweryId, mikkellerUsa.id)
  }

  const createRequest: CreateBreweryRequest = {
    name: mikkellerUsa.name,
    country: 'US',
    parents,
  }

  const updateRequest: UpdateBreweryRequest = {
    name: mikkellerUsa.name,
    country: 'US',
    parents,
  }

  test('create brewery without parents', async () => {
    const createIf: CreateBreweryIf = {
      create,
      lockRelationships,
      lockBreweries: lockNoParents,
      insertParents: notCalled,
      listAllRelationships: noRelationships,
    }
    const result = await breweryService.createBrewery(
      createIf,
      { ...createRequest, parents: [] },
      log,
    )
    assertDeepEqual(result, { ...mikkellerUsa, parents: [] })
  })

  test('create brewery without country', async () => {
    const createIf: CreateBreweryIf = {
      create: async (newBrewery: NewBrewery) => {
        assertDeepEqual(newBrewery, {
          name: mikkellerUsa.name,
          country: undefined,
        })
        return { ...mikkellerUsa, country: undefined }
      },
      lockRelationships,
      lockBreweries: lockNoParents,
      insertParents: notCalled,
      listAllRelationships: noRelationships,
    }
    const result = await breweryService.createBrewery(
      createIf,
      { name: mikkellerUsa.name, country: undefined, parents: [] },
      log,
    )
    assertDeepEqual(result, {
      ...mikkellerUsa,
      country: undefined,
      parents: [],
    })
  })

  test('create brewery with parents', async () => {
    const createIf: CreateBreweryIf = {
      create,
      lockRelationships,
      lockBreweries: lockParents,
      insertParents,
      listAllRelationships: noRelationships,
    }
    const result = await breweryService.createBrewery(
      createIf,
      createRequest,
      log,
    )
    assertDeepEqual(result, { ...mikkellerUsa, parents })
  })

  test('fail to create brewery with a parent that does not exist', async () => {
    const createIf: CreateBreweryIf = {
      create,
      lockRelationships,
      lockBreweries: lockOneParent,
      insertParents: notCalled,
      listAllRelationships: noRelationships,
    }
    await expectReject(async () => {
      await breweryService.createBrewery(createIf, createRequest, log)
    }, parentBreweryNotFoundError)
  })

  test('fail to create with existing cyclic relationship', async () => {
    const createIf: CreateBreweryIf = {
      create,
      lockRelationships,
      lockBreweries: lockParents,
      insertParents: notCalled,
      listAllRelationships: async () => [
        { parent: mikkeller.id, child: aleSmith.id },
        { parent: aleSmith.id, child: mikkeller.id },
      ],
    }
    await expectReject(async () => {
      await breweryService.createBrewery(createIf, createRequest, log)
    }, cyclicBreweryRelationshipError)
  })

  test('create locks the relationships before the parents and reading them', async () => {
    const events: string[] = []
    const createIf: CreateBreweryIf = {
      create,
      lockRelationships: async () => {
        events.push('relationships locked')
      },
      lockBreweries: async (ids: string[]) => {
        events.push('parents locked')
        return ids
      },
      insertParents,
      listAllRelationships: async () => {
        events.push('relationships read')
        return []
      },
    }
    await breweryService.createBrewery(createIf, createRequest, log)
    assertDeepEqual(events, [
      'relationships locked',
      'parents locked',
      'relationships read',
    ])
  })

  test('update brewery without parents', async () => {
    const updateIf: UpdateBreweryIf = {
      update,
      lockRelationships,
      lockBreweries: lockNoParents,
      insertParents: notCalled,
      listAllRelationships: mikkellerUsaOfMikkeller,
      deleteBreweryChildRelationships,
    }
    const result = await breweryService.updateBrewery(
      updateIf,
      mikkellerUsa.id,
      { ...updateRequest, parents: [] },
      log,
    )
    assertDeepEqual(result, { ...mikkellerUsa, parents: [] })
  })

  test('update brewery with parents', async () => {
    const updateIf: UpdateBreweryIf = {
      update,
      lockRelationships,
      lockBreweries: lockParents,
      insertParents,
      listAllRelationships: mikkellerUsaOfMikkeller,
      deleteBreweryChildRelationships,
    }
    const result = await breweryService.updateBrewery(
      updateIf,
      mikkellerUsa.id,
      updateRequest,
      log,
    )
    assertDeepEqual(result, { ...mikkellerUsa, parents })
  })

  test('update brewery country', async () => {
    const updateIf: UpdateBreweryIf = {
      update: async (brewery: Brewery) => {
        assertDeepEqual(brewery, { ...mikkellerUsa, country: undefined })
        return brewery
      },
      lockRelationships,
      lockBreweries: lockNoParents,
      insertParents: notCalled,
      listAllRelationships: noRelationships,
      deleteBreweryChildRelationships,
    }
    const result = await breweryService.updateBrewery(
      updateIf,
      mikkellerUsa.id,
      { name: mikkellerUsa.name, country: undefined, parents: [] },
      log,
    )
    assertDeepEqual(result, {
      ...mikkellerUsa,
      country: undefined,
      parents: [],
    })
  })

  test('fail to update brewery that does not exist', async () => {
    const updateIf: UpdateBreweryIf = {
      update: async () => undefined,
      lockRelationships,
      lockBreweries: lockParents,
      insertParents: notCalled,
      listAllRelationships: noRelationships,
      deleteBreweryChildRelationships: notCalled,
    }
    await expectReject(async () => {
      await breweryService.updateBrewery(
        updateIf,
        mikkellerUsa.id,
        updateRequest,
        log,
      )
    }, breweryNotFoundError(mikkellerUsa.id))
  })

  test('fail to update brewery with a parent that does not exist', async () => {
    const updateIf: UpdateBreweryIf = {
      update,
      lockRelationships,
      lockBreweries: lockOneParent,
      insertParents: notCalled,
      listAllRelationships: noRelationships,
      deleteBreweryChildRelationships: notCalled,
    }
    await expectReject(async () => {
      await breweryService.updateBrewery(
        updateIf,
        mikkellerUsa.id,
        updateRequest,
        log,
      )
    }, parentBreweryNotFoundError)
  })

  test('fail to update brewery with a descendant as a parent', async () => {
    const updateIf: UpdateBreweryIf = {
      update: async () => {
        throw new Error('not to be called')
      },
      lockRelationships,
      lockBreweries: async (ids: string[]) => ids,
      insertParents: notCalled,
      listAllRelationships: mikkellerUsaOfMikkeller,
      deleteBreweryChildRelationships: notCalled,
    }
    await expectReject(async () => {
      await breweryService.updateBrewery(
        updateIf,
        mikkeller.id,
        { name: mikkeller.name, country: 'DK', parents: [mikkellerUsa.id] },
        log,
      )
    }, cyclicBreweryRelationshipError)
  })

  test('update locks the relationships before the parents and reading them', async () => {
    const events: string[] = []
    const updateIf: UpdateBreweryIf = {
      update,
      lockRelationships: async () => {
        events.push('relationships locked')
      },
      lockBreweries: async (ids: string[]) => {
        events.push('parents locked')
        return ids
      },
      insertParents,
      listAllRelationships: async () => {
        events.push('relationships read')
        return []
      },
      deleteBreweryChildRelationships,
    }
    await breweryService.updateBrewery(
      updateIf,
      mikkellerUsa.id,
      updateRequest,
      log,
    )
    assertDeepEqual(events, [
      'relationships locked',
      'parents locked',
      'relationships read',
    ])
  })

  test('find brewery', async () => {
    const found = buildBreweryWithParentsAndChildren({
      ...mikkellerUsa,
      parents: [aleSmith, mikkeller],
    })
    const finder = async (breweryId: string) => {
      assertEqual(breweryId, mikkellerUsa.id)
      return found
    }
    const result = await breweryService.findBreweryById(
      finder,
      mikkellerUsa.id,
      log,
    )
    assertDeepEqual(result, found)
  })

  test('fail to find brewery with unknown id', async () => {
    const id = '2f15e28b-ccbf-4afa-aa05-25f43b1e548b'
    const finder = async (searchId: string) => {
      assertEqual(searchId, id)
      return undefined
    }
    await expectReject(async () => {
      await breweryService.findBreweryById(finder, id, log)
    }, breweryNotFoundError(id))
  })

  test('list breweries', async () => {
    const pagination: Pagination = {
      size: 10,
      skip: 80,
    }
    const lister = async (listPagination: Pagination) => {
      assertDeepEqual(listPagination, pagination)
      return [mikkellerUsa]
    }
    const result = await breweryService.listBreweries(lister, pagination, log)
    assertDeepEqual(result, [mikkellerUsa])
  })

  test('search breweries', async () => {
    const searchByName: SearchByName = {
      name: 'Mikkeller',
    }
    const searcher = async (search: SearchByName) => {
      assertDeepEqual(search, searchByName)
      return [mikkellerUsa]
    }
    const result = await breweryService.searchBreweries(
      searcher,
      searchByName,
      log,
    )
    assertDeepEqual(result, [mikkellerUsa])
  })
})

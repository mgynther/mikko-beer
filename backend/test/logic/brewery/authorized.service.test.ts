import { suite, test } from '../../test.js'
import { passPaginationValidation } from '../pagination-validation.js'

import * as breweryService from '../../../src/logic/brewery/authorized.service.js'

import type { AuthTokenPayload } from '../../../src/logic/auth/auth-token.js'
import type {
  CreateBreweryIf,
  NewBrewery,
  UpdateBreweryIf,
} from '../../../src/logic/brewery/brewery.js'
import { dummyLog as log } from '../dummy-log.js'
import { expectReject } from '../controller-error-helper.js'
import {
  invalidBreweryError,
  noRightsError,
} from '../../../src/logic/errors.js'
import { assertDeepEqual } from '../../assert.js'
import { buildAuthTokenPayload } from '../auth/builders.js'
import {
  buildBrewery,
  buildBreweryWithParentsAndChildren,
  buildCreateBreweryRequest,
  buildUpdateBreweryRequest,
} from './builders.js'

const validCreateBreweryRequest = buildCreateBreweryRequest()

const validUpdateBreweryRequest = buildUpdateBreweryRequest()

const brewery = buildBrewery()

const invalidBreweryRequest = {
  unexpectedProperty: 'This is invalid',
}

const createIf: CreateBreweryIf = {
  create: async () => brewery,
  lockRelationships: async () => {},
  lockBreweries: async (ids: string[]) => ids,
  insertParents: async () => {},
  listAllRelationships: async () => [],
}

const updateIf: UpdateBreweryIf = {
  update: async () => brewery,
  lockRelationships: async () => {},
  lockBreweries: async (ids: string[]) => ids,
  insertParents: async () => {},
  listAllRelationships: async () => [],
  deleteBreweryChildRelationships: async () => {},
}

const adminAuthToken = buildAuthTokenPayload({ role: 'admin' })

const viewerAuthToken = buildAuthTokenPayload({ role: 'viewer' })

suite('brewery authorized service unit tests', () => {
  test('create brewery as admin', async () => {
    await breweryService.createBrewery(
      createIf,
      () => ({ errorCode: undefined, result: validCreateBreweryRequest }),
      {
        authTokenPayload: adminAuthToken,
        body: validCreateBreweryRequest,
      },
      log,
    )
  })

  test('create brewery with country as admin', async () => {
    const request = buildCreateBreweryRequest({ country: 'FI' })
    const result = await breweryService.createBrewery(
      {
        ...createIf,
        create: async (newBrewery: NewBrewery) => {
          assertDeepEqual(newBrewery, { name: request.name, country: 'FI' })
          return { ...brewery, country: 'FI' }
        },
      },
      () => ({ errorCode: undefined, result: request }),
      {
        authTokenPayload: adminAuthToken,
        body: request,
      },
      log,
    )
    assertDeepEqual(result, { ...brewery, country: 'FI', parents: [] })
  })

  function notCalled(): any {
    throw new Error('not to be called')
  }

  test('fail to create brewery as viewer', async () => {
    await expectReject(async () => {
      await breweryService.createBrewery(
        createIf,
        notCalled,
        {
          authTokenPayload: viewerAuthToken,
          body: validCreateBreweryRequest,
        },
        log,
      )
    }, noRightsError)
  })

  test('fail to create invalid brewery as admin', async () => {
    await expectReject(async () => {
      await breweryService.createBrewery(
        createIf,
        () => ({ errorCode: 'invalid-brewery', result: undefined }),
        {
          authTokenPayload: adminAuthToken,
          body: invalidBreweryRequest,
        },
        log,
      )
    }, invalidBreweryError)
  })

  test('update brewery as admin', async () => {
    await breweryService.updateBrewery(
      updateIf,
      () => ({
        errorCode: undefined,
        result: { id: brewery.id, request: validUpdateBreweryRequest },
      }),
      brewery.id,
      {
        authTokenPayload: adminAuthToken,
        body: validUpdateBreweryRequest,
      },
      log,
    )
  })

  test('fail to update brewery as viewer', async () => {
    await expectReject(async () => {
      await breweryService.updateBrewery(
        updateIf,
        notCalled,
        brewery.id,
        {
          authTokenPayload: viewerAuthToken,
          body: validUpdateBreweryRequest,
        },
        log,
      )
    }, noRightsError)
  })

  test('fail to update invalid brewery as admin', async () => {
    await expectReject(async () => {
      await breweryService.updateBrewery(
        updateIf,
        () => ({ errorCode: 'invalid-brewery', result: undefined }),
        brewery.id,
        {
          authTokenPayload: adminAuthToken,
          body: invalidBreweryRequest,
        },
        log,
      )
    }, invalidBreweryError)
  })
  ;[adminAuthToken, viewerAuthToken].forEach((token: AuthTokenPayload) => {
    test(`find brewery as ${token.role}`, async () => {
      const found = buildBreweryWithParentsAndChildren()
      const result = await breweryService.findBreweryById(
        async () => found,
        () => ({ errorCode: undefined, result: found.id }),
        {
          authTokenPayload: token,
          id: found.id,
        },
        log,
      )
      assertDeepEqual(result, found)
    })

    test(`list breweries as ${token.role}`, async () => {
      const result = await breweryService.listBreweries(
        async () => [brewery],
        passPaginationValidation({ skip: 0, size: 10 }),
        {
          authTokenPayload: token,
          pagination: { skip: '0', size: '10' },
        },
        log,
      )
      assertDeepEqual(result, {
        breweries: [brewery],
        pagination: { skip: 0, size: 10 },
      })
    })

    test(`searches breweries as ${token.role}`, async () => {
      const result = await breweryService.searchBreweries(
        async () => [brewery],
        () => ({ errorCode: undefined, result: { name: 'Kosk' } }),
        {
          authTokenPayload: token,
          body: { name: 'Kosk' },
        },
        log,
      )
      assertDeepEqual(result, [brewery])
    })
  })
})

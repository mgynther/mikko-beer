import * as authorizationService from '../internal/auth/authorization.service.js'
import * as breweryService from '../internal/brewery/validated.service.js'

import type { BodyRequest, IdRequest, PaginationRequest } from '../request'
import type {
  Brewery,
  BreweryWithParentIds,
  BreweryWithParentsAndChildren,
  CreateBreweryIf,
  UpdateBreweryIf,
  ValidateBreweryId,
  ValidateCreateBrewery,
  ValidateUpdateBrewery,
  BreweryList,
} from '../brewery/brewery'
import type { log } from '../log.js'
import type { Pagination, ValidatePagination } from '../pagination.js'
import type { SearchByName, ValidateSearchByName } from '../search.js'

export async function createBrewery(
  createBreweryIf: CreateBreweryIf,
  validate: ValidateCreateBrewery,
  request: BodyRequest,
  log: log,
): Promise<BreweryWithParentIds> {
  authorizationService.authorizeAdmin(request.authTokenPayload)
  return await breweryService.createBrewery(
    createBreweryIf,
    validate,
    request.body,
    log,
  )
}

export async function updateBrewery(
  updateBreweryIf: UpdateBreweryIf,
  validate: ValidateUpdateBrewery,
  breweryId: string | undefined,
  request: BodyRequest,
  log: log,
): Promise<BreweryWithParentIds> {
  authorizationService.authorizeAdmin(request.authTokenPayload)
  return await breweryService.updateBrewery(
    updateBreweryIf,
    validate,
    breweryId,
    request.body,
    log,
  )
}

export async function findBreweryById(
  find: (id: string) => Promise<BreweryWithParentsAndChildren | undefined>,
  validateId: ValidateBreweryId,
  request: IdRequest,
  log: log,
): Promise<BreweryWithParentsAndChildren> {
  authorizationService.authorizeViewer(request.authTokenPayload)
  return await breweryService.findBreweryById(find, validateId, request.id, log)
}

export async function listBreweries(
  list: (pagination: Pagination) => Promise<Brewery[]>,
  validatePagination: ValidatePagination,
  request: PaginationRequest,
  log: log,
): Promise<BreweryList> {
  authorizationService.authorizeViewer(request.authTokenPayload)
  return await breweryService.listBreweries(
    list,
    validatePagination,
    request.pagination,
    log,
  )
}

export async function searchBreweries(
  search: (searchRequest: SearchByName) => Promise<Brewery[]>,
  validate: ValidateSearchByName,
  request: BodyRequest,
  log: log,
): Promise<Brewery[]> {
  authorizationService.authorizeViewer(request.authTokenPayload)
  return await breweryService.searchBreweries(
    search,
    validate,
    request.body,
    log,
  )
}

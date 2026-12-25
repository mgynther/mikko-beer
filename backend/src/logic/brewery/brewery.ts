import type { LockIds, LockRelationships } from '../db.js'
import type { Pagination } from '../pagination.js'

export interface CreateBreweryIf {
  create: (brewery: NewBrewery) => Promise<Brewery>
  lockRelationships: LockRelationships
  lockBreweries: LockIds
  insertParents: (breweryId: string, parents: string[]) => Promise<void>
  listAllRelationships: () => Promise<BreweryRelationship[]>
}

export interface UpdateBreweryIf {
  update: (brewery: Brewery) => Promise<Brewery | undefined>
  lockRelationships: LockRelationships
  lockBreweries: LockIds
  insertParents: (breweryId: string, parents: string[]) => Promise<void>
  listAllRelationships: () => Promise<BreweryRelationship[]>
  deleteBreweryChildRelationships: (breweryId: string) => Promise<void>
}

export interface Brewery {
  id: string
  name: string
  country: string | undefined
}

export interface NewBrewery {
  name: string
  country: string | undefined
}

export interface BreweryRelationship {
  parent: string
  child: string
}

export interface BreweryWithParentsAndChildren extends Brewery {
  children: Brewery[]
  parents: Brewery[]
}

export interface BreweryWithParentIds extends Brewery {
  parents: string[]
}

interface BreweryRequest {
  name: string
  country: string | undefined
  parents: string[]
}

export type CreateBreweryRequest = BreweryRequest
export type UpdateBreweryRequest = BreweryRequest

export interface ValidUpdateBreweryRequest {
  id: string
  request: UpdateBreweryRequest
}

export type CreateBreweryValidationResult =
  | {
      errorCode: 'invalid-brewery'
      result: undefined
    }
  | {
      errorCode: undefined
      result: CreateBreweryRequest
    }

export type ValidateCreateBrewery = (
  body: unknown,
) => CreateBreweryValidationResult

export type UpdateBreweryValidationResult =
  | {
      errorCode: 'invalid-brewery' | 'invalid-brewery-id'
      result: undefined
    }
  | {
      errorCode: undefined
      result: ValidUpdateBreweryRequest
    }

export type ValidateUpdateBrewery = (
  body: unknown,
  id: string | undefined,
) => UpdateBreweryValidationResult

export type ValidateBreweryIdResult =
  | {
      errorCode: 'invalid-brewery-id'
      result: undefined
    }
  | {
      errorCode: undefined
      result: string
    }

export type ValidateBreweryId = (
  id: string | undefined,
) => ValidateBreweryIdResult

export interface BreweryList {
  breweries: Brewery[]
  pagination: Pagination
}

import type { Pagination } from '../pagination.js'
import type { Container } from '../container/container.js'
import type { LockId } from '../db.js'

export interface CreateIf {
  insertStorage: (request: CreateStorageRequest) => Promise<StorageWithDate>
  lockBeer: LockId
  lockContainer: LockId
}

export interface UpdateIf {
  updateStorage: (request: Storage) => Promise<StorageWithDate | undefined>
  lockBeer: LockId
  lockContainer: LockId
}

export interface Storage {
  id: string
  bestBefore: string
  beer: string
  container: string
}

export interface StorageWithDate {
  id: string
  bestBefore: Date
  beer: string
  container: string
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
  container: Container
  createdAt: Date
  hasReview: boolean
  styles: Array<{
    id: string
    name: string
  }>
}

export interface StorageRequest {
  beer: string
  bestBefore: string
  container: string
}

export type CreateStorageRequest = StorageRequest
export type UpdateStorageRequest = StorageRequest

export type AnnualStorageStats = Array<{
  year: string
  count: string
}>

export type MonthlyStorageStats = Array<{
  year: string
  month: string
  count: string
}>

export interface ValidUpdateStorageRequest {
  id: string
  request: UpdateStorageRequest
}

export type CreateStorageValidationResult =
  | {
      errorCode: 'invalid-storage'
      result: undefined
    }
  | {
      errorCode: undefined
      result: CreateStorageRequest
    }

export type ValidateCreateStorage = (
  body: unknown,
) => CreateStorageValidationResult

export type UpdateStorageValidationResult =
  | {
      errorCode: 'invalid-storage' | 'invalid-storage-id'
      result: undefined
    }
  | {
      errorCode: undefined
      result: ValidUpdateStorageRequest
    }

export type ValidateUpdateStorage = (
  body: unknown,
  id: string | undefined,
) => UpdateStorageValidationResult

export type ValidateStorageIdResult =
  | {
      errorCode: 'invalid-storage-id'
      result: undefined
    }
  | {
      errorCode: undefined
      result: string
    }

export type ValidateStorageId = (
  id: string | undefined,
) => ValidateStorageIdResult

export interface StorageList {
  storages: JoinedStorage[]
  pagination: Pagination
}

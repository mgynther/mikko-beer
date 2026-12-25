import { test } from '../test'
import { assertDeepEqual, assertEqual, assertThrows } from '../assert'

import type {
  AnnualStats,
  CreatedStorage,
  MonthlyStats,
  Storage,
  StorageList,
} from '../../src/validation/storage'

import {
  validateStorage,
  validateStorageOrUndefined,
  validateStorageListOrUndefined,
  validateAnnualStorageStatsOrUndefined,
  validateMonthlyStorageStatsOrUndefined,
  validateCreatedStorage,
} from '../../src/validation/storage'

const validCreatedStorage: CreatedStorage = {
  id: '7dc5ea67-5b55-4fa7-a285-74f6e6ebbe30',
  beer: 'a58e2a8b-b3fc-464c-a473-ac6b10c3a0f5',
  bestBefore: '2025-12-31T12:00:00.000Z',
  container: '0f760db2-7af9-4783-adc9-f61a0f2717a1',
}

test('validateCreatedStorage returns storage for valid input', () => {
  assertDeepEqual(
    validateCreatedStorage(validCreatedStorage),
    validCreatedStorage,
  )
})

test('validateCreatedStorage throws for invalid input', () => {
  assertThrows(() =>
    validateCreatedStorage({
      id: '8bf994a7-412f-4fce-9729-d1ff436fa83d',
      beer: '01f15bff-d95f-464f-8a89-df0d761950f5',
    }),
  )
})

const validStorage: Storage = {
  id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  beerId: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
  beerName: 'Siperia',
  bestBefore: '2025-12-31T12:00:00.000Z',
  breweries: [
    {
      id: 'c3d4e5f6-a7b8-9012-cdef-123456789012',
      name: 'Koskipanimo',
      country: undefined,
    },
  ],
  container: {
    id: 'd4e5f6a7-b8c9-0123-defa-234567890123',
    type: 'bottle',
    size: '0.33',
  },
  createdAt: '2024-06-15T18:30:00.000Z',
  hasReview: true,
  styles: [
    {
      id: 'e5f6a7b8-c9d0-1234-efab-345678901234',
      name: 'Imperial Stout',
    },
  ],
}

test('validateStorage returns storage for valid input', () => {
  assertDeepEqual(validateStorage(validStorage), validStorage)
})

test('validateStorage throws for invalid input', () => {
  assertThrows(() =>
    validateStorage({
      id: 'f6a7b8c9-d0e1-2345-fabc-456789012345',
      beerId: 123,
    }),
  )
})

test('validateStorageOrUndefined returns undefined for undefined', () => {
  assertDeepEqual(validateStorageOrUndefined(undefined), undefined)
})

test('validateStorageOrUndefined returns storage for valid input', () => {
  assertDeepEqual(validateStorageOrUndefined(validStorage), validStorage)
})

test('validateStorageOrUndefined throws for invalid input', () => {
  assertThrows(() =>
    validateStorageOrUndefined({
      id: '11223344-5566-7788-99aa-bbccddeeff00',
    }),
  )
})

test('validateStorageListOrUndefined returns undefined for undefined', () => {
  assertDeepEqual(validateStorageListOrUndefined(undefined), undefined)
})

test('validateStorageListOrUndefined returns list for valid input', () => {
  const list: StorageList = {
    storages: [validStorage],
  }
  assertDeepEqual(validateStorageListOrUndefined(list), list)
})

test('validateStorageListOrUndefined throws for invalid input', () => {
  assertThrows(() =>
    validateStorageListOrUndefined({
      storages: [{ id: 123 }],
    }),
  )
})

test('validateStorageListOrUndefined returns empty list', () => {
  const list: StorageList = { storages: [] }
  assertDeepEqual(validateStorageListOrUndefined(list), list)
})

test('validateAnnualStorageStatsOrUndefined returns undefined', () => {
  assertDeepEqual(validateAnnualStorageStatsOrUndefined(undefined), undefined)
})

test('validateAnnualStorageStatsOrUndefined returns stats', () => {
  const stats: AnnualStats = {
    annual: [{ year: '2024', count: '42' }],
  }
  assertDeepEqual(validateAnnualStorageStatsOrUndefined(stats), stats)
})

test('validateAnnualStorageStatsOrUndefined throws for invalid', () => {
  assertThrows(() =>
    validateAnnualStorageStatsOrUndefined({
      annual: [{ year: 2024, count: 42 }],
    }),
  )
})

test('validateAnnualStorageStatsOrUndefined returns empty list', () => {
  const stats: AnnualStats = { annual: [] }
  assertDeepEqual(validateAnnualStorageStatsOrUndefined(stats), stats)
})

test('validateMonthlyStorageStatsOrUndefined returns undefined', () => {
  assertDeepEqual(validateMonthlyStorageStatsOrUndefined(undefined), undefined)
})

test('validateMonthlyStorageStatsOrUndefined returns stats', () => {
  const stats: MonthlyStats = {
    monthly: [{ year: '2024', month: '6', count: '10' }],
  }
  assertDeepEqual(validateMonthlyStorageStatsOrUndefined(stats), stats)
})

test('validateMonthlyStorageStatsOrUndefined throws for invalid', () => {
  assertThrows(() =>
    validateMonthlyStorageStatsOrUndefined({
      monthly: [{ year: '2024' }],
    }),
  )
})

test('validateStorage returns the country of each brewery', () => {
  const storage: Storage = {
    ...validStorage,
    breweries: [
      {
        id: 'c3d4e5f6-a7b8-9012-cdef-123456789012',
        name: 'Koskipanimo',
        country: 'FI',
      },
    ],
  }
  assertDeepEqual(validateStorage(storage), storage)
})

test('validateStorage sets missing brewery country undefined', () => {
  const storage = validateStorage({
    ...validStorage,
    breweries: [
      { id: 'c3d4e5f6-a7b8-9012-cdef-123456789012', name: 'Koskipanimo' },
    ],
  })
  const brewery = storage.breweries[0]
  assertEqual('country' in brewery, true)
  assertEqual(brewery.country, undefined)
})

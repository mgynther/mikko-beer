import { test } from '../../../test'
import { assertDeepEqual } from '../../../assert'

import { beerTabs } from '../../../../src/components/internal/beer/beer-tab'
import { buildStorage } from '../../types/storage/builders'

test('offers reviews and storage with its count', () => {
  const storages = [buildStorage({ hasReview: false })]
  assertDeepEqual(beerTabs(storages), [
    { value: 'reviews', title: 'Reviews' },
    { value: 'storage', title: 'Storage (1/1)' },
  ])
})

test('titles storage without a count until loaded', () => {
  assertDeepEqual(beerTabs(undefined), [
    { value: 'reviews', title: 'Reviews' },
    { value: 'storage', title: 'Storage' },
  ])
})

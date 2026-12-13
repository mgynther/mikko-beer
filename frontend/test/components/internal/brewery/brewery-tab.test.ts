import { test } from '../../../test'
import { assertDeepEqual } from '../../../assert'

import { breweryTabs } from '../../../../src/components/internal/brewery/brewery-tab'
import { buildStorage } from '../../types/storage/builders'

test('offers stats, reviews and storage with its count', () => {
  const storages = [buildStorage({ hasReview: false })]
  assertDeepEqual(breweryTabs(storages), [
    { value: 'stats', title: 'Stats' },
    { value: 'reviews', title: 'Reviews' },
    { value: 'storage', title: 'Storage (1/1)' },
  ])
})

test('titles storage without a count until loaded', () => {
  assertDeepEqual(breweryTabs(undefined), [
    { value: 'stats', title: 'Stats' },
    { value: 'reviews', title: 'Reviews' },
    { value: 'storage', title: 'Storage' },
  ])
})

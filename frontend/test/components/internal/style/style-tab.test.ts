import { test } from '../../../test'
import { assertDeepEqual } from '../../../assert'

import { styleTabs } from '../../../../src/components/internal/style/style-tab'
import { buildStorage } from '../../types/storage/builders'

test('offers stats, reviews and storage with its count', () => {
  const storages = [buildStorage({ hasReview: false })]
  assertDeepEqual(styleTabs(storages), [
    { value: 'stats', title: 'Stats' },
    { value: 'reviews', title: 'Reviews' },
    { value: 'storage', title: 'Storage (1/1)' },
  ])
})

test('titles storage without a count until loaded', () => {
  assertDeepEqual(styleTabs(undefined), [
    { value: 'stats', title: 'Stats' },
    { value: 'reviews', title: 'Reviews' },
    { value: 'storage', title: 'Storage' },
  ])
})

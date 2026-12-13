import { test } from '../../../test'
import { assertEqual } from '../../../assert'

import { storageTitle } from '../../../../src/components/internal/storage/storage-title'
import { buildStorage } from '../../types/storage/builders'

test('titles storage without a count until loaded', () => {
  assertEqual(storageTitle(undefined), 'Storage')
})

test('counts storage beers without a review in the title', () => {
  const storages = [
    buildStorage({ hasReview: true }),
    buildStorage({ hasReview: false }),
  ]
  assertEqual(storageTitle(storages), 'Storage (1/2)')
})

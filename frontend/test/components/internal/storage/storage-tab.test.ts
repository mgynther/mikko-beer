import { test } from '../../../test'
import { assertDeepEqual } from '../../../assert'

import { storageTabs } from '../../../../src/components/internal/storage/storage-tab'

test('offers an admin every tab', () => {
  assertDeepEqual(storageTabs(true), [
    { value: 'beers', title: 'Storage beers' },
    { value: 'stats', title: 'Stats' },
    { value: 'create', title: 'Create' },
  ])
})

test('offers a viewer every tab but create', () => {
  assertDeepEqual(storageTabs(false), [
    { value: 'beers', title: 'Storage beers' },
    { value: 'stats', title: 'Stats' },
  ])
})

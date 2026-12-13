import { test } from '../../../test'
import { assertDeepEqual, assertEqual } from '../../../assert'

import {
  storageTabs,
  toStorageTab,
} from '../../../../src/components/internal/storage/storage-tab'

test('offers an admin every tab', () => {
  assertDeepEqual(storageTabs(true), ['beers', 'stats', 'create'])
})

test('offers a viewer every tab but create', () => {
  assertDeepEqual(storageTabs(false), ['beers', 'stats'])
})

test('chooses the tab offered', () => {
  assertEqual(toStorageTab('stats', ['beers', 'stats']), 'stats')
})

test('chooses beers for a tab not offered', () => {
  assertEqual(toStorageTab('create', ['beers', 'stats']), 'beers')
})

test('chooses beers for no tab', () => {
  assertEqual(toStorageTab(undefined, ['beers', 'stats']), 'beers')
})

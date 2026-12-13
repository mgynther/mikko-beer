import { test } from '../../../test'
import { assertDeepEqual, assertEqual } from '../../../assert'

import {
  storageTabs,
  toStorageTab,
} from '../../../../src/components/internal/storage/storage-tab'

const viewerTabs = storageTabs(false)

test('offers an admin every tab', () => {
  assertDeepEqual(storageTabs(true), [
    { value: 'beers', title: 'Storage beers' },
    { value: 'stats', title: 'Stats' },
    { value: 'create', title: 'Create' },
  ])
})

test('offers a viewer every tab but create', () => {
  assertDeepEqual(viewerTabs, [
    { value: 'beers', title: 'Storage beers' },
    { value: 'stats', title: 'Stats' },
  ])
})

test('chooses the tab offered', () => {
  assertEqual(toStorageTab('stats', viewerTabs), 'stats')
})

test('chooses beers for a tab not offered', () => {
  assertEqual(toStorageTab('create', viewerTabs), 'beers')
})

test('chooses beers for no tab', () => {
  assertEqual(toStorageTab(undefined, viewerTabs), 'beers')
})

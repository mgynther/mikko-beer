import { test } from '../../../test'
import { assertEqual } from '../../../assert'

import { selectedTab } from '../../../../src/components/internal/common/selected-tab'

type Tab = 'stats' | 'reviews' | 'storage'

const tabs: Array<{ value: Tab }> = [{ value: 'stats' }, { value: 'reviews' }]

test('selects the tab offered', () => {
  assertEqual(selectedTab('reviews', tabs, 'stats'), 'reviews')
})

test('falls back for a tab not offered', () => {
  assertEqual(selectedTab('storage', tabs, 'stats'), 'stats')
})

test('falls back for an unknown tab', () => {
  assertEqual(selectedTab('unknown', tabs, 'stats'), 'stats')
})

test('falls back for no tab', () => {
  assertEqual(selectedTab(undefined, tabs, 'stats'), 'stats')
})

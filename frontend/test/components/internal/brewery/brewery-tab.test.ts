import { test } from '../../../test'
import { assertDeepEqual, assertEqual } from '../../../assert'

import {
  breweryTabs,
  toBreweryTab,
} from '../../../../src/components/internal/brewery/brewery-tab'

test('offers stats, reviews and storage with its count', () => {
  assertDeepEqual(breweryTabs('1/2'), [
    { value: 'stats', title: 'Stats' },
    { value: 'reviews', title: 'Reviews' },
    { value: 'storage', title: 'Storage (1/2)' },
  ])
})

test('titles storage without a count when there is none', () => {
  assertDeepEqual(breweryTabs(undefined), [
    { value: 'stats', title: 'Stats' },
    { value: 'reviews', title: 'Reviews' },
    { value: 'storage', title: 'Storage' },
  ])
})

test('chooses reviews', () => {
  assertEqual(toBreweryTab('reviews'), 'reviews')
})

test('chooses storage', () => {
  assertEqual(toBreweryTab('storage'), 'storage')
})

test('chooses stats', () => {
  assertEqual(toBreweryTab('stats'), 'stats')
})

test('chooses stats for an unknown tab', () => {
  assertEqual(toBreweryTab('unknown'), 'stats')
})

test('chooses stats for no tab', () => {
  assertEqual(toBreweryTab(undefined), 'stats')
})

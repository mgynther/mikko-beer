import { test } from '../../test'
import { assertDeepEqual } from '../../assert'

import {
  breweryLinkItems,
  breweryLinkItemsWithFlags,
  styleLinkItems,
} from '../../../src/components/internal/link-items'
import type { Brewery } from '../../../src/components/types/brewery/types'
import type { Style } from '../../../src/components/types/style/types'

const nokian: Brewery = {
  id: 'c8f1e6b2-3a4d-4e5f-8a9b-0c1d2e3f4a5b',
  name: 'Nokian Panimo',
  country: 'FI',
}

const lindemans: Brewery = {
  id: '2b7d9e4c-6f1a-4b3c-9d8e-7f6a5b4c3d2e',
  name: 'Lindemans',
  country: 'BE',
}

const sonnisaari: Brewery = {
  id: '9e8d7c6b-5a4f-4e3d-8c2b-1a0f9e8d7c6b',
  name: 'Sonnisaari',
  country: undefined,
}

const lager: Style = {
  id: '4f3e2d1c-0b9a-4876-9543-210fedcba987',
  name: 'Lager',
}

const ale: Style = {
  id: '7a6b5c4d-3e2f-4a1b-8c9d-0e1f2a3b4c5d',
  name: 'Ale',
}

const finnishFlag = '\u{1F1EB}\u{1F1EE}'
const belgianFlag = '\u{1F1E7}\u{1F1EA}'

test('links each brewery to its page by its name', () => {
  assertDeepEqual(breweryLinkItems([nokian, sonnisaari]), [
    {
      to: `/breweries/${nokian.id}`,
      sortName: 'Nokian Panimo',
      text: 'Nokian Panimo',
    },
    {
      to: `/breweries/${sonnisaari.id}`,
      sortName: 'Sonnisaari',
      text: 'Sonnisaari',
    },
  ])
})

test('keeps the breweries in the order given', () => {
  assertDeepEqual(
    breweryLinkItems([nokian, lindemans]).map((item) => item.sortName),
    ['Nokian Panimo', 'Lindemans'],
  )
})

test('links no breweries for none', () => {
  assertDeepEqual(breweryLinkItems([]), [])
})

test('shows each brewery with the flag of its country', () => {
  assertDeepEqual(breweryLinkItemsWithFlags([nokian, lindemans]), [
    {
      to: `/breweries/${nokian.id}`,
      sortName: 'Nokian Panimo',
      text: `Nokian Panimo ${finnishFlag}`,
    },
    {
      to: `/breweries/${lindemans.id}`,
      sortName: 'Lindemans',
      text: `Lindemans ${belgianFlag}`,
    },
  ])
})

test('shows a brewery without a country by its name alone', () => {
  assertDeepEqual(breweryLinkItemsWithFlags([sonnisaari]), [
    {
      to: `/breweries/${sonnisaari.id}`,
      sortName: 'Sonnisaari',
      text: 'Sonnisaari',
    },
  ])
})

test('keeps the breweries with flags in the order given', () => {
  assertDeepEqual(
    breweryLinkItemsWithFlags([sonnisaari, lindemans]).map(
      (item) => item.sortName,
    ),
    ['Sonnisaari', 'Lindemans'],
  )
})

test('links no breweries with flags for none', () => {
  assertDeepEqual(breweryLinkItemsWithFlags([]), [])
})

test('links each style to its page by its name', () => {
  assertDeepEqual(styleLinkItems([lager, ale]), [
    { to: `/styles/${lager.id}`, sortName: 'Lager', text: 'Lager' },
    { to: `/styles/${ale.id}`, sortName: 'Ale', text: 'Ale' },
  ])
})

test('links no styles for none', () => {
  assertDeepEqual(styleLinkItems([]), [])
})

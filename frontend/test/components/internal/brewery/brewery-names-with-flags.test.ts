import { test } from '../../../test'
import { assertEqual } from '../../../assert'

import { joinBreweryNamesWithFlags } from '../../../../src/components/internal/brewery/brewery-names-with-flags'
import type { Brewery } from '../../../../src/components/types/brewery/types'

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

const finnishFlag = '\u{1F1EB}\u{1F1EE}'
const belgianFlag = '\u{1F1E7}\u{1F1EA}'

const sonnisaari: Brewery = {
  id: '9e8d7c6b-5a4f-4e3d-8c2b-1a0f9e8d7c6b',
  name: 'Sonnisaari',
  country: undefined,
}

test('shows a brewery with the flag of its country', () => {
  assertEqual(
    joinBreweryNamesWithFlags([nokian]),
    `Nokian Panimo ${finnishFlag}`,
  )
})

test('shows a brewery without a country by its name alone', () => {
  assertEqual(joinBreweryNamesWithFlags([sonnisaari]), 'Sonnisaari')
})

test('joins the breweries sorted by name', () => {
  assertEqual(
    joinBreweryNamesWithFlags([sonnisaari, nokian, lindemans]),
    `Lindemans ${belgianFlag}, Nokian Panimo ${finnishFlag}, Sonnisaari`,
  )
})

test('does not reorder the breweries it is given', () => {
  const breweries = [sonnisaari, nokian]
  joinBreweryNamesWithFlags(breweries)
  assertEqual(breweries[0], sonnisaari)
})

test('shows nothing for no breweries', () => {
  assertEqual(joinBreweryNamesWithFlags([]), '')
})

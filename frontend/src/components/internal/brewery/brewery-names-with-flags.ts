import type { Brewery } from '../../types/brewery/types'

import { nameWithFlag } from '../common/name-with-flag'

export function joinBreweryNamesWithFlags(breweries: Brewery[]): string {
  return breweries
    .toSorted((a, b) => a.name.localeCompare(b.name))
    .map((brewery) => nameWithFlag(brewery.name, brewery.country))
    .join(', ')
}

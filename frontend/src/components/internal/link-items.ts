import type { Brewery } from '../types/brewery/types'
import type { Style } from '../types/style/types'

import type { LinkItem } from './common/Links'
import { nameWithFlag } from './common/name-with-flag'

export function breweryLinkItems(breweries: Brewery[]): LinkItem[] {
  return breweries.map((brewery) => ({
    to: `/breweries/${brewery.id}`,
    sortName: brewery.name,
    text: brewery.name,
  }))
}

export function breweryLinkItemsWithFlags(breweries: Brewery[]): LinkItem[] {
  return breweries.map((brewery) => ({
    to: `/breweries/${brewery.id}`,
    sortName: brewery.name,
    text: nameWithFlag(brewery.name, brewery.country),
  }))
}

export function styleLinkItems(styles: Style[]): LinkItem[] {
  return styles.map((style) => ({
    to: `/styles/${style.id}`,
    sortName: style.name,
    text: style.name,
  }))
}

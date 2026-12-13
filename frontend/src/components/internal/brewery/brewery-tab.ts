export type BreweryTab = 'stats' | 'reviews' | 'storage'

interface BreweryTabEntry {
  value: BreweryTab
  title: string
}

export function breweryTabs(
  storageCount: string | undefined,
): BreweryTabEntry[] {
  const storageTitle =
    storageCount === undefined ? 'Storage' : `Storage (${storageCount})`
  return [
    { value: 'stats', title: 'Stats' },
    { value: 'reviews', title: 'Reviews' },
    { value: 'storage', title: storageTitle },
  ]
}

export function toBreweryTab(value: string | undefined): BreweryTab {
  switch (value) {
    case 'reviews':
      return 'reviews'
    case 'storage':
      return 'storage'
  }
  return 'stats'
}

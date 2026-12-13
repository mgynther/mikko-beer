type LocationTab = 'stats' | 'reviews'

interface LocationTabEntry {
  value: LocationTab
  title: string
}

export const locationTabs: LocationTabEntry[] = [
  { value: 'stats', title: 'Stats' },
  { value: 'reviews', title: 'Reviews' },
]

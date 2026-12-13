type StorageTab = 'beers' | 'stats' | 'create'

interface StorageTabEntry {
  value: StorageTab
  title: string
}

const beers: StorageTabEntry = { value: 'beers', title: 'Storage beers' }
const stats: StorageTabEntry = { value: 'stats', title: 'Stats' }
const create: StorageTabEntry = { value: 'create', title: 'Create' }

export function storageTabs(isAdmin: boolean): StorageTabEntry[] {
  return isAdmin ? [beers, stats, create] : [beers, stats]
}

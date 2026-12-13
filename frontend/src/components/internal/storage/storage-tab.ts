export type StorageTab = 'beers' | 'stats' | 'add'

export function storageTabs(isAdmin: boolean): StorageTab[] {
  return isAdmin ? ['beers', 'stats', 'add'] : ['beers', 'stats']
}

export function toStorageTab(
  value: string | undefined,
  tabs: StorageTab[],
): StorageTab {
  return tabs.find((tab) => tab === value) ?? 'beers'
}

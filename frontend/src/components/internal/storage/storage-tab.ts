export type StorageTab = 'beers' | 'stats' | 'create'

export function storageTabs(isAdmin: boolean): StorageTab[] {
  return isAdmin ? ['beers', 'stats', 'create'] : ['beers', 'stats']
}

export function toStorageTab(
  value: string | undefined,
  tabs: StorageTab[],
): StorageTab {
  return tabs.find((tab) => tab === value) ?? 'beers'
}

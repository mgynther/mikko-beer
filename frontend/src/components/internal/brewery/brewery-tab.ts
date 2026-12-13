import type { Storage } from '../../types/storage/types'
import { storageTitle } from '../storage/storage-title'

type BreweryTab = 'stats' | 'reviews' | 'storage'

interface BreweryTabEntry {
  value: BreweryTab
  title: string
}

export function breweryTabs(
  storages: Storage[] | undefined,
): BreweryTabEntry[] {
  return [
    { value: 'stats', title: 'Stats' },
    { value: 'reviews', title: 'Reviews' },
    { value: 'storage', title: storageTitle(storages) },
  ]
}

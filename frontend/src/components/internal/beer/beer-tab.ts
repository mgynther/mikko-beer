import type { Storage } from '../../types/storage/types'
import { storageTitle } from '../storage/storage-title'

type BeerTab = 'reviews' | 'storage'

interface BeerTabEntry {
  value: BeerTab
  title: string
}

export function beerTabs(storages: Storage[] | undefined): BeerTabEntry[] {
  return [
    { value: 'reviews', title: 'Reviews' },
    { value: 'storage', title: storageTitle(storages) },
  ]
}

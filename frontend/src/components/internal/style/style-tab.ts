import type { Storage } from '../../types/storage/types'
import { storageTitle } from '../storage/storage-title'

type StyleTab = 'stats' | 'reviews' | 'storage'

interface StyleTabEntry {
  value: StyleTab
  title: string
}

export function styleTabs(storages: Storage[] | undefined): StyleTabEntry[] {
  return [
    { value: 'stats', title: 'Stats' },
    { value: 'reviews', title: 'Reviews' },
    { value: 'storage', title: storageTitle(storages) },
  ]
}

import type { Storage } from '../../types/storage/types'
import { countText } from './count-text'

export function storageTitle(storages: Storage[] | undefined): string {
  return storages === undefined ? 'Storage' : `Storage (${countText(storages)})`
}

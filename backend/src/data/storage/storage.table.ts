import type { Generated, Insertable, Selectable, Updateable } from 'kysely'

export interface StorageTable {
  storage_id: Generated<string>
  beer: Generated<string>
  best_before: Date
  container: Generated<string>
  created_at: Generated<Date>
  updated_at: Generated<Date>
  added_at: Generated<Date>
}

export type StorageRow = Selectable<StorageTable>

export type InsertableStorageRow = Insertable<StorageTable>
export type UpdateableStorageRow = Updateable<StorageTable>

export interface DbJoinedStorage {
  storage_id: string
  beer_id: string
  beer_name: string
  breweries: Array<{
    brewery_id: string
    name: string
    country: string | null
  }>
  best_before: Date
  container_id: string
  container_size: string
  container_type: string
  has_review: boolean
  styles: Array<{
    style_id: string
    name: string
  }>
  added_at: Date
}

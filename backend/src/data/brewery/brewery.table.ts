import type { Generated, Insertable, Selectable, Updateable } from 'kysely'

export interface BreweryTable {
  brewery_id: Generated<string>
  name: string
  country: string | null
  created_at: Generated<Date>
  updated_at: Generated<Date>
}

export interface BreweryRelationshipTable {
  parent: string
  child: string
  created_at: Generated<Date>
}

export type BreweryRow = Selectable<BreweryTable>
export type InsertableBreweryRow = Insertable<BreweryTable>
export type UpdateableBreweryRow = Updateable<BreweryTable>

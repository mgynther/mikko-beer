import type { Generated, Insertable, Selectable, Updateable } from 'kysely'

export interface ContainerTable {
  container_id: Generated<string>
  type: string
  size: string
  created_at: Generated<Date>
  updated_at: Generated<Date>
}

export type ContainerRow = Selectable<ContainerTable>

export type InsertableContainerRow = Insertable<ContainerTable>
export type UpdateableContainerRow = Updateable<ContainerTable>

import type { Kysely } from 'kysely'
import { sql } from 'kysely'

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .createTable('brewery_relationship')
    .addColumn('parent', 'uuid', (col) =>
      col.references('brewery.brewery_id').notNull(),
    )
    .addColumn('child', 'uuid', (col) =>
      col.references('brewery.brewery_id').notNull(),
    )
    .addColumn('created_at', 'timestamp', (col) =>
      col.notNull().defaultTo(sql`NOW()`),
    )
    .addUniqueConstraint('brewery_relationship_parent_child_key', [
      'parent',
      'child',
    ])
    .addCheckConstraint(
      'brewery_relationship_parent_child_check',
      sql`parent != child`,
    )
    .execute()

  await db.schema
    .createIndex('brewery_relationship_child_index')
    .on('brewery_relationship')
    .column('child')
    .execute()
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema.dropTable('brewery_relationship').execute()
}

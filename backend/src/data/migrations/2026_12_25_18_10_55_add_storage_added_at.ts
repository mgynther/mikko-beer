import type { Kysely } from 'kysely'
import { sql } from 'kysely'

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .alterTable('storage')
    .addColumn('added_at', 'timestamp', (col) => col.defaultTo(sql`NOW()`))
    .execute()
  await db
    .updateTable('storage')
    .set({ added_at: sql`created_at` })
    .execute()
  await db.schema
    .alterTable('storage')
    .alterColumn('added_at', (col) => col.setNotNull())
    .execute()
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema.alterTable('storage').dropColumn('added_at').execute()
}

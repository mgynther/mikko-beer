import type { Kysely } from 'kysely'

// Each created_at has defaulted to NOW() since its table was created and is
// never written, so no row is without one.
const tables = [
  'beer',
  'beer_brewery',
  'beer_style',
  'brewery',
  'container',
  'location',
  'storage',
  'style',
  'user',
]

export async function up(db: Kysely<any>): Promise<void> {
  for (const table of tables) {
    /* eslint-disable-next-line no-await-in-loop --
     * Schema changes run one at a time in the migration's transaction.
     */
    await db.schema
      .alterTable(table)
      .alterColumn('created_at', (col) => col.setNotNull())
      .execute()
  }
}

export async function down(db: Kysely<any>): Promise<void> {
  for (const table of tables) {
    /* eslint-disable-next-line no-await-in-loop --
     * Schema changes run one at a time in the migration's transaction.
     */
    await db.schema
      .alterTable(table)
      .alterColumn('created_at', (col) => col.dropNotNull())
      .execute()
  }
}

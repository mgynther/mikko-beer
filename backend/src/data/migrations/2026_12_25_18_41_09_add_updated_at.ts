import type { Kysely } from 'kysely'
import { sql } from 'kysely'

const tables = [
  'beer',
  'brewery',
  'container',
  'location',
  'review',
  'storage',
  'style',
]

// PostgreSQL calls a trigger function only from a trigger, so this runs for
// the tables below and for nothing else.
const createFunction = sql`
  CREATE FUNCTION set_updated_at() RETURNS trigger AS $$
  BEGIN
    NEW.updated_at := NOW();
    RETURN NEW;
  END;
  $$ LANGUAGE plpgsql`

export async function up(db: Kysely<any>): Promise<void> {
  await createFunction.execute(db)
  for (const table of tables) {
    /* eslint-disable-next-line no-await-in-loop --
     * Schema changes run one at a time in the migration's transaction.
     */
    await db.schema
      .alterTable(table)
      .addColumn('updated_at', 'timestamp')
      .execute()
    // Existing rows have no record of updates. The trigger comes after the
    // copy so that the copy does not count as one.
    /* eslint-disable-next-line no-await-in-loop --
     * Schema changes run one at a time in the migration's transaction.
     */
    await db
      .updateTable(table)
      .set({ updated_at: sql`created_at` })
      .execute()
    /* eslint-disable-next-line no-await-in-loop --
     * Schema changes run one at a time in the migration's transaction.
     */
    await db.schema
      .alterTable(table)
      .alterColumn('updated_at', (col) => col.setNotNull())
      .execute()
    const createTrigger = sql`
      CREATE TRIGGER ${sql.id(`${table}_set_updated_at`)}
      BEFORE INSERT OR UPDATE ON ${sql.id(table)}
      FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
    /* eslint-disable-next-line no-await-in-loop --
     * Schema changes run one at a time in the migration's transaction.
     */
    await createTrigger.execute(db)
  }
}

export async function down(db: Kysely<any>): Promise<void> {
  for (const table of tables) {
    const dropTrigger = sql`
      DROP TRIGGER ${sql.id(`${table}_set_updated_at`)} ON ${sql.id(table)}`
    /* eslint-disable-next-line no-await-in-loop --
     * Schema changes run one at a time in the migration's transaction.
     */
    await dropTrigger.execute(db)
    /* eslint-disable-next-line no-await-in-loop --
     * Schema changes run one at a time in the migration's transaction.
     */
    await db.schema.alterTable(table).dropColumn('updated_at').execute()
  }
  await sql`DROP FUNCTION set_updated_at()`.execute(db)
}

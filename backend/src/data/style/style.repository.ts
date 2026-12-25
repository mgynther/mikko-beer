import { sql } from 'kysely'

import type { Database, Transaction } from '../database.js'
import type { StyleRow, StyleRelationshipRow } from './style.table.js'
import { contains } from '../record.js'

export interface NewStyle {
  name: string
}

export interface Style {
  id: string
  name: string
}

export async function insertStyle(
  trx: Transaction,
  style: NewStyle,
): Promise<Style> {
  const insertedStyle = await trx
    .trx()
    .insertInto('style')
    .values(style)
    .returningAll()
    .executeTakeFirstOrThrow()

  return toStyle(insertedStyle)
}

export interface StyleRelationship {
  parent: string
  child: string
}

export async function insertStyleRelationships(
  trx: Transaction,
  styleRelationships: StyleRelationship[],
): Promise<StyleRelationship[]> {
  const insertedStyleRelationships = await trx
    .trx()
    .insertInto('style_relationship')
    .values(styleRelationships)
    .returningAll()
    .execute()

  return insertedStyleRelationships.map((relationship) => ({
    parent: relationship.parent,
    child: relationship.child,
  }))
}

export async function deleteStyleChildRelationships(
  trx: Transaction,
  childStyleId: string,
): Promise<void> {
  await trx
    .trx()
    .deleteFrom('style_relationship')
    .where('style_relationship.child', '=', childStyleId)
    .execute()
}

// Holds off another lock like it and every write to the table until the
// transaction ends, and lets reads through. At READ COMMITTED, which the
// transactions run at, each statement after the lock is granted sees all the
// relationships committed before it, so a check that reads them then works on
// the current hierarchy.
export async function lockStyleRelationships(trx: Transaction): Promise<void> {
  await sql`LOCK TABLE style_relationship IN SHARE ROW EXCLUSIVE MODE`.execute(
    trx.trx(),
  )
}

export async function listStyleRelationships(
  trx: Transaction,
): Promise<StyleRelationshipRow[]> {
  return await trx
    .trx()
    .selectFrom('style_relationship')
    .select(['parent', 'child'])
    .execute()
}

export async function updateStyle(
  trx: Transaction,
  style: Style,
): Promise<Style | undefined> {
  const updatedStyle = await trx
    .trx()
    .updateTable('style')
    .set({
      name: style.name,
    })
    .where('style_id', '=', style.id)
    .returningAll()
    .executeTakeFirst()

  if (updatedStyle === undefined) return undefined

  return toStyle(updatedStyle)
}

export interface StyleWithParentsAndChildren extends Style {
  children: Style[]
  parents: Style[]
}

export async function findStyleById(
  db: Database,
  id: string,
): Promise<StyleWithParentsAndChildren | undefined> {
  const stylePromise = db
    .getDb()
    .selectFrom('style')
    .where('style_id', '=', id)
    .selectAll('style')
    .executeTakeFirst()

  const childrenPromise = db
    .getDb()
    .selectFrom('style_relationship')
    .innerJoin('style', 'style_relationship.child', 'style.style_id')
    .where('style_relationship.parent', '=', id)
    .selectAll('style')
    .execute()

  const parentsPromise = db
    .getDb()
    .selectFrom('style_relationship')
    .innerJoin('style', 'style_relationship.parent', 'style.style_id')
    .where('style_relationship.child', '=', id)
    .selectAll('style')
    .execute()

  const [style, children, parents] = await Promise.all([
    stylePromise,
    childrenPromise,
    parentsPromise,
  ])

  if (style === undefined) return undefined

  return {
    id: style.style_id,
    name: style.name,
    children: children
      .map((child) => ({
        id: child.style_id,
        name: child.name,
      }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    parents: parents
      .map((parent) => ({
        id: parent.style_id,
        name: parent.name,
      }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  }
}

export async function lockStyles(
  trx: Transaction,
  keys: string[],
): Promise<string[]> {
  const styles = await trx
    .trx()
    .selectFrom('style')
    .where('style_id', 'in', keys)
    .select('style_id')
    .forUpdate()
    .execute()

  return styles.map((style) => style.style_id)
}

export interface StyleWithParentIds extends Style {
  parents: string[]
}

export async function listStyles(db: Database): Promise<StyleWithParentIds[]> {
  const styles = await db
    .getDb()
    .selectFrom('style')
    .leftJoin(
      'style_relationship',
      'style.style_id',
      'style_relationship.child',
    )
    .leftJoin(
      'style as parent_style',
      'style_relationship.parent',
      'parent_style.style_id',
    )
    .select([
      'style.style_id',
      'style.name',
      'style.created_at',
      'style_relationship.parent as parent',
    ])
    .orderBy('style.name')
    .orderBy('parent_style.name')
    .execute()

  const styleMap: Record<string, StyleWithParentIds> = {}
  const styleArray: StyleWithParentIds[] = []
  styles.forEach((style) => {
    const parent: string | null = style.parent
    if (contains(styleMap, style.style_id)) {
      if (parent !== null) {
        styleMap[style.style_id].parents = [
          ...styleMap[style.style_id].parents,
          parent,
        ]
      }
    } else {
      styleMap[style.style_id] = {
        id: style.style_id,
        name: style.name,
        parents: parent === null ? [] : [parent],
      }
      styleArray.push(styleMap[style.style_id])
    }
  })

  return styleArray
}

function toStyle(row: StyleRow): Style {
  return {
    id: row.style_id,
    name: row.name,
  }
}

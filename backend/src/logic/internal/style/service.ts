import type {
  CreateStyleIf,
  CreateStyleRequest,
  StyleRelationship,
  StyleWithParentsAndChildren,
  StyleWithParentIds,
  UpdateStyleRequest,
  UpdateStyleIf,
} from '../../style/style.js'

import {
  cyclicRelationshipError,
  parentStyleNotFoundError,
  styleNotFoundError,
} from '../../errors.js'
import type { log } from '../../log.js'
import { createsCycle } from '../graph/creates-cycle.js'
import { areKeysEqual } from '../../internal/key.js'
import type { LockIds } from '../../db.js'

export async function createStyle(
  createStyleIf: CreateStyleIf,
  request: CreateStyleRequest,
  log: log,
): Promise<StyleWithParentIds> {
  log(
    'INFO',
    'create style with name',
    request.name,
    'and parents',
    request.parents,
  )
  const styleId = 'validation id for new style'

  await createStyleIf.lockRelationships()
  if (request.parents.length > 0) {
    await lockParents(createStyleIf.lockStyles, request.parents)
  }

  const allRelationships = await createStyleIf.listAllRelationships()
  validateRelationships(allRelationships, styleId, request.parents)

  const style = await createStyleIf.create({
    name: request.name,
  })

  if (request.parents.length > 0) {
    await createStyleIf.insertParents(style.id, request.parents)
  }

  log('INFO', 'created style', style.id)
  return {
    ...style,
    parents: request.parents,
  }
}

export async function updateStyle(
  updateStyleIf: UpdateStyleIf,
  styleId: string,
  request: UpdateStyleRequest,
  log: log,
): Promise<StyleWithParentIds> {
  log('INFO', 'update style', styleId)
  await updateStyleIf.lockRelationships()
  if (request.parents.length > 0) {
    await lockParents(updateStyleIf.lockStyles, request.parents)
  }
  const allRelationships = await updateStyleIf.listAllRelationships()
  validateRelationships(allRelationships, styleId, request.parents)

  const style = await updateStyleIf.update({
    id: styleId,
    name: request.name,
  })
  if (style === undefined) throw styleNotFoundError(styleId)

  const promises = [updateStyleIf.deleteStyleChildRelationships(styleId)]
  if (request.parents.length > 0) {
    promises.push(updateStyleIf.insertParents(style.id, request.parents))
  }
  await Promise.all(promises)

  log('INFO', 'updated style', style.id)
  return {
    ...style,
    parents: request.parents,
  }
}

export async function findStyleById(
  find: (id: string) => Promise<StyleWithParentsAndChildren | undefined>,
  styleId: string,
  log: log,
): Promise<StyleWithParentsAndChildren> {
  log('INFO', 'find style', styleId)
  const style = await find(styleId)

  if (style === undefined) throw styleNotFoundError(styleId)

  return style
}

export async function listStyles(
  list: () => Promise<StyleWithParentIds[]>,
  log: log,
): Promise<StyleWithParentIds[]> {
  log('INFO', 'list styles')
  return await list()
}

function validateRelationships(
  allRelationships: StyleRelationship[],
  styleId: string,
  parents: string[],
): void {
  if (createsCycle(allRelationships, styleId, parents)) {
    throw cyclicRelationshipError
  }
}

async function lockParents(
  lockStyles: LockIds,
  parentKeys: string[],
): Promise<void> {
  const lockedParents = await lockStyles(parentKeys)
  if (!areKeysEqual(lockedParents, parentKeys)) {
    throw parentStyleNotFoundError
  }
}

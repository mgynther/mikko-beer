import { suite, test } from '../../../test.js'

import {
  cyclicRelationshipError,
  parentStyleNotFoundError,
  styleNotFoundError,
} from '../../../../src/logic/errors.js'
import type {
  Style,
  CreateStyleRequest,
  UpdateStyleRequest,
  NewStyle,
  StyleRelationship,
  CreateStyleIf,
  UpdateStyleIf,
} from '../../../../src/logic/style/style.js'
import * as styleService from '../../../../src/logic/internal/style/service.js'

import { dummyLog as log } from '../../dummy-log.js'
import { expectReject } from '../../controller-error-helper.js'
import { assertDeepEqual, assertEqual } from '../../../assert.js'
import {
  buildStyle,
  buildStyleWithParentIds,
  buildStyleWithParentsAndChildren,
} from '../../style/builders.js'

const style = buildStyle({ id: '71dcc323-7e59-4122-9afa-d4ffc484dee6' })

// A style that is its own parent is a cycle.
const parentStyle = buildStyle({ id: '0ba08b98-44af-46ea-b88d-35f01764b638' })

const createWithParentRequest: CreateStyleRequest = {
  name: style.name,
  parents: [parentStyle.id],
}

const updateWithParentRequest: UpdateStyleRequest = {
  name: style.name,
  parents: [parentStyle.id],
}

suite('style service unit tests', () => {
  async function create(newStyle: NewStyle) {
    const result = {
      id: style.id,
      name: style.name,
    }
    assertDeepEqual(newStyle, { name: style.name })
    return result
  }

  async function lockParent(parents: string[]) {
    assertDeepEqual(parents, [parentStyle.id])
    return [parentStyle.id]
  }

  async function noParentLocking() {
    await notCalled()
    return []
  }

  async function lockRelationships(): Promise<void> {}

  async function noRelationships(): Promise<StyleRelationship[]> {
    return []
  }

  async function notCalled(): Promise<void> {
    throw new Error('not to be called')
  }

  async function insertRelationship(
    styleId: string,
    parents: string[],
  ): Promise<void> {
    assertEqual(styleId, style.id)
    assertDeepEqual(parents, [parentStyle.id])
  }

  test('create style without parents', async () => {
    const request: CreateStyleRequest = {
      name: style.name,
      parents: [],
    }
    const createStyleIf: CreateStyleIf = {
      lockRelationships,
      create,
      insertParents: notCalled,
      listAllRelationships: noRelationships,
      lockStyles: async function (): Promise<string[]> {
        await notCalled()
        return []
      },
    }
    const result = await styleService.createStyle(createStyleIf, request, log)
    assertDeepEqual(result, {
      id: style.id,
      name: style.name,
      parents: [],
    })
  })

  test('create style with parent', async () => {
    const createIf: CreateStyleIf = {
      lockRelationships,
      create,
      lockStyles: lockParent,
      insertParents: insertRelationship,
      listAllRelationships: noRelationships,
    }
    const result = await styleService.createStyle(
      createIf,
      createWithParentRequest,
      log,
    )
    assertDeepEqual(result, {
      id: style.id,
      name: style.name,
      parents: [parentStyle.id],
    })
  })

  test('fail to create style with invalid parent', async () => {
    const createIf: CreateStyleIf = {
      lockRelationships,
      create,
      lockStyles: async () => {
        return []
      },
      insertParents: insertRelationship,
      listAllRelationships: noRelationships,
    }
    await expectReject(async () => {
      await styleService.createStyle(createIf, createWithParentRequest, log)
    }, parentStyleNotFoundError)
  })

  test('fail to create with existing cyclic relationship', async () => {
    const request: CreateStyleRequest = {
      name: style.name,
      parents: [parentStyle.id],
    }
    const createIf: CreateStyleIf = {
      lockRelationships,
      create,
      lockStyles: lockParent,
      insertParents: notCalled,
      listAllRelationships: async function (): Promise<StyleRelationship[]> {
        const id1 = '22f915bc-2202-4b16-b39f-cceff957833d'
        const id2 = '60e3102f-c333-49a8-b956-10095e963ccc'
        return [
          { child: id1, parent: id2 },
          { child: id2, parent: id1 },
        ]
      },
    }
    await expectReject(async () => {
      await styleService.createStyle(createIf, request, log)
    }, cyclicRelationshipError)
  })

  test('create locks the relationships before the parents and reading them', async () => {
    const events: string[] = []
    const createIf: CreateStyleIf = {
      create,
      lockRelationships: async () => {
        events.push('relationships locked')
      },
      lockStyles: async (parents: string[]) => {
        events.push('parents locked')
        return parents
      },
      insertParents: insertRelationship,
      listAllRelationships: async () => {
        events.push('relationships read')
        return []
      },
    }
    await styleService.createStyle(createIf, createWithParentRequest, log)
    assertDeepEqual(events, [
      'relationships locked',
      'parents locked',
      'relationships read',
    ])
  })

  async function deleteStyleChildRelationships(styleId: string): Promise<void> {
    assertEqual(styleId, style.id)
  }

  async function update(updateStyle: Style) {
    assertDeepEqual(updateStyle, style)
    return updateStyle
  }

  test('update without parents', async () => {
    const request: UpdateStyleRequest = {
      name: style.name,
      parents: [],
    }
    const updateIf: UpdateStyleIf = {
      lockRelationships,
      update,
      lockStyles: noParentLocking,
      insertParents: notCalled,
      deleteStyleChildRelationships,
      listAllRelationships: noRelationships,
    }
    const result = await styleService.updateStyle(
      updateIf,
      style.id,
      request,
      log,
    )
    assertDeepEqual(result, {
      id: style.id,
      name: style.name,
      parents: [],
    })
  })

  test('update with parent', async () => {
    const updateIf: UpdateStyleIf = {
      lockRelationships,
      update,
      lockStyles: lockParent,
      insertParents: insertRelationship,
      deleteStyleChildRelationships,
      listAllRelationships: noRelationships,
    }
    const result = await styleService.updateStyle(
      updateIf,
      style.id,
      updateWithParentRequest,
      log,
    )
    assertDeepEqual(result, {
      id: style.id,
      name: style.name,
      parents: [parentStyle.id],
    })
  })

  // Its relationships are left alone, as there is no style to have them.
  test('fail to update style that does not exist', async () => {
    const updateIf: UpdateStyleIf = {
      lockRelationships,
      update: async () => undefined,
      lockStyles: lockParent,
      insertParents: notCalled,
      deleteStyleChildRelationships: notCalled,
      listAllRelationships: noRelationships,
    }
    await expectReject(async () => {
      await styleService.updateStyle(
        updateIf,
        style.id,
        updateWithParentRequest,
        log,
      )
    }, styleNotFoundError(style.id))
  })

  test('fail to update with invalid parent', async () => {
    const updateIf: UpdateStyleIf = {
      lockRelationships,
      update,
      lockStyles: async () => {
        return []
      },
      insertParents: insertRelationship,
      deleteStyleChildRelationships,
      listAllRelationships: noRelationships,
    }
    await expectReject(async () => {
      await styleService.updateStyle(
        updateIf,
        style.id,
        updateWithParentRequest,
        log,
      )
    }, parentStyleNotFoundError)
  })

  test('fail to update with existing cyclic relationship', async () => {
    const request: UpdateStyleRequest = {
      name: style.name,
      parents: [parentStyle.id],
    }
    const updateIf: UpdateStyleIf = {
      lockRelationships,
      update,
      lockStyles: lockParent,
      insertParents: notCalled,
      deleteStyleChildRelationships: notCalled,
      listAllRelationships: async function (): Promise<StyleRelationship[]> {
        const id1 = '22f915bc-2202-4b16-b39f-cceff957833d'
        const id2 = '60e3102f-c333-49a8-b956-10095e963ccc'
        return [
          { child: id1, parent: id2 },
          { child: id2, parent: id1 },
        ]
      },
    }
    await expectReject(async () => {
      await styleService.updateStyle(updateIf, style.id, request, log)
    }, cyclicRelationshipError)
  })

  test('update locks the relationships before the parents and reading them', async () => {
    const events: string[] = []
    const updateIf: UpdateStyleIf = {
      update,
      lockRelationships: async () => {
        events.push('relationships locked')
      },
      lockStyles: async (parents: string[]) => {
        events.push('parents locked')
        return parents
      },
      insertParents: insertRelationship,
      deleteStyleChildRelationships,
      listAllRelationships: async () => {
        events.push('relationships read')
        return []
      },
    }
    await styleService.updateStyle(
      updateIf,
      style.id,
      updateWithParentRequest,
      log,
    )
    assertDeepEqual(events, [
      'relationships locked',
      'parents locked',
      'relationships read',
    ])
  })

  test('find style', async () => {
    const found = buildStyleWithParentsAndChildren()
    const finder = async (styleId: string) => {
      assertEqual(styleId, found.id)
      return found
    }
    const result = await styleService.findStyleById(finder, found.id, log)
    assertDeepEqual(result, found)
  })

  test('fail to find style with unknown id', async () => {
    const id = '76cac82a-58a6-4978-8a00-1de381df032f'
    const finder = async (searchId: string) => {
      assertEqual(searchId, id)
      return undefined
    }
    await expectReject(async () => {
      await styleService.findStyleById(finder, id, log)
    }, styleNotFoundError(id))
  })

  test('list styles', async () => {
    const listed = buildStyleWithParentIds()
    const lister = async () => {
      return [listed]
    }
    const result = await styleService.listStyles(lister, log)
    assertDeepEqual(result, [listed])
  })
})

import { suite, test } from '../../../test.js'

import { createsCycle } from '../../../../src/logic/internal/graph/creates-cycle.js'
import { assertEqual } from '../../../assert.js'

suite('graph creates cycle unit tests', () => {
  const ale = {
    id: '7b6af078-0b6d-4171-8818-0288da190480',
    name: 'Ale',
  }
  const ipa = {
    id: 'b38805f4-b401-46aa-b536-7023cf7cb7ed',
    name: 'IPA',
  }
  const neipa = {
    id: 'b16cbbfa-ac18-44e0-806e-ed7df7b64b2d',
    name: 'NEIPA',
  }
  const relationships = [
    {
      child: neipa.id,
      parent: ipa.id,
    },
    {
      child: ipa.id,
      parent: ale.id,
    },
  ]

  test('no cycle when the new parents keep the hierarchy acyclic', () => {
    assertEqual(createsCycle(relationships, neipa.id, [ipa.id]), false)
  })

  test('cycle when a new parent is a descendant', () => {
    assertEqual(createsCycle(relationships, ale.id, [neipa.id]), true)
  })

  test('cycle when a new parent is the child itself', () => {
    assertEqual(createsCycle(relationships, ipa.id, [ipa.id]), true)
  })

  test('no cycle when the replaced parents would have closed one', () => {
    const cyclic = [...relationships, { child: ale.id, parent: neipa.id }]
    assertEqual(createsCycle(cyclic, ale.id, []), false)
  })

  test('no cycle with no edges and no parents', () => {
    assertEqual(createsCycle([], ale.id, []), false)
  })
})

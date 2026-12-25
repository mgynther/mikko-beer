import { suite, test } from '../../../test.js'
import { assertEqual } from '../../../assert.js'
import { hasCycle } from '../../../../src/logic/internal/graph/has-cycle.js'
import type { Edge } from '../../../../src/logic/internal/graph/edge.js'

suite('graph cycle unit tests', () => {
  // The nodes are ids in the application. Style names read more easily, and
  // their hierarchy is a real one.
  const ale = 'ale'
  const ipa = 'ipa'
  const americanIpa = 'american ipa'
  const hazyIpa = 'hazy ipa'
  const neipa = 'neipa'
  const westCoastIpa = 'west coast ipa'

  test('no cycle in no relationships', () => {
    assertEqual(hasCycle([]), false)
  })

  test('cycle in self relationship', () => {
    assertEqual(hasCycle([{ parent: 'same', child: 'same' }]), true)
  })

  const basicRelationships: Edge[] = [
    {
      parent: ale,
      child: ipa,
    },
  ]
  test('no cycle in single relationship', () => {
    assertEqual(hasCycle(basicRelationships), false)
  })

  test('cycle in simple cycle', () => {
    assertEqual(
      hasCycle([
        { parent: '1', child: '2' },
        { parent: '2', child: '1' },
      ]),
      true,
    )
  })

  const threeLevelRelationships: Edge[] = [
    ...basicRelationships,
    {
      parent: ipa,
      child: americanIpa,
    },
  ]

  test('no cycle in three level relationship', () => {
    assertEqual(hasCycle(threeLevelRelationships), false)
  })

  const commonParentRelationships: Edge[] = [
    ...threeLevelRelationships,
    {
      parent: americanIpa,
      child: westCoastIpa,
    },
    {
      parent: americanIpa,
      child: neipa,
    },
  ]

  test('no cycle in common parent relationship', () => {
    assertEqual(hasCycle(commonParentRelationships), false)
  })

  const diamondRelationships: Edge[] = [
    ...commonParentRelationships,
    {
      parent: ipa,
      child: hazyIpa,
    },
    {
      parent: hazyIpa,
      child: neipa,
    },
  ]

  test('no cycle in diamond relationships', () => {
    assertEqual(hasCycle(diamondRelationships), false)
  })

  test('cycle in complex graph', () => {
    const relationships = [
      ...diamondRelationships,
      {
        parent: neipa,
        child: ale,
      },
    ]
    assertEqual(hasCycle(relationships), true)
  })
})

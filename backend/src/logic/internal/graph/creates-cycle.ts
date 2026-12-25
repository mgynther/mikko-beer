import type { Edge } from './edge.js'
import { hasCycle } from './has-cycle.js'

// Whether replacing the parents of child with the given ones makes the
// hierarchy cyclic.
export function createsCycle(
  edges: Edge[],
  child: string,
  parents: string[],
): boolean {
  const replaced: Edge[] = [
    ...edges.filter((edge: Edge) => edge.child !== child),
    ...parents.map((parent: string): Edge => ({ parent, child })),
  ]
  return hasCycle(replaced)
}

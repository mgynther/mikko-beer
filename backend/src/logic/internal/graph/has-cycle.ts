import type { Edge } from './edge.js'

// See:
// https://en.wikipedia.org/wiki/Topological_sorting
// https://en.wikipedia.org/wiki/Depth-first_search
export function hasCycle(edges: Edge[]): boolean {
  const childrenMap: Map<string, string[]> = new Map()
  const nodes: Set<string> = new Set()

  edges.forEach((edge) => {
    const children: string[] = childrenMap.get(edge.parent) ?? []
    children.push(edge.child)
    childrenMap.set(edge.parent, children)
    nodes.add(edge.parent)
    nodes.add(edge.child)
  })

  // Set for already checked and cycle free parts of the full graph. There are
  // no cycles in these nodes and their children, parents are not considered
  // which means every node needs to be checked. However, this set makes search
  // trivial when visiting the same parts of the graph again. Upon finding a
  // cycle this set will likely be incorrect but assuming recursion is stopped
  // it does not matter as long as reporting the cycles back is not needed.
  const cycleFreeNodesInChildren: Set<string> = new Set()
  // Work stack for current traversal. Will be pushed and popped as needed,
  // pushed on visiting a node and popped when finding a node and its children
  // cycle free. Enables finding cycles by storing already visited nodes in
  // the current traversal.
  const visitedNodeStack: Set<string> = new Set()

  // Recursive function to traverse all paths into children of each node, one
  // node at a time. Cycle free nodes will be book-kept so the same paths are
  // not walked multiple times. Book-keeping on visited nodes enables finding a
  // cycle when there is one. Upon finding a cycle recursion will simply unfold.
  function hasCycleFrom(node: string): boolean {
    if (visitedNodeStack.has(node)) {
      return true
    }
    if (cycleFreeNodesInChildren.has(node)) {
      return false
    }
    visitedNodeStack.add(node)
    const children: string[] = childrenMap.get(node) ?? []
    for (const child of children) {
      if (hasCycleFrom(child)) {
        return true
      }
    }
    visitedNodeStack.delete(node)
    cycleFreeNodesInChildren.add(node)
    return false
  }

  for (const node of nodes) {
    if (hasCycleFrom(node)) {
      return true
    }
  }

  return false
}

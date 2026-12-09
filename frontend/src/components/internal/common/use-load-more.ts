import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { createErrorLogger } from '../error-logger'

interface LoadMoreProps<T> {
  // Describes the last page that arrived, so a retry does not ask it.
  hasMore: boolean
  // The caller's reason not to start a request yet. The hook's own request
  // does not depend on it, having a lock of its own.
  isLoading: boolean
  items: T[] | undefined
  // Changes whenever the caller starts the list afresh; undefined for a list
  // that never does. A reset that empties a list already empty changes no
  // items, so only the key tells of it.
  resetKey: string | undefined
  loadPage: (skip: number) => Promise<T[]>
  setItems: (update: (current: T[] | undefined) => T[] | undefined) => void
}

interface LoadMore {
  checkLoad: () => void
  retry: (() => void) | undefined
}

// Identifies the list a page failed on.
interface Failure<T> {
  items: T[] | undefined
  resetKey: string | undefined
}

function isFailureOf<T>(
  failure: Failure<T> | undefined,
  props: LoadMoreProps<T>,
): boolean {
  if (failure === undefined) return false
  return failure.items === props.items && failure.resetKey === props.resetKey
}

// Loads the pages of an infinitely scrolling list: which rows to ask for,
// which list the rows that come back belong to, and when to stop asking.
//
// Observing the end of the content reports its intersection straight away,
// so the callback runs on every re-subscribe as well as on every scroll. Two
// things follow from that.
//
// The guard against asking twice is a ref, not state captured by the
// callback: between a request starting and React rendering it, captured
// state still says nothing is in flight, and the same page is asked for
// twice.
//
// A failed page stops the loading until the user retries. The request
// ending re-subscribes the callback while the end of the content is still in
// view, so without the stop a failing page is asked for again as fast as it
// fails.
export function useLoadMore<T>(props: LoadMoreProps<T>): LoadMore {
  const isLoadingRef = useRef(false)
  // A ref for the same reason as the lock: the callback the sentinel holds
  // must see a failure before React has rendered it. The state is what
  // renders it.
  const failureRef = useRef<Failure<T> | undefined>(undefined)
  const [failure, setFailure] = useState<Failure<T> | undefined>(undefined)
  // The callback the sentinel holds outlives the render that made it, so it
  // reads what it needs from here rather than from a closure.
  //
  // A layout effect rather than an ordinary one, because an ordinary one is
  // run after the commit rather than as part of it. The sentinel can come
  // into view in that gap, and a callback reading a list one page shorter
  // than the one on the screen asks for a page the list already has.
  const latest = useRef(props)
  useLayoutEffect(() => {
    latest.current = props
    if (
      failureRef.current !== undefined &&
      !isFailureOf(failureRef.current, props)
    ) {
      failureRef.current = undefined
      setFailure(undefined)
    }
  })

  const startLoad = useCallback((): void => {
    const { items, loadPage, resetKey, setItems } = latest.current
    isLoadingRef.current = true
    const skip = items?.length ?? 0
    const load = async (): Promise<void> => {
      try {
        const page = await loadPage(skip)
        if (latest.current.resetKey !== resetKey) return
        setItems((current) => {
          if ((current?.length ?? 0) !== skip) return current
          // A new array even for an empty page: the render it causes is how
          // the caller gets to say the list has ended.
          return [...(current ?? []), ...page]
        })
      } catch (error) {
        const failed: Failure<T> = { items, resetKey }
        failureRef.current = failed
        setFailure(failed)
        throw error
      } finally {
        isLoadingRef.current = false
      }
    }
    load().catch(createErrorLogger('loading a page failed', console.error))
  }, [])

  const checkLoad = useCallback((): void => {
    const { hasMore, isLoading } = latest.current
    if (isFailureOf(failureRef.current, latest.current)) return
    if (isLoadingRef.current) return
    if (isLoading) return
    if (!hasMore) return
    startLoad()
  }, [startLoad])

  const retry = useCallback((): void => {
    failureRef.current = undefined
    setFailure(undefined)
    if (isLoadingRef.current) return
    if (latest.current.isLoading) return
    startLoad()
  }, [startLoad])

  return { checkLoad, retry: isFailureOf(failure, props) ? retry : undefined }
}

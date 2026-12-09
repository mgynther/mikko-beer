import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { createErrorLogger } from '../error-logger'

interface LoadMoreProps<T> {
  // Whether the list has a page left to load. The lists answer this from
  // what their last request returned, which is theirs to know.
  hasMore: boolean
  // The caller's own reason not to start a request yet, such as a filter
  // change that is still being debounced. The request this started is not
  // one of those reasons; that one is held by the lock below.
  isLoading: boolean
  items: T[] | undefined
  // Changes whenever the caller starts the list afresh, such as on a new sort
  // or filter; undefined for a list that never does. A reset that empties a
  // list already empty changes no items, so this is what tells of it.
  resetKey: string | undefined
  loadPage: (skip: number) => Promise<T[]>
  setItems: (update: (current: T[] | undefined) => T[] | undefined) => void
}

interface LoadMore {
  // What the end of the content coming into view calls.
  checkLoad: () => void
  // Defined while the last page of this list failed, and nothing loads until
  // it is called or the list is reset.
  retry: (() => void) | undefined
}

// The list a page failed on: a failure is the list's, and a reset leaves it
// behind.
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

// What every infinitely scrolling list has to get right about loading a
// page, in one place rather than in each of them: which rows to ask for,
// which list the rows that come back belong to, and when to stop asking.
//
// Three things went wrong while each list did this for itself.
//
// The guard against asking twice was `isLoading` as the last render saw it,
// captured in the effect that subscribed the callback. Observing an element
// reports its current intersection straight away, so the callback runs on
// every re-subscribe as well as on every scroll, and between a request
// being made and React rendering that one is in flight the captured value
// still says none is. The lock here is a ref, which is true from the
// moment the request starts, whatever React has rendered.
//
// The page was then added to the list the closure had captured, and nothing
// tied a response to the state it had been asked for. A response landing
// after a sort or a filter had reset the list wrote its page on top of a
// list that no longer existed, and the next skip, counted from the length
// that left behind, asked for rows the list already held. That is how the
// same row came to be in the table twice. The skip a page was asked for is
// therefore checked against the list it is about to be added to, and a page
// that no longer follows it is dropped.
//
// A failed page was asked for again as fast as it failed: the request
// ending re-subscribes the callback, and the end of the content is still in
// view. A failure therefore stops the loading until the user asks for it
// again, and a retry does not ask `hasMore`, which describes the last page
// that arrived rather than the one that did not. A reset starts a list that
// has not failed, so it loads on its own again.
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
    // Forgotten rather than only ignored, or a list reset back to the key
    // and the items it failed with would fail again without asking.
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
          // The list moved on while the page was on its way: it was reset,
          // or another response was added to it first. The page is a page
          // of a list that is not this one any more.
          if ((current?.length ?? 0) !== skip) return current
          // An empty page is added as well, as a new array rather than the
          // one that is already there. Its own emptiness is not what ends
          // the list - the caller works that out from what the request
          // returned - so the render this causes is what the caller needs
          // in order to say so.
          return [...(current ?? []), ...page]
        })
      } catch (error) {
        // Belongs to the list the page was asked for, which may have been
        // reset while the page was on its way.
        const failed: Failure<T> = { items, resetKey }
        failureRef.current = failed
        setFailure(failed)
        throw error
      } finally {
        isLoadingRef.current = false
      }
    }
    // The user is told that loading failed; the console is where the reason
    // goes.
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
    // Clearing the failure is enough while the caller is not ready: the
    // sentinel asks again once it is.
    if (latest.current.isLoading) return
    startLoad()
  }, [startLoad])

  return { checkLoad, retry: isFailureOf(failure, props) ? retry : undefined }
}

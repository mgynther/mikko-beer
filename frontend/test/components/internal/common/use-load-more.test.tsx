import { test } from '../../../test'
import { assertDeepEqual } from '../../../assert'
import { mockFunction } from '../../../mock'
import { act, render, waitFor } from '../../../render'
import type React from 'react'
import { useState } from 'react'

import { setupUser } from '../../../user-event'
import { answersInTurn } from '../../answers-in-turn'

import { useLoadMore } from '../../../../src/components/internal/common/use-load-more'

// The sentinel at the end of the content is a button here: clicking it is the
// end of the content coming into view.
const scroll = 'scroll'
const reset = 'reset'
const retry = 'retry'
const retryTwice = 'retry twice'
const notLoaded = 'not loaded'

interface Props {
  hasMore: boolean
  isLoading: boolean
  resetKey: string | undefined
  loadPage: (skip: number) => Promise<string[]>
}

function LoadMore(props: Props): React.JSX.Element {
  const [items, setItems] = useState<string[] | undefined>(undefined)
  const { checkLoad, retry: retryLoad } = useLoadMore({
    hasMore: props.hasMore,
    isLoading: props.isLoading,
    items,
    loadPage: props.loadPage,
    resetKey: props.resetKey,
    setItems,
  })
  return (
    <div>
      <button
        onClick={() => {
          checkLoad()
        }}
      >
        {scroll}
      </button>
      <button
        onClick={() => {
          setItems(() => undefined)
        }}
      >
        {reset}
      </button>
      {retryLoad !== undefined && (
        <>
          <button onClick={retryLoad}>{retry}</button>
          <button
            onClick={() => {
              retryLoad()
              retryLoad()
            }}
          >
            {retryTwice}
          </button>
        </>
      )}
      <div>{items === undefined ? notLoaded : `items: ${items.join(' ')}`}</div>
    </div>
  )
}

interface Deferred {
  page: Promise<string[]>
  resolve: (page: string[]) => void
}

function deferredPage(): Deferred {
  let resolve: (page: string[]) => void = () => undefined
  const page = new Promise<string[]>((res) => {
    resolve = res
  })
  return { page, resolve }
}

test('loads the first page', async () => {
  const loadPage = mockFunction<[skip: number]>()
  const user = setupUser()
  const { getByRole, getByText } = render(
    <LoadMore
      hasMore={true}
      isLoading={false}
      resetKey={undefined}
      loadPage={async (skip: number) => {
        loadPage(skip)
        return ['a', 'b']
      }}
    />,
  )
  await user.click(getByRole('button', { name: scroll }))
  assertDeepEqual(loadPage.mock.calls, [[0]])
  await waitFor(() => getByText('items: a b'))
})

test('loads the next page after the ones it has', async () => {
  const loadPage = mockFunction<[skip: number]>()
  const user = setupUser()
  const { getByRole, getByText } = render(
    <LoadMore
      hasMore={true}
      isLoading={false}
      resetKey={undefined}
      loadPage={async (skip: number) => {
        loadPage(skip)
        return skip === 0 ? ['a', 'b'] : ['c']
      }}
    />,
  )
  await user.click(getByRole('button', { name: scroll }))
  await waitFor(() => getByText('items: a b'))
  await user.click(getByRole('button', { name: scroll }))
  assertDeepEqual(loadPage.mock.calls, [[0], [2]])
  await waitFor(() => getByText('items: a b c'))
})

test('loads an empty page, which is a loaded list of nothing', async () => {
  const user = setupUser()
  const { getByRole, getByText } = render(
    <LoadMore
      hasMore={true}
      isLoading={false}
      resetKey={undefined}
      loadPage={async () => []}
    />,
  )
  getByText(notLoaded)
  await user.click(getByRole('button', { name: scroll }))
  await waitFor(() => getByText('items:'))
})

test('does not load again while a page is on its way', async () => {
  const loadPage = mockFunction<[skip: number]>()
  const deferred = deferredPage()
  const user = setupUser()
  const { getByRole, getByText } = render(
    <LoadMore
      hasMore={true}
      isLoading={false}
      resetKey={undefined}
      loadPage={async (skip: number) => {
        loadPage(skip)
        return await deferred.page
      }}
    />,
  )
  await user.click(getByRole('button', { name: scroll }))
  await user.click(getByRole('button', { name: scroll }))
  await user.click(getByRole('button', { name: scroll }))
  // The render that would say a request is running has not happened yet, so
  // the lock rather than the rendered isLoading is what is being tested here.
  assertDeepEqual(loadPage.mock.calls, [[0]])
  await act(async () => {
    deferred.resolve(['a'])
  })
  getByText('items: a')
  await user.click(getByRole('button', { name: scroll }))
  assertDeepEqual(loadPage.mock.calls, [[0], [1]])
})

test('does not load while the caller says it is loading', async () => {
  const loadPage = mockFunction<[skip: number]>()
  const user = setupUser()
  const { getByRole } = render(
    <LoadMore
      hasMore={true}
      isLoading={true}
      resetKey={undefined}
      loadPage={async (skip: number) => {
        loadPage(skip)
        return []
      }}
    />,
  )
  await user.click(getByRole('button', { name: scroll }))
  assertDeepEqual(loadPage.mock.calls, [])
})

test('does not load when there is nothing more', async () => {
  const loadPage = mockFunction<[skip: number]>()
  const user = setupUser()
  const { getByRole } = render(
    <LoadMore
      hasMore={false}
      isLoading={false}
      resetKey={undefined}
      loadPage={async (skip: number) => {
        loadPage(skip)
        return []
      }}
    />,
  )
  await user.click(getByRole('button', { name: scroll }))
  assertDeepEqual(loadPage.mock.calls, [])
})

test('drops a page of a list that has moved on', async () => {
  const deferred = deferredPage()
  const user = setupUser()
  const { getByRole, getByText } = render(
    <LoadMore
      hasMore={true}
      isLoading={false}
      resetKey={undefined}
      loadPage={async (skip: number) =>
        skip === 0 ? ['a', 'b'] : await deferred.page
      }
    />,
  )
  await user.click(getByRole('button', { name: scroll }))
  await waitFor(() => getByText('items: a b'))
  // The second page is on its way when a sort or a filter change empties the
  // list under it. Adding it to what it was asked for would put the list
  // back, and the page after it would then repeat rows the list already had.
  await user.click(getByRole('button', { name: scroll }))
  await user.click(getByRole('button', { name: reset }))
  await act(async () => {
    deferred.resolve(['c'])
  })
  getByText(notLoaded)
})

test('drops a first page that arrives after a reset', async () => {
  const deferred = deferredPage()
  const loadPage = mockFunction<[skip: number]>()
  const user = setupUser()
  const page = async (skip: number): Promise<string[]> => {
    loadPage(skip)
    return loadPage.mock.calls.length === 1 ? await deferred.page : ['b']
  }
  const { getByRole, getByText, rerender } = render(
    <LoadMore
      hasMore={true}
      isLoading={false}
      resetKey='rating'
      loadPage={page}
    />,
  )
  await user.click(getByRole('button', { name: scroll }))
  // The user sorts the list again before its first page has arrived, so the
  // list is as empty as it was and only the key tells it is another one.
  rerender(
    <LoadMore
      hasMore={true}
      isLoading={false}
      resetKey='time'
      loadPage={page}
    />,
  )
  await act(async () => {
    deferred.resolve(['a'])
  })
  getByText(notLoaded)
  await user.click(getByRole('button', { name: scroll }))
  await waitFor(() => getByText('items: b'))
  assertDeepEqual(loadPage.mock.calls, [[0], [0]])
})

const failure = new Error('page failed')

test('stops loading after a page that failed', async () => {
  const loadPage = mockFunction<[skip: number]>()
  const user = setupUser()
  const { findByRole, getByRole, getByText } = render(
    <LoadMore
      hasMore={true}
      isLoading={false}
      resetKey={undefined}
      loadPage={answersInTurn(loadPage, [failure, ['a']])}
    />,
  )
  await user.click(getByRole('button', { name: scroll }))
  await findByRole('button', { name: retry })
  await user.click(getByRole('button', { name: scroll }))
  assertDeepEqual(loadPage.mock.calls, [[0]])
  getByText(notLoaded)
})

test('loads the page that failed again on retry', async () => {
  const loadPage = mockFunction<[skip: number]>()
  const user = setupUser()
  const { findByRole, getByRole, getByText, queryByRole } = render(
    <LoadMore
      hasMore={true}
      isLoading={false}
      resetKey={undefined}
      loadPage={answersInTurn(loadPage, [['a'], failure, ['b']])}
    />,
  )
  await user.click(getByRole('button', { name: scroll }))
  await waitFor(() => getByText('items: a'))
  await user.click(getByRole('button', { name: scroll }))
  await user.click(await findByRole('button', { name: retry }))
  await waitFor(() => getByText('items: a b'))
  assertDeepEqual(loadPage.mock.calls, [[0], [1], [1]])
  assertDeepEqual(queryByRole('button', { name: retry }), null)
})

test('loads again on scroll after a retry has succeeded', async () => {
  const loadPage = mockFunction<[skip: number]>()
  const user = setupUser()
  const { findByRole, getByRole, getByText } = render(
    <LoadMore
      hasMore={true}
      isLoading={false}
      resetKey={undefined}
      loadPage={answersInTurn(loadPage, [failure, ['a'], ['b']])}
    />,
  )
  await user.click(getByRole('button', { name: scroll }))
  await user.click(await findByRole('button', { name: retry }))
  await waitFor(() => getByText('items: a'))
  await user.click(getByRole('button', { name: scroll }))
  await waitFor(() => getByText('items: a b'))
  assertDeepEqual(loadPage.mock.calls, [[0], [0], [1]])
})

test('stops again when a retry fails', async () => {
  const loadPage = mockFunction<[skip: number]>()
  const user = setupUser()
  const { findByRole, getByRole } = render(
    <LoadMore
      hasMore={true}
      isLoading={false}
      resetKey={undefined}
      loadPage={answersInTurn(loadPage, [failure, failure, ['a']])}
    />,
  )
  await user.click(getByRole('button', { name: scroll }))
  await user.click(await findByRole('button', { name: retry }))
  await findByRole('button', { name: retry })
  await user.click(getByRole('button', { name: scroll }))
  assertDeepEqual(loadPage.mock.calls, [[0], [0]])
})

test('retries even when the caller says there is nothing more', async () => {
  const loadPage = mockFunction<[skip: number]>()
  const user = setupUser()
  const page = answersInTurn(loadPage, [failure, ['a']])
  // A list that has received no page works out from its failed request that
  // there is nothing more, but the failure says nothing about that.
  const { findByRole, getByRole, getByText, rerender } = render(
    <LoadMore
      hasMore={true}
      isLoading={false}
      resetKey={undefined}
      loadPage={page}
    />,
  )
  await user.click(getByRole('button', { name: scroll }))
  await findByRole('button', { name: retry })
  rerender(
    <LoadMore
      hasMore={false}
      isLoading={false}
      resetKey={undefined}
      loadPage={page}
    />,
  )
  await user.click(getByRole('button', { name: retry }))
  await waitFor(() => getByText('items: a'))
  assertDeepEqual(loadPage.mock.calls, [[0], [0]])
})

test('a retry while the caller loads leaves it to scrolling', async () => {
  const loadPage = mockFunction<[skip: number]>()
  const user = setupUser()
  const page = answersInTurn(loadPage, [failure, ['a']])
  const { findByRole, getByRole, getByText, queryByRole, rerender } = render(
    <LoadMore
      hasMore={true}
      isLoading={false}
      resetKey={undefined}
      loadPage={page}
    />,
  )
  await user.click(getByRole('button', { name: scroll }))
  await findByRole('button', { name: retry })
  // A filter change is being debounced when the user retries.
  rerender(
    <LoadMore
      hasMore={true}
      isLoading={true}
      resetKey={undefined}
      loadPage={page}
    />,
  )
  await user.click(getByRole('button', { name: retry }))
  assertDeepEqual(queryByRole('button', { name: retry }), null)
  assertDeepEqual(loadPage.mock.calls, [[0]])
  rerender(
    <LoadMore
      hasMore={true}
      isLoading={false}
      resetKey={undefined}
      loadPage={page}
    />,
  )
  await user.click(getByRole('button', { name: scroll }))
  await waitFor(() => getByText('items: a'))
  assertDeepEqual(loadPage.mock.calls, [[0], [0]])
})

test('does not load twice when retried twice at once', async () => {
  const loadPage = mockFunction<[skip: number]>()
  const user = setupUser()
  const { findByRole, getByText } = render(
    <LoadMore
      hasMore={true}
      isLoading={false}
      resetKey={undefined}
      loadPage={answersInTurn(loadPage, [failure, ['a'], ['b']])}
    />,
  )
  await user.click(await findByRole('button', { name: scroll }))
  await user.click(await findByRole('button', { name: retryTwice }))
  await waitFor(() => getByText('items: a'))
  assertDeepEqual(loadPage.mock.calls, [[0], [0]])
})

test('loads again once a list that failed is reset', async () => {
  const loadPage = mockFunction<[skip: number]>()
  const user = setupUser()
  const { findByRole, getByRole, getByText, queryByRole } = render(
    <LoadMore
      hasMore={true}
      isLoading={false}
      resetKey={undefined}
      loadPage={answersInTurn(loadPage, [['a'], failure, ['b']])}
    />,
  )
  await user.click(getByRole('button', { name: scroll }))
  await waitFor(() => getByText('items: a'))
  await user.click(getByRole('button', { name: scroll }))
  await findByRole('button', { name: retry })
  await user.click(getByRole('button', { name: reset }))
  assertDeepEqual(queryByRole('button', { name: retry }), null)
  await user.click(getByRole('button', { name: scroll }))
  await waitFor(() => getByText('items: b'))
  assertDeepEqual(loadPage.mock.calls, [[0], [1], [0]])
})

test('a new reset key clears a failed first page', async () => {
  const loadPage = mockFunction<[skip: number]>()
  const user = setupUser()
  const page = answersInTurn(loadPage, [failure, ['a']])
  // The list had nothing when its first page failed, so emptying it for the
  // new filter changes no items: the key is what tells of the reset.
  const { findByRole, getByRole, getByText, queryByRole, rerender } = render(
    <LoadMore
      hasMore={true}
      isLoading={false}
      resetKey='rating'
      loadPage={page}
    />,
  )
  await user.click(getByRole('button', { name: scroll }))
  await findByRole('button', { name: retry })
  rerender(
    <LoadMore
      hasMore={true}
      isLoading={false}
      resetKey='time'
      loadPage={page}
    />,
  )
  assertDeepEqual(queryByRole('button', { name: retry }), null)
  await user.click(getByRole('button', { name: scroll }))
  await waitFor(() => getByText('items: a'))
  assertDeepEqual(loadPage.mock.calls, [[0], [0]])
})

test('a failure stays behind when the reset key comes back', async () => {
  const loadPage = mockFunction<[skip: number]>()
  const user = setupUser()
  const page = answersInTurn(loadPage, [failure, ['a']])
  const { findByRole, getByRole, getByText, queryByRole, rerender } = render(
    <LoadMore
      hasMore={true}
      isLoading={false}
      resetKey='rating'
      loadPage={page}
    />,
  )
  await user.click(getByRole('button', { name: scroll }))
  await findByRole('button', { name: retry })
  rerender(
    <LoadMore
      hasMore={true}
      isLoading={false}
      resetKey='time'
      loadPage={page}
    />,
  )
  // The user sorts back the way the list was when it failed.
  rerender(
    <LoadMore
      hasMore={true}
      isLoading={false}
      resetKey='rating'
      loadPage={page}
    />,
  )
  assertDeepEqual(queryByRole('button', { name: retry }), null)
  await user.click(getByRole('button', { name: scroll }))
  await waitFor(() => getByText('items: a'))
  assertDeepEqual(loadPage.mock.calls, [[0], [0]])
})

test('a page failing after a reset leaves no failure', async () => {
  const loadPage = mockFunction<[skip: number]>()
  let rejectPage: (error: Error) => void = () => undefined
  const user = setupUser()
  const { getByRole, getByText, queryByRole } = render(
    <LoadMore
      hasMore={true}
      isLoading={false}
      resetKey={undefined}
      loadPage={async (skip: number) => {
        loadPage(skip)
        if (skip === 0) return ['a']
        return await new Promise<string[]>((_resolve, reject) => {
          rejectPage = reject
        })
      }}
    />,
  )
  await user.click(getByRole('button', { name: scroll }))
  await waitFor(() => getByText('items: a'))
  await user.click(getByRole('button', { name: scroll }))
  await user.click(getByRole('button', { name: reset }))
  await act(async () => {
    rejectPage(failure)
  })
  assertDeepEqual(queryByRole('button', { name: retry }), null)
  await user.click(getByRole('button', { name: scroll }))
  await waitFor(() => getByText('items: a'))
  assertDeepEqual(loadPage.mock.calls, [[0], [1], [0]])
})

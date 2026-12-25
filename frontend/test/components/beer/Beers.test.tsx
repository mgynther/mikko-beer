import { test } from '../../test'
import { assertCallCount, assertDeepEqual } from '../../assert'
import { mockFunction } from '../../mock'
import { act, render, waitFor } from '../../render'
import Beers from '../../../src/components/beer/Beers'
import type { SearchFieldIf } from '../../../src/components/types/search/types'
import type {
  NavigateIf,
  UseDebounce,
} from '../../../src/components/types/types'
import type {
  BeerList,
  ListBeersIf,
  SearchBeerIf,
} from '../../../src/components/types/beer/types'
import { loadingIndicatorText } from '../../../src/components/internal/common/LoadingIndicator'
import { dontCall } from '../../dont-call'
import { testLink } from '../link'
import type { Pagination } from '../../../src/components/types/types'
import { setupUser } from '../../user-event'
import { answersInTurn } from '../answers-in-turn'
import { retryText } from '../../../src/components/internal/common/LoadingFailed'

const useDebounce: UseDebounce<string> = (str) => [str, false]

const activeSearch: SearchFieldIf = {
  useSearchField: () => ({
    activate: dontCall,
    isActive: false,
  }),
  useDebounce,
}

const brewery = {
  id: '8e8f7718-f494-4787-b497-c6f1ad7a6e3c',
  name: 'Mad Hopper',
  country: undefined,
}

const breweries = [brewery]

const style = {
  id: '0866e685-1b0e-4c1a-8475-a3335ddedd8d',
  name: 'Imperial Stout',
  parents: [],
}

const styles = [style]

const beer = {
  breweries,
  id: 'e3fad94c-2408-4f8f-8e3f-2b2c30ae6bfb',
  name: 'Parallax',
  styles,
}

const anotherBeer = {
  breweries,
  id: 'b56107e2-9e92-4cbd-a0f1-bae25e44caa2',
  name: 'Blueberry Cheesecake',
  styles,
}

const beers = [beer, anotherBeer]

const navigateIf: NavigateIf = {
  useNavigate: () => dontCall,
}

const searchBeerIf: SearchBeerIf = {
  useSearch: () => ({
    search: dontCall,
    isLoading: false,
  }),
  searchFieldIf: {
    useSearchField: () => ({
      activate: dontCall,
      isActive: false,
    }),
    useDebounce,
  },
}

test('render beers', async () => {
  let scrollCb: () => void = () => undefined
  const listBeersIf: ListBeersIf = {
    useList: () => ({
      list: async () => ({
        beers,
      }),
      beerList: { beers },
      isLoading: false,
      isUninitialized: false,
    }),
    infiniteScroll: (cb) => {
      scrollCb = cb
      return () => undefined
    },
  }
  const { getByPlaceholderText, getAllByRole, getByRole } = render(
    <Beers
      linkComponent={testLink}
      listBeersIf={listBeersIf}
      navigateIf={navigateIf}
      searchBeerIf={searchBeerIf}
      searchFieldIf={activeSearch}
    />,
  )
  await act(async () => {
    scrollCb()
  })
  getByRole('link', { name: beer.name })
  getByRole('link', { name: anotherBeer.name })
  getAllByRole('link', { name: brewery.name })
  getAllByRole('link', { name: style.name })
  getByRole('combobox')
  getByPlaceholderText('Search beer')
})

test('render loading', async () => {
  let scrollCb: () => void = () => undefined
  const listBeersIf: ListBeersIf = {
    useList: () => ({
      list: async () => ({
        beers,
      }),
      beerList: undefined,
      isLoading: true,
      isUninitialized: true,
    }),
    infiniteScroll: (cb) => {
      scrollCb = cb
      return () => undefined
    },
  }
  const { getByText } = render(
    <Beers
      linkComponent={testLink}
      listBeersIf={listBeersIf}
      navigateIf={navigateIf}
      searchBeerIf={searchBeerIf}
      searchFieldIf={activeSearch}
    />,
  )
  await act(async () => {
    scrollCb()
  })
  getByText(loadingIndicatorText)
})

test('stops loading more', async () => {
  const listMore = mockFunction<[params: Pagination]>()
  let scrollCb: () => void = () => undefined
  function getListRequestCount(): number {
    return listMore.mock.calls.length
  }
  const listBeersIf: ListBeersIf = {
    useList: () => ({
      list: async (params): Promise<BeerList> => {
        listMore(params)
        if (getListRequestCount() > 1) {
          return {
            beers: [],
          }
        }
        return {
          beers,
        }
      },
      beerList: {
        beers: getListRequestCount() > 1 ? [] : [beer],
      },
      isLoading: false,
      isUninitialized: false,
    }),
    infiniteScroll: (cb) => {
      scrollCb = cb
      return () => undefined
    },
  }
  const { getByText } = render(
    <Beers
      linkComponent={testLink}
      listBeersIf={listBeersIf}
      navigateIf={navigateIf}
      searchBeerIf={searchBeerIf}
      searchFieldIf={activeSearch}
    />,
  )
  // act is important to ensure changes have been fully applied. loading is not
  // toggled between renders so without act there would be a race condition in
  // the test execution.
  await act(async () => {
    scrollCb()
  })
  await waitFor(() => getByText(beer.name))
  await act(async () => {
    scrollCb()
  })
  assertDeepEqual(listMore.mock.calls, [
    [
      {
        size: 20,
        skip: 0,
      },
    ],
    [
      {
        size: 20,
        skip: 2,
      },
    ],
  ])
  await act(async () => {
    scrollCb()
  })
  assertCallCount(listMore, 2)
})

test('stops loading after a failed page until retried', async () => {
  const user = setupUser()
  const list = mockFunction<[params: Pagination]>()
  const answers = answersInTurn<Pagination, BeerList>(list, [
    { beers: [beer] },
    new Error('page failed'),
    { beers: [anotherBeer] },
  ])
  let scrollCb: () => void = () => undefined
  const listBeersIf: ListBeersIf = {
    useList: () => ({
      list: answers,
      beerList: { beers: [beer] },
      isLoading: false,
      isUninitialized: false,
    }),
    infiniteScroll: (cb) => {
      scrollCb = cb
      return () => undefined
    },
  }
  const { findByRole, getByRole, queryByRole } = render(
    <Beers
      linkComponent={testLink}
      listBeersIf={listBeersIf}
      navigateIf={navigateIf}
      searchBeerIf={searchBeerIf}
      searchFieldIf={activeSearch}
    />,
  )
  await act(async () => {
    scrollCb()
  })
  await findByRole('link', { name: beer.name })
  await act(async () => {
    scrollCb()
  })
  await findByRole('button', { name: retryText })
  // The end of the content is still in view, and the failed page is not asked
  // for again.
  await act(async () => {
    scrollCb()
  })
  assertCallCount(list, 2)
  await user.click(getByRole('button', { name: retryText }))
  await findByRole('link', { name: anotherBeer.name })
  assertDeepEqual(list.mock.calls, [
    [{ skip: 0, size: 20 }],
    [{ skip: 1, size: 20 }],
    [{ skip: 1, size: 20 }],
  ])
  assertDeepEqual(queryByRole('button', { name: retryText }), null)
})

import { test } from '../../test'
import { assertCallCount, assertDeepEqual } from '../../assert'
import { mockFunction } from '../../mock'
import { act, render, waitFor } from '../../render'
import Breweries from '../../../src/components/brewery/Breweries'
import type { SearchFieldIf } from '../../../src/components/types/search/types'
import type { UseDebounce } from '../../../src/components/types/types'
import type {
  BreweryList,
  ListBreweriesIf,
} from '../../../src/components/types/brewery/types'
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
  id: 'e3fad94c-2408-4f8f-8e3f-2b2c30ae6bfb',
  name: 'Lehe pruulikoda',
  country: undefined,
}

const anotherBrewery = {
  id: 'b56107e2-9e92-4cbd-a0f1-bae25e44caa2',
  name: 'Purtse pruulikoda',
  country: undefined,
}

const breweries = [brewery, anotherBrewery]

test('renders breweries', async () => {
  let scrollCb: () => void = () => undefined
  const listBreweriesIf: ListBreweriesIf = {
    useList: () => ({
      list: async () => ({
        breweries,
      }),
      breweryList: { breweries },
      isLoading: false,
      isUninitialized: false,
    }),
    infiniteScroll: (cb) => {
      scrollCb = cb
      return () => undefined
    },
  }
  const { getByPlaceholderText, getByRole } = render(
    <Breweries
      linkComponent={testLink}
      listBreweriesIf={listBreweriesIf}
      navigateIf={{
        useNavigate: () => dontCall,
      }}
      searchBreweryIf={{
        useSearch: () => ({
          search: dontCall,
          isLoading: false,
        }),
        searchFieldIf: activeSearch,
      }}
    />,
  )
  await act(async () => {
    scrollCb()
  })
  getByRole('link', { name: brewery.name })
  getByRole('link', { name: anotherBrewery.name })
  getByRole('combobox')
  getByPlaceholderText('Search brewery')
})

test('renders brewery country flags', async () => {
  const withCountry = { ...brewery, country: 'EE' }
  const countryBreweries = [withCountry, anotherBrewery]
  let scrollCb: () => void = () => undefined
  const listBreweriesIf: ListBreweriesIf = {
    useList: () => ({
      list: async () => ({
        breweries: countryBreweries,
      }),
      breweryList: { breweries: countryBreweries },
      isLoading: false,
      isUninitialized: false,
    }),
    infiniteScroll: (cb) => {
      scrollCb = cb
      return () => undefined
    },
  }
  const { getByRole } = render(
    <Breweries
      linkComponent={testLink}
      listBreweriesIf={listBreweriesIf}
      navigateIf={{
        useNavigate: () => dontCall,
      }}
      searchBreweryIf={{
        useSearch: () => ({
          search: dontCall,
          isLoading: false,
        }),
        searchFieldIf: activeSearch,
      }}
    />,
  )
  await act(async () => {
    scrollCb()
  })
  getByRole('link', {
    name: `${withCountry.name} \u{1F1EA}\u{1F1EA}`,
  })
  // A brewery without country code is linked by plain name.
  getByRole('link', { name: anotherBrewery.name })
})

test('render loading', async () => {
  let scrollCb: () => void = () => undefined
  const listBreweriesIf: ListBreweriesIf = {
    useList: () => ({
      list: dontCall,
      breweryList: undefined,
      isLoading: true,
      isUninitialized: true,
    }),
    infiniteScroll: (cb) => {
      scrollCb = cb
      return () => undefined
    },
  }
  const { getByText } = render(
    <Breweries
      linkComponent={testLink}
      listBreweriesIf={listBreweriesIf}
      navigateIf={{
        useNavigate: () => dontCall,
      }}
      searchBreweryIf={{
        useSearch: () => ({
          search: dontCall,
          isLoading: false,
        }),
        searchFieldIf: activeSearch,
      }}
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
  const listBreweriesIf: ListBreweriesIf = {
    useList: () => ({
      list: async (params): Promise<BreweryList> => {
        listMore(params)
        if (getListRequestCount() > 1) {
          return {
            breweries: [],
          }
        }
        return {
          breweries,
        }
      },
      breweryList: {
        breweries: getListRequestCount() > 1 ? [] : [brewery],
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
    <Breweries
      linkComponent={testLink}
      listBreweriesIf={listBreweriesIf}
      navigateIf={{
        useNavigate: () => dontCall,
      }}
      searchBreweryIf={{
        useSearch: () => ({
          search: dontCall,
          isLoading: false,
        }),
        searchFieldIf: activeSearch,
      }}
    />,
  )
  // act is important to ensure changes have been fully applied. loading is not
  // toggled between renders so without act there would be a race condition in
  // the test execution.
  await act(async () => {
    scrollCb()
  })
  await waitFor(() => getByText(brewery.name))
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
  const answers = answersInTurn<Pagination, BreweryList>(list, [
    { breweries: [brewery] },
    new Error('page failed'),
    { breweries: [anotherBrewery] },
  ])
  let scrollCb: () => void = () => undefined
  const listBreweriesIf: ListBreweriesIf = {
    useList: () => ({
      list: answers,
      breweryList: { breweries: [brewery] },
      isLoading: false,
      isUninitialized: false,
    }),
    infiniteScroll: (cb) => {
      scrollCb = cb
      return () => undefined
    },
  }
  const { findByRole, getByRole, queryByRole } = render(
    <Breweries
      linkComponent={testLink}
      listBreweriesIf={listBreweriesIf}
      navigateIf={{
        useNavigate: () => dontCall,
      }}
      searchBreweryIf={{
        useSearch: () => ({
          search: dontCall,
          isLoading: false,
        }),
        searchFieldIf: activeSearch,
      }}
    />,
  )
  await act(async () => {
    scrollCb()
  })
  await findByRole('link', { name: brewery.name })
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
  await findByRole('link', { name: anotherBrewery.name })
  assertDeepEqual(list.mock.calls, [
    [{ skip: 0, size: 20 }],
    [{ skip: 1, size: 20 }],
    [{ skip: 1, size: 20 }],
  ])
  assertDeepEqual(queryByRole('button', { name: retryText }), null)
})

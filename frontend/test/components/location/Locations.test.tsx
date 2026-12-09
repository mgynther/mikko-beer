import { test } from '../../test'
import { assertCallCount, assertDeepEqual } from '../../assert'
import { mockFunction } from '../../mock'
import { act, render, waitFor } from '../../render'
import Locations from '../../../src/components/location/Locations'
import type {
  Location,
  LocationList,
} from '../../../src/components/types/location/types'
import type { SearchFieldIf } from '../../../src/components/types/search/types'
import type { UseDebounce } from '../../../src/components/types/types'
import type { CreateLocationIf } from '../../../src/components/types/location/types'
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

const createLocationIf: CreateLocationIf = {
  useCreate: () => ({
    create: dontCall,
    isLoading: false,
  }),
}

const location = {
  id: 'e9d33373-596a-4a32-9878-098365b4fd62',
  name: 'Kahdet kasvot',
}

const anotherLocation = {
  id: 'c4c4f10c-0ce0-48b1-b366-e57d7fb3c9c9',
  name: 'Kultainen apina',
}

const locations: Location[] = [location, anotherLocation]

test('renders locations', async () => {
  let scrollCb: () => void = () => undefined
  const { getByPlaceholderText, getByRole } = render(
    <Locations
      linkComponent={testLink}
      listLocationsIf={{
        useList: () => ({
          list: async (): Promise<LocationList> => ({
            locations,
          }),
          locationList: { locations },
          isLoading: false,
          isUninitialized: false,
        }),
        infiniteScroll: (cb): (() => undefined) => {
          scrollCb = cb
          return () => undefined
        },
      }}
      navigateIf={{
        useNavigate: () => dontCall,
      }}
      searchLocationIf={{
        useSearch: () => ({
          search: dontCall,
          isLoading: false,
        }),
        create: createLocationIf,
        searchFieldIf: activeSearch,
      }}
    />,
  )
  await act(async () => {
    scrollCb()
  })
  getByRole('link', { name: location.name })
  getByRole('link', { name: anotherLocation.name })
  getByRole('combobox')
  getByPlaceholderText('Search location')
})

test('renders loading', async () => {
  let scrollCb: () => void = () => undefined
  const { getByText } = render(
    <Locations
      linkComponent={testLink}
      listLocationsIf={{
        useList: () => ({
          list: dontCall,
          locationList: undefined,
          isLoading: true,
          isUninitialized: true,
        }),
        infiniteScroll: (cb): (() => undefined) => {
          scrollCb = cb
          return () => undefined
        },
      }}
      navigateIf={{
        useNavigate: () => dontCall,
      }}
      searchLocationIf={{
        useSearch: () => ({
          search: dontCall,
          isLoading: false,
        }),
        create: createLocationIf,
        searchFieldIf: activeSearch,
      }}
    />,
  )
  scrollCb()
  await waitFor(() => getByText(loadingIndicatorText))
})

test('stops loading more', async () => {
  const listMore = mockFunction<[params: Pagination]>()
  let scrollCb: () => void = () => undefined
  function getListRequestCount(): number {
    return listMore.mock.calls.length
  }
  const { getByText } = render(
    <Locations
      linkComponent={testLink}
      listLocationsIf={{
        useList: () => ({
          list: async (params): Promise<LocationList> => {
            listMore(params)
            if (getListRequestCount() > 1) {
              return {
                locations: [],
              }
            }
            return {
              locations,
            }
          },
          locationList: {
            locations: getListRequestCount() > 1 ? [] : [location],
          },
          isLoading: false,
          isUninitialized: false,
        }),
        infiniteScroll: (cb): (() => undefined) => {
          scrollCb = cb
          return () => undefined
        },
      }}
      navigateIf={{
        useNavigate: () => dontCall,
      }}
      searchLocationIf={{
        useSearch: () => ({
          search: dontCall,
          isLoading: false,
        }),
        create: createLocationIf,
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
  await waitFor(() => getByText(location.name))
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
  const answers = answersInTurn<Pagination, LocationList>(list, [
    { locations: [location] },
    new Error('page failed'),
    { locations: [anotherLocation] },
  ])
  let scrollCb: () => void = () => undefined
  const { findByRole, getByRole, queryByRole } = render(
    <Locations
      linkComponent={testLink}
      listLocationsIf={{
        useList: () => ({
          list: answers,
          locationList: { locations: [location] },
          isLoading: false,
          isUninitialized: false,
        }),
        infiniteScroll: (cb): (() => undefined) => {
          scrollCb = cb
          return () => undefined
        },
      }}
      navigateIf={{
        useNavigate: () => dontCall,
      }}
      searchLocationIf={{
        useSearch: () => ({
          search: dontCall,
          isLoading: false,
        }),
        create: createLocationIf,
        searchFieldIf: activeSearch,
      }}
    />,
  )
  await act(async () => {
    scrollCb()
  })
  await findByRole('link', { name: location.name })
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
  await findByRole('link', { name: anotherLocation.name })
  assertDeepEqual(list.mock.calls, [
    [{ skip: 0, size: 20 }],
    [{ skip: 1, size: 20 }],
    [{ skip: 1, size: 20 }],
  ])
  assertDeepEqual(queryByRole('button', { name: retryText }), null)
})

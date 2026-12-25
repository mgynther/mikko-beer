import { test } from '../../test'
import {
  assertCalledWith,
  assertDeepEqual,
  assertDefined,
  assertEqual,
  assertThrowsWithMessage,
} from '../../assert'
import { mockFunction } from '../../mock'
import { render, type RenderResult } from '../../render'
import { setupUser } from '../../user-event'
import { testTimes } from '../filter-time'
import Brewery from '../../../src/components/brewery/Brewery'
import { Role } from '../../../src/components/types/user/types'
import type {
  UseDebounce,
  UseUrlSearchParams,
  YearMonth,
} from '../../../src/components/types/types'
import type {
  GetAnnualContainerStatsIf,
  GetAnnualStatsIf,
  GetBreweryCountryStatsIf,
  GetBreweryStatsIf,
  GetContainerStatsIf,
  GetLocationStatsIf,
  GetOverallStatsIf,
  GetRatingStatsIf,
  GetStyleStatsIf,
  StatsIf,
} from '../../../src/components/types/stats/types'
import type { SearchLocationIf } from '../../../src/components/types/location/types'
import type { GetLogin } from '../../../src/components/types/login/types'
import type {
  ListFilterIf,
  ListReviewsByIf,
  ReviewIf,
  SetSearch,
} from '../../../src/components/types/review/types'
import type { ListStoragesByIf } from '../../../src/components/types/storage/types'
import type {
  BreweryWithParentIds,
  BreweryWithParentsAndChildren,
  GetBreweryIf,
  SearchBreweryIf,
  UpdateBreweryIf,
} from '../../../src/components/types/brewery/types'
import type { SearchFieldIf } from '../../../src/components/types/search/types'
import type {
  TabIf,
  UseUrlPathParams,
} from '../../../src/components/types/types'
import type { Storage } from '../../../src/components/types/storage/types'
import { loadingIndicatorText } from '../../../src/components/internal/common/LoadingIndicator'
import type { SelectBeerIf } from '../../../src/components/types/beer/types'
import { dontCall } from '../../dont-call'
import { testLink } from '../link'
import { buildLogin } from '../types/login/builders'
import { buildStorage } from '../types/storage/builders'
import { buildUser } from '../types/user/builders'

const useDebounce: UseDebounce<string> = (str) => [str, false]

const getUseDebounce = function <T>(): UseDebounce<T> {
  return (value: T) => [value, false]
}

const id = 'f57c65dd-80b1-46db-a41c-21ad137cb2a8'
const name = 'Hopping Brewsters'
const newNamePlaceholder = 'New name'

function getLogin(): GetLogin {
  return () => buildLogin({ user: buildUser({ role: Role.admin }) })
}

const searchFieldIf: SearchFieldIf = {
  useSearchField: () => ({
    activate: dontCall,
    isActive: true,
  }),
  useDebounce,
}

const dontSelectBeer: SelectBeerIf = {
  create: {
    useCreate: dontCall,
    editBeerIf: {
      selectBreweryIf: {
        create: {
          useCreate: dontCall,
        },
        search: {
          useSearch: dontCall,
          searchFieldIf,
        },
      },
      selectStyleIf: {
        create: {
          useCreate: dontCall,
        },
        list: {
          useList: dontCall,
          searchFieldIf: {
            useSearchField: dontCall,
            useDebounce: dontCall,
          },
        },
      },
    },
  },
  search: {
    useSearch: dontCall,
    searchFieldIf: {
      useSearchField: dontCall,
      useDebounce: dontCall,
    },
  },
}

const searchLocationIf: SearchLocationIf = {
  useSearch: () => ({
    search: dontCall,
    isLoading: false,
  }),
  create: {
    useCreate: () => ({
      create: dontCall,
      isLoading: false,
    }),
  },
  searchFieldIf,
}

const noOpContainerIf = {
  createIf: {
    useCreate: dontCall,
  },
  listIf: {
    useList: dontCall,
  },
}

type NoStats = GetAnnualStatsIf &
  GetContainerStatsIf &
  GetOverallStatsIf &
  GetRatingStatsIf &
  GetStyleStatsIf

const minTime: YearMonth = testTimes.min.yearMonth
const maxTime: YearMonth = testTimes.max.yearMonth

const noStats: NoStats = {
  useStats: () => ({
    stats: undefined,
    isLoading: false,
  }),
  minTime,
  maxTime,
  getUseDebounce,
}

type NoInfiniteScrollStats = GetAnnualContainerStatsIf &
  GetBreweryCountryStatsIf &
  GetBreweryStatsIf &
  GetLocationStatsIf

const noInfiniteScrollStats: NoInfiniteScrollStats = {
  useStats: () => ({
    query: dontCall,
    stats: undefined,
    isLoading: false,
  }),
  infiniteScroll: dontCall,
  minTime,
  maxTime,
  getUseDebounce,
}

const useUrlSearchParams: UseUrlSearchParams = () => ({
  get: (): undefined => undefined,
})

const useUrlPathParams: UseUrlPathParams = () => ({
  breweryId: '63a33cb5-50ca-43f3-9e63-065f21751a12',
})

const statsIf: StatsIf = {
  annual: noStats,
  annualContainer: noInfiniteScrollStats,
  brewery: noInfiniteScrollStats,
  breweryCountry: noInfiniteScrollStats,
  container: noStats,
  location: noInfiniteScrollStats,
  overall: noStats,
  rating: noStats,
  style: noStats,
  setSearch: () => undefined,
  useUrlSearchParams,
}

const listFilterIf: (setSearch: SetSearch) => ListFilterIf = (
  setSearch: SetSearch,
) => ({
  getUseDebounce,
  minTime,
  maxTime,
  setSearch,
  useUrlSearchParams,
})

const reviewIf: ReviewIf = {
  get: {
    useGet: dontCall,
  },
  update: {
    useUpdate: dontCall,
    searchLocationIf,
    selectBeerIf: dontSelectBeer,
    reviewContainerIf: noOpContainerIf,
  },
  getLogin: getLogin(),
}

const listReviewsByBreweryIf: ListReviewsByIf = {
  useList: () => ({
    reviews: {
      reviews: [],
      sorting: {
        order: 'time',
        direction: 'desc',
      },
    },
    isLoading: false,
  }),
  filterIf: listFilterIf(() => undefined),
  reviewIf,
}

const listStoragesByBreweryIf: ListStoragesByIf = {
  useList: () => ({
    storages: { storages: [] },
    isLoading: false,
  }),
  delete: {
    useDelete: dontCall,
    getLogin: getLogin(),
  },
}

const dontSelectTabIf: TabIf = {
  setTab: dontCall,
  useUrlSearchParams,
}

const getBreweryIf: GetBreweryIf = {
  useGet: () => ({
    brewery: {
      id,
      name,
      country: undefined,
      children: [],
      parents: [],
    },
    isLoading: false,
  }),
}

const noSearchBreweryIf: SearchBreweryIf = {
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

const mikkeller = {
  id: '5b0e9f1c-2d7a-4c63-8e45-a1f3b6d8c902',
  name: 'Mikkeller',
  country: 'DK',
}

const aleSmith = {
  id: 'd4a7c2e8-6f19-4b3d-9c05-7e8a1b2f3c64',
  name: 'AleSmith',
  country: 'US',
}

const mikkellerUsa = {
  id: 'a992b512-c636-486c-a85f-33938da9101c',
  name: 'Mikkeller USA',
  country: 'US',
}

function getBrewery(brewery: BreweryWithParentsAndChildren): GetBreweryIf {
  return {
    useGet: () => ({
      brewery,
      isLoading: false,
    }),
  }
}

test('updates brewery', async () => {
  const user = setupUser()
  const update = mockFunction<
    [breweryRequest: BreweryWithParentIds],
    Promise<void>
  >(async () => undefined)
  const { getByPlaceholderText, getByRole } = render(
    <Brewery
      linkComponent={testLink}
      listReviewsByBreweryIf={listReviewsByBreweryIf}
      listStoragesByBreweryIf={listStoragesByBreweryIf}
      getBreweryIf={getBreweryIf}
      updateBreweryIf={{
        useUpdate: () => ({
          update,
          hasError: false,
          isLoading: false,
          isSuccess: false,
        }),
        getLogin: getLogin(),
        searchBreweryIf: noSearchBreweryIf,
      }}
      statsIf={statsIf}
      tabIf={dontSelectTabIf}
      useUrlPathParams={useUrlPathParams}
    />,
  )
  getByRole('heading', { name })

  const editButton = getByRole('button', { name: 'Edit' })
  await user.click(editButton)

  const saveButton = getByRole('button', { name: 'Save' })
  const nameInput = getByPlaceholderText(newNamePlaceholder)
  await user.clear(nameInput)
  const newName = 'Hopping Brewsters R.I.P.'
  await user.type(nameInput, newName)
  assertEqual(saveButton.hasAttribute('disabled'), false)
  await user.click(saveButton)
  const updateCalls = update.mock.calls
  assertDeepEqual(updateCalls, [
    [
      {
        id,
        name: newName,
        country: undefined,
        parents: [],
      },
    ],
  ])
})

const dontUpdateBreweryIf: UpdateBreweryIf = {
  useUpdate: () => ({
    update: dontCall,
    hasError: false,
    isLoading: false,
    isSuccess: false,
  }),
  getLogin: getLogin(),
  searchBreweryIf: noSearchBreweryIf,
}

test('renders parents and children as links with flags', () => {
  const { getByRole } = render(
    <Brewery
      linkComponent={testLink}
      listReviewsByBreweryIf={listReviewsByBreweryIf}
      listStoragesByBreweryIf={listStoragesByBreweryIf}
      getBreweryIf={getBrewery({
        ...mikkeller,
        children: [mikkellerUsa],
        parents: [],
      })}
      updateBreweryIf={dontUpdateBreweryIf}
      statsIf={statsIf}
      tabIf={dontSelectTabIf}
      useUrlPathParams={useUrlPathParams}
    />,
  )
  const child = getByRole('link', { name: 'Mikkeller USA \u{1F1FA}\u{1F1F8}' })
  assertEqual(child.getAttribute('href'), `/breweries/${mikkellerUsa.id}`)
})

test('renders parents in the parents section', () => {
  const { getByRole } = render(
    <Brewery
      linkComponent={testLink}
      listReviewsByBreweryIf={listReviewsByBreweryIf}
      listStoragesByBreweryIf={listStoragesByBreweryIf}
      getBreweryIf={getBrewery({
        ...mikkellerUsa,
        children: [],
        parents: [mikkeller, aleSmith],
      })}
      updateBreweryIf={dontUpdateBreweryIf}
      statsIf={statsIf}
      tabIf={dontSelectTabIf}
      useUrlPathParams={useUrlPathParams}
    />,
  )
  const parents = getByRole('heading', { name: 'Parents' }).parentElement
  assertDefined(parents ?? undefined)
  assertEqual(
    parents?.textContent,
    'ParentsAleSmith \u{1F1FA}\u{1F1F8}, Mikkeller \u{1F1E9}\u{1F1F0}',
  )
})

test('renders a placeholder for no parents and no children', () => {
  const { getAllByText } = render(
    <Brewery
      linkComponent={testLink}
      listReviewsByBreweryIf={listReviewsByBreweryIf}
      listStoragesByBreweryIf={listStoragesByBreweryIf}
      getBreweryIf={getBreweryIf}
      updateBreweryIf={dontUpdateBreweryIf}
      statsIf={statsIf}
      tabIf={dontSelectTabIf}
      useUrlPathParams={useUrlPathParams}
    />,
  )
  assertEqual(getAllByText('-').length, 2)
})

test('edits the parents the brewery has', async () => {
  const user = setupUser()
  const update = mockFunction<
    [breweryRequest: BreweryWithParentIds],
    Promise<void>
  >(async () => undefined)
  const { getAllByRole, getByRole } = render(
    <Brewery
      linkComponent={testLink}
      listReviewsByBreweryIf={listReviewsByBreweryIf}
      listStoragesByBreweryIf={listStoragesByBreweryIf}
      getBreweryIf={getBrewery({
        ...mikkellerUsa,
        children: [],
        parents: [mikkeller, aleSmith],
      })}
      updateBreweryIf={{
        ...dontUpdateBreweryIf,
        useUpdate: () => ({
          update,
          hasError: false,
          isLoading: false,
          isSuccess: false,
        }),
      }}
      statsIf={statsIf}
      tabIf={dontSelectTabIf}
      useUrlPathParams={useUrlPathParams}
    />,
  )
  await user.click(getByRole('button', { name: 'Edit' }))
  await user.click(getAllByRole('button', { name: 'Remove' })[0])
  await user.click(getByRole('button', { name: 'Save' }))
  assertDeepEqual(update.mock.calls, [
    [
      {
        id: mikkellerUsa.id,
        name: mikkellerUsa.name,
        country: 'US',
        parents: [aleSmith.id],
      },
    ],
  ])
})

// An update that has succeeded is what the store reports from the moment it
// does, so a hook reporting success from the start stands for one.
test('returns to the brewery once the update succeeds', async () => {
  const user = setupUser()
  const { findByRole, getByRole } = render(
    <Brewery
      linkComponent={testLink}
      listReviewsByBreweryIf={listReviewsByBreweryIf}
      listStoragesByBreweryIf={listStoragesByBreweryIf}
      getBreweryIf={getBreweryIf}
      updateBreweryIf={{
        ...dontUpdateBreweryIf,
        useUpdate: () => ({
          update: dontCall,
          hasError: false,
          isLoading: false,
          isSuccess: true,
        }),
      }}
      statsIf={statsIf}
      tabIf={dontSelectTabIf}
      useUrlPathParams={useUrlPathParams}
    />,
  )
  await user.click(getByRole('button', { name: 'Edit' }))
  assertDefined(await findByRole('button', { name: 'Edit' }))
})

test('cancel update', async () => {
  const user = setupUser()
  const { getByRole } = render(
    <Brewery
      linkComponent={testLink}
      listReviewsByBreweryIf={listReviewsByBreweryIf}
      listStoragesByBreweryIf={listStoragesByBreweryIf}
      getBreweryIf={getBreweryIf}
      updateBreweryIf={dontUpdateBreweryIf}
      statsIf={statsIf}
      tabIf={dontSelectTabIf}
      useUrlPathParams={useUrlPathParams}
    />,
  )
  getByRole('heading', { name })

  const editButton = getByRole('button', { name: 'Edit' })
  await user.click(editButton)

  const cancelButton = getByRole('button', { name: 'Cancel' })
  await user.click(cancelButton)

  getByRole('button', { name: 'Edit' })
})

test('render loading', async () => {
  const { getByText } = render(
    <Brewery
      linkComponent={testLink}
      listReviewsByBreweryIf={listReviewsByBreweryIf}
      listStoragesByBreweryIf={listStoragesByBreweryIf}
      getBreweryIf={{
        useGet: () => ({
          brewery: undefined,
          isLoading: true,
        }),
      }}
      updateBreweryIf={dontUpdateBreweryIf}
      statsIf={statsIf}
      tabIf={dontSelectTabIf}
      useUrlPathParams={useUrlPathParams}
    />,
  )
  getByText(loadingIndicatorText)
})

test('render not found', async () => {
  const { getByText } = render(
    <Brewery
      linkComponent={testLink}
      listReviewsByBreweryIf={listReviewsByBreweryIf}
      listStoragesByBreweryIf={listStoragesByBreweryIf}
      getBreweryIf={{
        useGet: () => ({
          brewery: undefined,
          isLoading: false,
        }),
      }}
      updateBreweryIf={dontUpdateBreweryIf}
      statsIf={statsIf}
      tabIf={dontSelectTabIf}
      useUrlPathParams={useUrlPathParams}
    />,
  )
  getByText('Not found')
})

test('throw on missing id', async () => {
  assertThrowsWithMessage(
    () =>
      render(
        <Brewery
          linkComponent={testLink}
          listReviewsByBreweryIf={listReviewsByBreweryIf}
          listStoragesByBreweryIf={listStoragesByBreweryIf}
          getBreweryIf={getBreweryIf}
          updateBreweryIf={dontUpdateBreweryIf}
          statsIf={statsIf}
          tabIf={dontSelectTabIf}
          useUrlPathParams={() => ({})}
        />,
      ),
    'Brewery component without breweryId. Should not happen.',
  )
})

test('renders brewery country flag', () => {
  const { getByRole, getByText } = render(
    <Brewery
      linkComponent={testLink}
      listReviewsByBreweryIf={listReviewsByBreweryIf}
      listStoragesByBreweryIf={listStoragesByBreweryIf}
      getBreweryIf={{
        useGet: () => ({
          brewery: {
            id,
            name,
            country: 'FI',
            children: [],
            parents: [],
          },
          isLoading: false,
        }),
      }}
      updateBreweryIf={dontUpdateBreweryIf}
      statsIf={statsIf}
      tabIf={dontSelectTabIf}
      useUrlPathParams={useUrlPathParams}
    />,
  )
  const heading = getByRole('heading', { name: `${name} \u{1F1EB}\u{1F1EE}` })
  assertDefined(heading)
  getByText('\u{1F1EB}\u{1F1EE}')
})

test('renders brewery without country flag', () => {
  const { getByRole, queryByText } = render(
    <Brewery
      linkComponent={testLink}
      listReviewsByBreweryIf={listReviewsByBreweryIf}
      listStoragesByBreweryIf={listStoragesByBreweryIf}
      getBreweryIf={getBreweryIf}
      updateBreweryIf={dontUpdateBreweryIf}
      statsIf={statsIf}
      tabIf={dontSelectTabIf}
      useUrlPathParams={useUrlPathParams}
    />,
  )
  getByRole('heading', { name })
  assertDeepEqual(queryByText('\u{1F1EB}\u{1F1EE}'), null)
})

interface RenderTabsProps {
  tab: string | undefined
  setTab: (tab: string) => void
  storages: Storage[] | undefined
}

function renderTabs(props: RenderTabsProps): RenderResult {
  const tabIf: TabIf = {
    setTab: props.setTab,
    useUrlSearchParams: () => ({
      get: (key: string): string | undefined =>
        key === 'tab' ? props.tab : undefined,
    }),
  }
  return render(
    <Brewery
      linkComponent={testLink}
      listReviewsByBreweryIf={listReviewsByBreweryIf}
      listStoragesByBreweryIf={{
        delete: {
          useDelete: () => ({
            delete: dontCall,
          }),
          getLogin: getLogin(),
        },
        useList: () => ({
          storages:
            props.storages === undefined
              ? undefined
              : { storages: props.storages },
          isLoading: props.storages === undefined,
        }),
      }}
      getBreweryIf={getBreweryIf}
      updateBreweryIf={dontUpdateBreweryIf}
      statsIf={statsIf}
      tabIf={tabIf}
      useUrlPathParams={useUrlPathParams}
    />,
  )
}

const storage = buildStorage({
  beerName: 'Severin',
  breweries: [{ id, name, country: undefined }],
  hasReview: false,
})

test('renders stats by default', () => {
  const { getByRole, queryByRole } = renderTabs({
    tab: undefined,
    setTab: dontCall,
    storages: [storage],
  })
  getByRole('heading', { name })
  getByRole('heading', { name: 'Statistics' })
  assertDeepEqual(queryByRole('heading', { name: 'Reviews' }), null)
})

test('renders reviews on the reviews tab', () => {
  const { getByRole, queryByRole } = renderTabs({
    tab: 'reviews',
    setTab: dontCall,
    storages: [storage],
  })
  getByRole('heading', { name: 'Reviews' })
  assertDeepEqual(queryByRole('heading', { name: 'Statistics' }), null)
})

test('renders storage beers on the storage tab', () => {
  const { getByRole, queryByRole } = renderTabs({
    tab: 'storage',
    setTab: dontCall,
    storages: [storage],
  })
  getByRole('heading', { name: 'Storage (1/1)' })
  getByRole('link', { name: storage.beerName })
  getByRole('button', { name: 'Storage (1/1)' })
  assertDeepEqual(queryByRole('heading', { name: 'Statistics' }), null)
})

test('titles the storage tab without a count while loading', () => {
  const { getByRole } = renderTabs({
    tab: undefined,
    setTab: dontCall,
    storages: undefined,
  })
  getByRole('button', { name: 'Storage' })
})

test('selects a tab', async () => {
  const user = setupUser()
  const setTab = mockFunction<[tab: string]>()
  const { getByRole } = renderTabs({
    tab: undefined,
    setTab,
    storages: [storage],
  })
  await user.click(getByRole('button', { name: 'Reviews' }))
  assertCalledWith(setTab, ['reviews'])
})

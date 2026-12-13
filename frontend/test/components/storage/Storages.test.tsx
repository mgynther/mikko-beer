import { test } from '../../test'
import { assertCalledWith, assertDeepEqual } from '../../assert'
import { mockFunction } from '../../mock'
import { render, type RenderResult } from '../../render'
import { setupUser } from '../../user-event'
import Storages from '../../../src/components/storage/Storages'
import { Role } from '../../../src/components/types/user/types'
import type {
  UseDebounce,
  UseUrlSearchParams,
} from '../../../src/components/types/types'
import type {
  CreateBeerIf,
  SearchBeerIf,
} from '../../../src/components/types/beer/types'
import type { ReviewContainerIf } from '../../../src/components/types/review/types'
import { dontCall } from '../../dont-call'
import { buildLogin } from '../types/login/builders'
import { buildStorage } from '../types/storage/builders'
import { buildUser } from '../types/user/builders'
import type { GetLogin } from '../../../src/components/types/login/types'
import type { SearchFieldIf } from '../../../src/components/types/search/types'
import { testLink } from '../link'

const dontCreate = {
  create: dontCall,
  isLoading: false,
}

const useDebounce: UseDebounce<string> = (str) => [str, false]

const searchFieldIf: SearchFieldIf = {
  useSearchField: () => ({
    activate: dontCall,
    isActive: false,
  }),
  useDebounce,
}

const beerSearchIf: SearchBeerIf = {
  useSearch: () => ({
    search: dontCall,
    isLoading: false,
  }),
  searchFieldIf,
}

const dontCreateBeerIf: CreateBeerIf = {
  useCreate: () => dontCreate,
  editBeerIf: {
    selectBreweryIf: {
      create: {
        useCreate: () => dontCreate,
      },
      search: {
        useSearch: () => ({
          search: dontCall,
          isLoading: false,
        }),
        searchFieldIf,
      },
    },
    selectStyleIf: {
      create: {
        useCreate: () => ({
          ...dontCreate,
          createdStyle: undefined,
          hasError: false,
          isSuccess: false,
        }),
      },
      list: {
        useList: () => ({
          styles: undefined,
          isLoading: false,
        }),
        searchFieldIf,
      },
    },
  },
}

const brewery = {
  id: '9eaf401e-58fc-467f-b400-693d4dda4cf9',
  name: 'Koskipanimo',
}

const style = {
  id: '8300d869-affc-4cd4-9d92-ad3f0540b462',
  name: 'American IPA',
}

const storage = buildStorage({
  beerName: 'Severin',
  bestBefore: '2023-12-10T12:00:00.000',
  breweries: [brewery],
  hasReview: true,
  styles: [style],
})

const reviewContainerIf: ReviewContainerIf = {
  createIf: {
    useCreate: () => dontCreate,
  },
  listIf: {
    useList: () => ({
      data: {
        containers: [],
      },
      isLoading: false,
    }),
  },
}

interface RenderProps {
  role: Role
  tab: string | undefined
  setTab: (tab: string) => void
}

function renderStorages(props: RenderProps): RenderResult {
  // The storage stats show their monthly mode, which the url chooses beside
  // the tab.
  const useUrlSearchParams: UseUrlSearchParams = () => ({
    get: (key: string): string | undefined => {
      switch (key) {
        case 'stats':
          return 'monthly'
        case 'tab':
          return props.tab
      }
      return undefined
    },
  })
  const getLogin: GetLogin = () =>
    buildLogin({ user: buildUser({ role: props.role }) })
  return render(
    <Storages
      linkComponent={testLink}
      getLogin={getLogin}
      listStoragesIf={{
        useList: () => ({
          data: {
            storages: [storage],
          },
          storages: {
            storages: [storage],
          },
          isLoading: false,
        }),
        delete: {
          useDelete: () => ({
            delete: dontCall,
          }),
          getLogin,
        },
      }}
      selectBeerIf={{
        create: dontCreateBeerIf,
        search: beerSearchIf,
      }}
      statsIf={{
        annual: {
          useAnnualStats: dontCall,
        },
        monthly: {
          useMonthlyStats: () => ({
            stats: {
              monthly: [
                {
                  year: '2024',
                  month: '4',
                  count: '15',
                },
              ],
            },
            isLoading: false,
          }),
        },
        setSearch: dontCall,
        useUrlSearchParams,
      }}
      createStorageIf={{
        useCreate: () => ({
          create: dontCall,
          hasError: false,
          isLoading: false,
        }),
      }}
      reviewContainerIf={reviewContainerIf}
      tabIf={{
        setTab: props.setTab,
        useUrlSearchParams,
      }}
    />,
  )
}

test('renders storage beers by default', () => {
  const { getByRole, getByText, queryByRole } = renderStorages({
    role: Role.viewer,
    tab: undefined,
    setTab: dontCall,
  })
  getByRole('heading', { name: 'Storage' })
  getByRole('heading', { name: 'Storage beers (0/1)' })
  getByRole('link', { name: brewery.name })
  getByRole('link', { name: storage.beerName })
  getByRole('link', { name: style.name })
  getByText(storage.bestBefore.split('T')[0])
  assertDeepEqual(queryByRole('heading', { name: 'Statistics' }), null)
})

test('renders storage beers on an unknown tab', () => {
  const { getByRole } = renderStorages({
    role: Role.viewer,
    tab: 'unknown',
    setTab: dontCall,
  })
  getByRole('heading', { name: 'Storage beers (0/1)' })
})

test('renders storage stats on the stats tab', () => {
  const { getByRole, getByText, queryByRole } = renderStorages({
    role: Role.viewer,
    tab: 'stats',
    setTab: dontCall,
  })
  getByRole('heading', { name: 'Statistics' })
  getByText('2024-04')
  getByText('15')
  assertDeepEqual(queryByRole('heading', { name: 'Storage beers (0/1)' }), null)
})

test('renders creating a storage beer on the create tab for an admin', () => {
  const { getByRole, queryByRole } = renderStorages({
    role: Role.admin,
    tab: 'create',
    setTab: dontCall,
  })
  getByRole('heading', { name: 'Create storage beer' })
  assertDeepEqual(queryByRole('heading', { name: 'Storage beers (0/1)' }), null)
})

test('renders storage beers on the create tab for a viewer', () => {
  const { getByRole, queryByRole } = renderStorages({
    role: Role.viewer,
    tab: 'create',
    setTab: dontCall,
  })
  getByRole('heading', { name: 'Storage beers (0/1)' })
  assertDeepEqual(queryByRole('heading', { name: 'Create storage beer' }), null)
})

test('shows the create tab to an admin', () => {
  const { getByRole } = renderStorages({
    role: Role.admin,
    tab: undefined,
    setTab: dontCall,
  })
  getByRole('button', { name: 'Storage beers' })
  getByRole('button', { name: 'Stats' })
  getByRole('button', { name: 'Create' })
})

test('hides the create tab from a viewer', () => {
  const { getByRole, queryByRole } = renderStorages({
    role: Role.viewer,
    tab: undefined,
    setTab: dontCall,
  })
  getByRole('button', { name: 'Storage beers' })
  getByRole('button', { name: 'Stats' })
  assertDeepEqual(queryByRole('button', { name: 'Create' }), null)
})

test('selects a tab', async () => {
  const user = setupUser()
  const setTab = mockFunction<[tab: string]>()
  const { getByRole } = renderStorages({
    role: Role.admin,
    tab: undefined,
    setTab,
  })
  await user.click(getByRole('button', { name: 'Create' }))
  assertCalledWith(setTab, ['create'])
})

test('does not select the selected tab again', async () => {
  const user = setupUser()
  const { getByRole } = renderStorages({
    role: Role.viewer,
    tab: 'stats',
    setTab: dontCall,
  })
  await user.click(getByRole('button', { name: 'Stats' }))
})

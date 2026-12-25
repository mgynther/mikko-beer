import { test } from '../../../test'
import { assertDeepEqual, assertDefined } from '../../../assert'
import { mockFunction } from '../../../mock'
import { render } from '../../../render'
import { fireEvent } from '../../../fire-event'
import { setupUser } from '../../../user-event'
import CreateStorage from '../../../../src/components/internal/storage/CreateStorage'
import type { UseDebounce } from '../../../../src/components/types/types'
import type {
  CreateBeerIf,
  SearchBeerIf,
} from '../../../../src/components/types/beer/types'
import type { ReviewContainerIf } from '../../../../src/components/types/review/types'
import type { SearchFieldIf } from '../../../../src/components/types/search/types'
import type { CreateStorageIf } from '../../../../src/components/types/storage/types'
import { dontCall } from '../../../dont-call'
import { buildBeer } from '../../types/beer/builders'
import { buildCreatedStorage } from '../../types/storage/builders'
import type {
  CreatedStorage,
  CreateStorageRequest,
} from '../../../../src/components/types/storage/types'

const useDebounce: UseDebounce<string> = (str) => [str, false]

const dontCreate = {
  create: dontCall,
  isLoading: false,
}

const beerId = '320ea456-b51a-408a-bf3f-9f69488fd551'
const beerName = 'Severin'
const beerSearchResult = buildBeer({
  id: beerId,
  name: beerName,
  breweries: [
    {
      id: '95ba8194-8263-4f98-9cfc-5a26a07ecc10',
      name: 'Koskipanimo',
      country: undefined,
    },
  ],
})

const searchFieldIf: SearchFieldIf = {
  useSearchField: () => ({
    activate: () => undefined,
    isActive: true,
  }),
  useDebounce,
}

const beerSearchIf: SearchBeerIf = {
  useSearch: () => ({
    search: async () => [beerSearchResult],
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

const containerId = 'b1afbf73-74be-46c7-967f-238975bba841'
const containerListResult = {
  id: containerId,
  type: 'bottle',
  size: '0.33',
}

const reviewContainerIf: ReviewContainerIf = {
  createIf: {
    useCreate: () => dontCreate,
  },
  listIf: {
    useList: () => ({
      data: {
        containers: [containerListResult],
      },
      isLoading: false,
    }),
  },
}

const dontCreateStorageIf: CreateStorageIf = {
  useCreate: () => ({
    create: dontCall,
    hasError: true,
    isLoading: false,
  }),
}

test('creates storage', async () => {
  const user = setupUser()
  const create = mockFunction<
    [request: CreateStorageRequest],
    Promise<CreatedStorage>
  >(async () => buildCreatedStorage())
  const {
    findByRole,
    getAllByRole,
    getByLabelText,
    getByPlaceholderText,
    getByRole,
  } = render(
    <CreateStorage
      selectBeerIf={{
        create: dontCreateBeerIf,
        search: beerSearchIf,
      }}
      createStorageIf={{
        useCreate: () => ({
          create,
          hasError: false,
          isLoading: false,
        }),
      }}
      reviewContainerIf={reviewContainerIf}
    />,
  )

  const selects = getAllByRole('radio', { name: 'Select' })
  await user.click(selects[0])
  const beerSearch = getByPlaceholderText('Search beer')
  assertDefined(beerSearch)
  beerSearch.focus()
  await user.paste('Seve')
  const beerOption = await findByRole('option', {
    name: 'Severin (Koskipanimo)',
  })
  assertDefined(beerOption)
  await user.click(beerOption)
  const containerSelect = getByRole('combobox', { name: 'Container' })
  await user.click(containerSelect)
  const bottle = getByRole('option', { name: 'bottle 0.33' })
  await user.selectOptions(containerSelect, bottle)

  const date = '2023-12-25'
  const dateInput = getByLabelText('Best before')
  fireEvent.change(dateInput, { target: { value: date } })

  const createButton = getByRole('button', { name: 'Create storage beer' })
  await user.click(createButton)

  assertDeepEqual(create.mock.calls, [
    [
      {
        beer: beerId,
        container: containerId,
        bestBefore: new Date(`${date}T12:00:00.000`).toISOString(),
      },
    ],
  ])
})

test('clears beer', async () => {
  const user = setupUser()
  const { findByRole, getAllByRole, getByPlaceholderText, getByRole } = render(
    <CreateStorage
      selectBeerIf={{
        create: dontCreateBeerIf,
        search: beerSearchIf,
      }}
      createStorageIf={dontCreateStorageIf}
      reviewContainerIf={reviewContainerIf}
    />,
  )

  const selects = getAllByRole('radio', { name: 'Select' })
  await user.click(selects[0])
  const beerSearch = getByPlaceholderText('Search beer')
  assertDefined(beerSearch)
  beerSearch.focus()
  await user.paste('Seve')
  const beerOption = await findByRole('option', {
    name: 'Severin (Koskipanimo)',
  })
  assertDefined(beerOption)
  await user.click(beerOption)

  const changeButton = getByRole('button', { name: 'Change' })
  await user.click(changeButton)
  getByPlaceholderText('Name')
})

test('clears container', async () => {
  const user = setupUser()
  const { getByRole } = render(
    <CreateStorage
      selectBeerIf={{
        create: dontCreateBeerIf,
        search: beerSearchIf,
      }}
      createStorageIf={dontCreateStorageIf}
      reviewContainerIf={reviewContainerIf}
    />,
  )

  const containerSelect = getByRole('combobox', { name: 'Container' })
  await user.click(containerSelect)
  const bottle = getByRole('option', { name: 'bottle 0.33' })
  await user.selectOptions(containerSelect, bottle)

  const changeButton = getByRole('button', { name: 'Change' })
  await user.click(changeButton)
  getByRole('combobox', { name: 'Container' })
})

test('shows error', async () => {
  const { getByText } = render(
    <CreateStorage
      selectBeerIf={{
        create: dontCreateBeerIf,
        search: beerSearchIf,
      }}
      createStorageIf={dontCreateStorageIf}
      reviewContainerIf={reviewContainerIf}
    />,
  )

  getByText(/Creating failed. Please check data/)
})

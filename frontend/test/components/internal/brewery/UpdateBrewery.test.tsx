import { test } from '../../../test'
import {
  assertCallCount,
  assertDeepEqual,
  assertDefined,
  assertEqual,
} from '../../../assert'
import { mockFunction } from '../../../mock'
import type { MockFunction } from '../../../mock'
import { render } from '../../../render'
import type { RenderResult } from '../../../render'
import { setupUser } from '../../../user-event'
import UpdateBrewery from '../../../../src/components/internal/brewery/UpdateBrewery'
import { countryPlaceholder } from '../../../../src/components/internal/brewery/BreweryEditor'
import { dontCall } from '../../../dont-call'
import type {
  BreweryWithParentIds,
  BreweryWithParents,
  SearchBreweryIf,
} from '../../../../src/components/types/brewery/types'
import type { UseDebounce } from '../../../../src/components/types/types'

const newNamePlaceholder = 'New name'
const errorMessage = 'Error saving. Please check parents and try again'

const useDebounce: UseDebounce<string> = (str) => [str, false]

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

const mikkellerUsa: BreweryWithParents = {
  id: 'a992b512-c636-486c-a85f-33938da9101c',
  name: 'Mikkeller USA',
  country: 'US',
  parents: [mikkeller],
}

const noSearch: SearchBreweryIf = {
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

const searchAleSmith: SearchBreweryIf = {
  useSearch: () => ({
    search: async () => [aleSmith],
    isLoading: false,
  }),
  searchFieldIf: {
    useSearchField: () => ({
      activate: () => undefined,
      isActive: true,
    }),
    useDebounce,
  },
}

interface UpdateState {
  hasError: boolean
  isSuccess: boolean
}

function renderUpdate(
  update: (brewery: BreweryWithParentIds) => Promise<void>,
  options: {
    state?: UpdateState
    searchBreweryIf?: SearchBreweryIf
    onCancel?: () => void
    onSaved?: () => void
  } = {},
): RenderResult {
  const state = options.state ?? { hasError: false, isSuccess: false }
  return render(
    <UpdateBrewery
      initialBrewery={mikkellerUsa}
      searchBreweryIf={options.searchBreweryIf ?? noSearch}
      updateBreweryHookIf={{
        useUpdate: () => ({
          update,
          hasError: state.hasError,
          isLoading: false,
          isSuccess: state.isSuccess,
        }),
      }}
      onCancel={options.onCancel ?? dontCall}
      onSaved={options.onSaved ?? ((): void => undefined)}
    />,
  )
}

function mockUpdate(): MockFunction<
  [brewery: BreweryWithParentIds],
  Promise<void>
> {
  return mockFunction<[brewery: BreweryWithParentIds], Promise<void>>(
    async () => undefined,
  )
}

test('updates brewery name keeping its parents', async () => {
  const user = setupUser()
  const update = mockUpdate()
  const { getByPlaceholderText, getByRole } = renderUpdate(update)
  const nameInput = getByPlaceholderText(newNamePlaceholder)
  await user.clear(nameInput)
  await user.type(nameInput, 'Mikkeller San Diego')
  await user.click(getByRole('button', { name: 'Save' }))
  assertDeepEqual(update.mock.calls, [
    [
      {
        id: mikkellerUsa.id,
        name: 'Mikkeller San Diego',
        country: 'US',
        parents: [mikkeller.id],
      },
    ],
  ])
})

test('updates brewery country', async () => {
  const user = setupUser()
  const update = mockUpdate()
  const { getByPlaceholderText, getByRole } = renderUpdate(update)
  const countryInput = getByPlaceholderText(countryPlaceholder)
  await user.clear(countryInput)
  await user.click(getByRole('button', { name: 'Save' }))
  assertDeepEqual(update.mock.calls, [
    [
      {
        id: mikkellerUsa.id,
        name: mikkellerUsa.name,
        country: undefined,
        parents: [mikkeller.id],
      },
    ],
  ])
})

test('adds a parent', async () => {
  const user = setupUser()
  const update = mockUpdate()
  const { getByPlaceholderText, getByRole } = renderUpdate(update, {
    searchBreweryIf: searchAleSmith,
  })
  await user.type(getByPlaceholderText('Search brewery'), 'AleS')
  await user.click(getByRole('option', { name: 'AleSmith \u{1F1FA}\u{1F1F8}' }))
  await user.click(getByRole('button', { name: 'Save' }))
  assertDeepEqual(update.mock.calls, [
    [
      {
        id: mikkellerUsa.id,
        name: mikkellerUsa.name,
        country: 'US',
        parents: [mikkeller.id, aleSmith.id],
      },
    ],
  ])
})

test('removes a parent', async () => {
  const user = setupUser()
  const update = mockUpdate()
  const { getByRole } = renderUpdate(update)
  await user.click(getByRole('button', { name: 'Remove' }))
  await user.click(getByRole('button', { name: 'Save' }))
  assertDeepEqual(update.mock.calls, [
    [
      {
        id: mikkellerUsa.id,
        name: mikkellerUsa.name,
        country: 'US',
        parents: [],
      },
    ],
  ])
})

test('does not save before anything changes', () => {
  const { getByRole } = renderUpdate(dontCall)
  assertEqual(
    getByRole('button', { name: 'Save' }).hasAttribute('disabled'),
    true,
  )
})

test('does not save an invalid name', async () => {
  const user = setupUser()
  const { getByPlaceholderText, getByRole } = renderUpdate(dontCall)
  await user.clear(getByPlaceholderText(newNamePlaceholder))
  assertEqual(
    getByRole('button', { name: 'Save' }).hasAttribute('disabled'),
    true,
  )
})

test('reports saved once the update succeeds', () => {
  const onSaved = mockFunction<[]>()
  renderUpdate(dontCall, {
    state: { hasError: false, isSuccess: true },
    onSaved,
  })
  assertCallCount(onSaved, 1)
})

test('does not report saved before the update succeeds', async () => {
  const user = setupUser()
  const onSaved = mockFunction<[]>()
  const { getByRole } = renderUpdate(mockUpdate(), { onSaved })
  await user.click(getByRole('button', { name: 'Remove' }))
  await user.click(getByRole('button', { name: 'Save' }))
  assertCallCount(onSaved, 0)
})

test('shows an error when the update fails', () => {
  const { getByText } = renderUpdate(dontCall, {
    state: { hasError: true, isSuccess: false },
  })
  assertDefined(getByText(errorMessage))
})

test('shows no error before the update fails', () => {
  const { queryByText } = renderUpdate(dontCall)
  assertEqual(queryByText(errorMessage), null)
})

test('cancels update', async () => {
  const user = setupUser()
  const onCancel = mockFunction<[]>()
  const { getByRole } = renderUpdate(dontCall, { onCancel })
  await user.click(getByRole('button', { name: 'Cancel' }))
  assertDeepEqual(onCancel.mock.calls, [[]])
})

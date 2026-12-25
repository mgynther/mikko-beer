import { test } from '../../../test'
import { assertDeepEqual, assertDefined, assertEqual } from '../../../assert'
import { mockFunction } from '../../../mock'
import { render } from '../../../render'
import { setupUser } from '../../../user-event'
import BreweryParents from '../../../../src/components/internal/brewery/BreweryParents'
import type { UseDebounce } from '../../../../src/components/types/types'
import type { SearchBreweryIf } from '../../../../src/components/types/brewery/types'
import type { SearchFieldIf } from '../../../../src/components/types/search/types'
import { dontCall } from '../../../dont-call'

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

test('renders parents with their flags', () => {
  const { getByText } = render(
    <BreweryParents
      initialParents={[mikkeller, aleSmith]}
      searchBreweryIf={noSearch}
      select={dontCall}
    />,
  )
  assertDefined(getByText('Mikkeller \u{1F1E9}\u{1F1F0}'))
  assertDefined(getByText('AleSmith \u{1F1FA}\u{1F1F8}'))
})

test('renders a parent without a country by name', () => {
  const { getByText } = render(
    <BreweryParents
      initialParents={[{ ...mikkeller, country: undefined }]}
      searchBreweryIf={noSearch}
      select={dontCall}
    />,
  )
  assertDefined(getByText('Mikkeller'))
})

test('removes parent', async () => {
  const user = setupUser()
  const select = mockFunction<[parents: string[]]>()
  const { getAllByRole } = render(
    <BreweryParents
      initialParents={[mikkeller, aleSmith]}
      searchBreweryIf={noSearch}
      select={select}
    />,
  )
  const removeButtons = getAllByRole('button', { name: 'Remove' })
  assertEqual(removeButtons.length, 2)
  await user.click(removeButtons[0])
  assertDeepEqual(select.mock.calls, [[[aleSmith.id]]])
})

test('adds parent', async () => {
  const user = setupUser()
  const select = mockFunction<[parents: string[]]>()
  const search = mockFunction<[name: string], Promise<(typeof aleSmith)[]>>(
    async () => [aleSmith],
  )
  const searchFieldIf: SearchFieldIf = {
    useSearchField: () => ({
      activate: () => undefined,
      isActive: true,
    }),
    useDebounce,
  }
  const { getByPlaceholderText, getByRole } = render(
    <BreweryParents
      initialParents={[mikkeller]}
      searchBreweryIf={{
        useSearch: () => ({ search, isLoading: false }),
        searchFieldIf,
      }}
      select={select}
    />,
  )
  await user.type(getByPlaceholderText('Search brewery'), 'AleS')
  await user.click(getByRole('option', { name: 'AleSmith \u{1F1FA}\u{1F1F8}' }))
  assertDeepEqual(select.mock.calls, [[[mikkeller.id, aleSmith.id]]])
})

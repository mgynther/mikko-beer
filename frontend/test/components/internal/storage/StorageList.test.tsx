import { test } from '../../../test'
import { assertDeepEqual } from '../../../assert'
import { render } from '../../../render'
import StorageList from '../../../../src/components/internal/storage/StorageList'
import { loadingIndicatorText } from '../../../../src/components/internal/common/LoadingIndicator'
import type { DeleteStorageIf } from '../../../../src/components/types/storage/types'
import { Role } from '../../../../src/components/types/user/types'
import { dontCall } from '../../../dont-call'
import { testLink } from '../../link'
import { buildLogin } from '../../types/login/builders'
import { buildStorage } from '../../types/storage/builders'
import { buildUser } from '../../types/user/builders'

const breweryOne = {
  id: 'a2725b45-e4d8-4892-a54b-e610f5b72aa9',
  name: 'Koskipanimo',
  country: undefined,
}

const breweryTwo = {
  id: 'cb968974-3471-4c2c-8553-10dfd7236404',
  name: 'Mallaskoski',
  country: undefined,
}

const styleOne = {
  id: '3839e4d6-7bf7-4289-86b2-96b95737beaa',
  name: 'American IPA',
}

const styleTwo = {
  id: 'f97b4276-e140-404e-a2c8-ae276d5ff88b',
  name: 'Doppelbock',
}

const storageOne = buildStorage({
  id: 'e09ad3aa-6ce2-4963-968d-fc28065f8229',
  beerName: 'Severin',
  bestBefore: '2023-12-10T12:00:00.000',
  breweries: [breweryOne],
  hasReview: false,
  styles: [styleOne],
})

const storageTwo = buildStorage({
  id: 'e734f0b3-1e62-46e6-8566-0ebf1659baa9',
  beerName: 'Yuletide Doppelbock',
  bestBefore: '2024-11-01T12:00:00.000',
  breweries: [breweryTwo],
  hasReview: true,
  styles: [styleTwo],
})

const adminLogin = buildLogin({ user: buildUser({ role: Role.admin }) })

const dontDeleteStorageIf: DeleteStorageIf = {
  useDelete: () => ({
    delete: dontCall,
  }),
  getLogin: () => adminLogin,
}

test('renders storage list', async () => {
  const { getByRole, getByText } = render(
    <StorageList
      linkComponent={testLink}
      deleteStorageIf={dontDeleteStorageIf}
      isLoading={false}
      isTitleVisible={true}
      storages={[storageOne, storageTwo]}
    />,
  )
  getByRole('link', { name: breweryOne.name })
  getByRole('link', { name: storageOne.beerName })
  getByRole('link', { name: styleOne.name })
  getByText(storageOne.bestBefore.split('T')[0])
  getByRole('link', { name: breweryTwo.name })
  getByRole('link', { name: storageTwo.beerName })
  getByRole('link', { name: styleTwo.name })
  getByText(storageTwo.bestBefore.split('T')[0])
  getByRole('heading', { name: 'Storage (1/2)' })
})

test('tells there are no beers in storage', () => {
  const { getByRole, getByText, queryByText } = render(
    <StorageList
      linkComponent={testLink}
      deleteStorageIf={dontDeleteStorageIf}
      isLoading={false}
      isTitleVisible={true}
      storages={[]}
    />,
  )
  getByRole('heading', { name: 'Storage (0/0)' })
  getByText('No beers in storage')
  assertDeepEqual(queryByText('Best before'), null)
})

test('titles storage without a count until loaded', () => {
  const { getByRole, queryByText } = render(
    <StorageList
      linkComponent={testLink}
      deleteStorageIf={dontDeleteStorageIf}
      isLoading={true}
      isTitleVisible={true}
      storages={undefined}
    />,
  )
  getByRole('heading', { name: 'Storage' })
  assertDeepEqual(queryByText('No beers in storage'), null)
  assertDeepEqual(queryByText('Best before'), null)
})

test('does not claim to load storages that failed to load', () => {
  // A failed request leaves the storages undefined without loading them.
  const { getByRole, queryByText } = render(
    <StorageList
      linkComponent={testLink}
      deleteStorageIf={dontDeleteStorageIf}
      isLoading={false}
      isTitleVisible={true}
      storages={undefined}
    />,
  )
  getByRole('heading', { name: 'Storage' })
  assertDeepEqual(queryByText(loadingIndicatorText), null)
  assertDeepEqual(queryByText('No beers in storage'), null)
})

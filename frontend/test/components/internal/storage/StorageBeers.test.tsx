import { test } from '../../../test'
import { render } from '../../../render'
import StorageBeers from '../../../../src/components/internal/storage/StorageBeers'
import type {
  ListStoragesIf,
  StorageList,
} from '../../../../src/components/types/storage/types'
import type { GetLogin } from '../../../../src/components/types/login/types'
import { Role } from '../../../../src/components/types/user/types'
import { dontCall } from '../../../dont-call'
import { buildLogin } from '../../types/login/builders'
import { buildStorage } from '../../types/storage/builders'
import { buildUser } from '../../types/user/builders'
import { testLink } from '../../link'

const getLogin: GetLogin = () =>
  buildLogin({ user: buildUser({ role: Role.viewer }) })

function listStoragesIf(storages: StorageList | undefined): ListStoragesIf {
  return {
    useList: () => ({
      storages,
      isLoading: storages === undefined,
    }),
    delete: {
      useDelete: () => ({
        delete: dontCall,
      }),
      getLogin,
    },
  }
}

test('counts storage beers without a review in the title', () => {
  const storages = [
    buildStorage({ beerName: 'Severin', hasReview: true }),
    buildStorage({ beerName: 'Lahden Erikois', hasReview: false }),
  ]
  const { getByRole } = render(
    <StorageBeers
      linkComponent={testLink}
      listStoragesIf={listStoragesIf({ storages })}
    />,
  )
  getByRole('heading', { name: 'Storage beers (1/2)' })
  getByRole('link', { name: 'Severin' })
  getByRole('link', { name: 'Lahden Erikois' })
})

test('titles storage beers without a count while loading', () => {
  const { getByRole } = render(
    <StorageBeers
      linkComponent={testLink}
      listStoragesIf={listStoragesIf(undefined)}
    />,
  )
  getByRole('heading', { name: 'Storage beers' })
})

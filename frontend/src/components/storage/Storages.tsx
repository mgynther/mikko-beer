import type React from 'react'

import type { ReviewContainerIf } from '../types/review/types'

import type { SelectBeerIf } from '../types/beer/types'
import type { GetLogin, Login } from '../types/login/types'
import type {
  CreateStorageIf,
  ListStoragesIf,
  StorageStatsIf,
  StorageTabIf,
} from '../types/storage/types'
import { Role } from '../types/user/types'

import CreateStorage from '../internal/storage/CreateStorage'
import Stats from '../internal/storage/Stats'
import StorageBeers from '../internal/storage/StorageBeers'
import StorageTabMenu from '../internal/storage/StorageTabMenu'
import {
  type StorageTab,
  storageTabs,
  toStorageTab,
} from '../internal/storage/storage-tab'
import type { LinkComponent } from '../common/link'

interface Props {
  linkComponent: LinkComponent
  getLogin: GetLogin
  listStoragesIf: ListStoragesIf
  selectBeerIf: SelectBeerIf
  createStorageIf: CreateStorageIf
  reviewContainerIf: ReviewContainerIf
  statsIf: StorageStatsIf
  tabIf: StorageTabIf
}

function Storages(props: Props): React.JSX.Element {
  const login: Login = props.getLogin()
  const isAdmin = login.user?.role === Role.admin
  const tabs = storageTabs(isAdmin)
  const search = props.tabIf.useUrlSearchParams()
  const tab = toStorageTab(search.get('tab'), tabs)

  function selectTab(newTab: StorageTab): void {
    if (tab === newTab) {
      return
    }
    props.tabIf.setTab(newTab)
  }

  return (
    <div>
      <h3>Storage</h3>
      <StorageTabMenu tabs={tabs} selected={tab} select={selectTab} />
      <hr />
      {tab === 'beers' && (
        <StorageBeers
          linkComponent={props.linkComponent}
          listStoragesIf={props.listStoragesIf}
        />
      )}
      {tab === 'stats' && <Stats statsIf={props.statsIf} />}
      {tab === 'create' && (
        <CreateStorage
          selectBeerIf={props.selectBeerIf}
          createStorageIf={props.createStorageIf}
          reviewContainerIf={props.reviewContainerIf}
        />
      )}
    </div>
  )
}

export default Storages

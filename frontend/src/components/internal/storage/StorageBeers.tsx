import type React from 'react'

import type { ListStoragesIf } from '../../types/storage/types'
import type { LinkComponent } from '../../common/link'

import StorageList from './StorageList'
import { countText } from './count-text'

interface Props {
  linkComponent: LinkComponent
  listStoragesIf: ListStoragesIf
}

function StorageBeers(props: Props): React.JSX.Element {
  const { storages, isLoading } = props.listStoragesIf.useList()

  const storageItems = storages === undefined ? [] : [...storages.storages]
  const title =
    storages === undefined
      ? 'Storage beers'
      : `Storage beers (${countText(storageItems)})`

  return (
    <div>
      <h4>{title}</h4>
      <StorageList
        linkComponent={props.linkComponent}
        deleteStorageIf={props.listStoragesIf.delete}
        isLoading={isLoading}
        isTitleVisible={false}
        storages={storageItems}
      />
    </div>
  )
}

export default StorageBeers

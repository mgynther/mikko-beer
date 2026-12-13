import type React from 'react'

import type { ListStoragesByIf } from '../../types/storage/types'
import StorageList from '../storage/StorageList'
import type { LinkComponent } from '../../common/link'

interface Props {
  linkComponent: LinkComponent
  beerId: string
  listStoragesByBeerIf: ListStoragesByIf
}

const BeerStorages = (props: Props): React.JSX.Element => {
  const { storages, isLoading } = props.listStoragesByBeerIf.useList(
    props.beerId,
  )
  return (
    <StorageList
      linkComponent={props.linkComponent}
      deleteStorageIf={props.listStoragesByBeerIf.delete}
      isLoading={isLoading}
      isTitleVisible={true}
      storages={storages?.storages}
    />
  )
}

export default BeerStorages

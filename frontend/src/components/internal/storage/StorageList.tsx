import type React from 'react'

import type { DeleteStorageIf, Storage } from '../../types/storage/types'

import LoadingIndicator from '../common/LoadingIndicator'
import { confirmDialog } from '../confirm'
import StorageItem from './StorageItem'

import './StorageList.css'
import { countText } from './count-text'
import type { LinkComponent } from '../../common/link'

interface Props {
  linkComponent: LinkComponent
  deleteStorageIf: DeleteStorageIf
  isLoading: boolean
  isTitleVisible: boolean
  storages: Storage[] | undefined
}

function StorageList(props: Props): React.JSX.Element {
  const storages = props.storages
  const title =
    storages === undefined ? 'Storage' : `Storage (${countText(storages)})`
  return (
    <div>
      {props.isTitleVisible && <h4>{title}</h4>}
      <LoadingIndicator isLoading={props.isLoading} />
      {storages?.length === 0 && <p>No beers in storage</p>}
      {storages !== undefined && storages.length > 0 && (
        <>
          <div className='StorageHeading'>
            <div className='BeerBreweries'>Breweries</div>
            <div className='BeerName'>Beer name (reviewed *)</div>
            <div className='BeerStyles'>Styles</div>
            <div className='BestBefore'>Best before</div>
            <div className='Actions'></div>
          </div>
          {storages.map((storage: Storage) => (
            <StorageItem
              linkComponent={props.linkComponent}
              key={storage.id}
              deleteStorageIf={props.deleteStorageIf}
              confirm={confirmDialog}
              storage={storage}
            />
          ))}
        </>
      )}
    </div>
  )
}

export default StorageList

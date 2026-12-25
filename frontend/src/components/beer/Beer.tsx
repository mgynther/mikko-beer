import type React from 'react'
import { useState } from 'react'

import type { TabIf, UseUrlPathParams } from '../types/types'

import type {
  GetBeerIf,
  Beer as BeerType,
  UpdateBeerLoginIf,
} from '../types/beer/types'

import type { ListReviewsByIf } from '../types/review/types'
import type { ListStoragesByIf } from '../types/storage/types'

import { EditableMode } from '../internal/common/EditableMode'
import EditButton from '../internal/common/EditButton'

import Links from '../internal/common/Links'
import {
  breweryLinkItemsWithFlags,
  styleLinkItems,
} from '../internal/link-items'
import LoadingIndicator from '../internal/common/LoadingIndicator'
import NotFound from '../internal/common/NotFound'

import UpdateBeer from '../internal/beer/UpdateBeer'

import './Beer.css'
import BeerStorages from '../internal/beer/BeerStorages'
import ReviewsBy from '../internal/review/ReviewsBy'
import type { LinkComponent } from '../common/link'
import TabButtonRow from '../internal/common/TabButtonRow'
import { selectedTab } from '../internal/common/selected-tab'
import { beerTabs } from '../internal/beer/beer-tab'

interface Props {
  linkComponent: LinkComponent
  listReviewsByBeerIf: ListReviewsByIf
  listStoragesByBeerIf: ListStoragesByIf
  useUrlPathParams: UseUrlPathParams
  updateBeerLoginIf: UpdateBeerLoginIf
  getBeerIf: GetBeerIf
  tabIf: TabIf
}

function Beer(props: Props): React.JSX.Element {
  const { beerId } = props.useUrlPathParams()
  const [mode, setMode] = useState(EditableMode.View)
  const [initialBeer, setInitialBeer] = useState<BeerType | undefined>(
    undefined,
  )
  if (beerId === undefined) {
    throw new Error('Beer component without beerId. Should not happen.')
  }
  const { beer, isLoading } = props.getBeerIf.useGetBeer(beerId)
  const { storages } = props.listStoragesByBeerIf.useList(beerId)
  const tabs = beerTabs(storages?.storages)
  const tab = selectedTab(
    props.tabIf.useUrlSearchParams().get('tab'),
    tabs,
    'reviews',
  )
  if (isLoading) return <LoadingIndicator isLoading={true} />
  if (beer === undefined) return <NotFound />
  return (
    <div>
      {mode === EditableMode.View && (
        <>
          <div className='FlexRow'>
            <div>
              <h3>{beer.name}</h3>
            </div>
            <div>
              <EditButton
                disabled={false}
                getLogin={props.updateBeerLoginIf.getLogin}
                onClick={() => {
                  setMode(EditableMode.Edit)
                  setInitialBeer({ ...beer })
                }}
              />
            </div>
          </div>
          <div className='BeerInfoGroup'>
            <div className='BeerInfo'>
              <h5>Breweries</h5>
              <div>
                <Links
                  linkComponent={props.linkComponent}
                  items={breweryLinkItemsWithFlags(beer.breweries)}
                />
              </div>
            </div>
            <div className='BeerInfo'>
              <h5>Styles</h5>
              <div>
                <Links
                  linkComponent={props.linkComponent}
                  items={styleLinkItems(beer.styles)}
                />
              </div>
            </div>
          </div>
        </>
      )}
      {mode === EditableMode.Edit && initialBeer !== undefined && (
        <UpdateBeer
          updateBeerIf={{
            useUpdate: props.updateBeerLoginIf.useUpdate,
            editBeerIf: props.updateBeerLoginIf.editBeerIf,
          }}
          initialBeer={initialBeer}
          onCancel={() => {
            setInitialBeer(undefined)
            setMode(EditableMode.View)
          }}
          onSaved={() => {
            setMode(EditableMode.View)
          }}
        />
      )}
      <TabButtonRow tabs={tabs} selected={tab} select={props.tabIf.setTab} />
      <hr />
      {tab === 'reviews' && (
        <ReviewsBy
          linkComponent={props.linkComponent}
          id={beerId}
          listReviewsByIf={props.listReviewsByBeerIf}
        />
      )}
      {tab === 'storage' && (
        <BeerStorages
          linkComponent={props.linkComponent}
          beerId={beerId}
          listStoragesByBeerIf={props.listStoragesByBeerIf}
        />
      )}
    </div>
  )
}

export default Beer

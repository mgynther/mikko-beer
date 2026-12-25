import type React from 'react'
import { useState } from 'react'

import type { TabIf, UseUrlPathParams } from '../types/types'

import type {
  Brewery as BreweryType,
  BreweryWithParents,
  GetBreweryIf,
  UpdateBreweryIf,
} from '../types/brewery/types'
import type { ListReviewsByIf } from '../types/review/types'
import type { ListStoragesByIf } from '../types/storage/types'

import { EditableMode } from '../internal/common/EditableMode'
import Flag from '../internal/common/Flag'
import EditButton from '../internal/common/EditButton'
import LoadingIndicator from '../internal/common/LoadingIndicator'

import Stats from '../stats/Stats'

import Links from '../internal/common/Links'
import { breweryLinkItemsWithFlags } from '../internal/link-items'
import UpdateBrewery from '../internal/brewery/UpdateBrewery'

import '../common/FlexRow.css'
import './Brewery.css'
import type { StatsIf } from '../types/stats/types'
import BreweryStorages from '../internal/brewery/BreweryStorages'
import ReviewsBy from '../internal/review/ReviewsBy'
import NotFound from '../internal/common/NotFound'
import TabButtonRow from '../internal/common/TabButtonRow'
import { breweryTabs } from '../internal/brewery/brewery-tab'
import { selectedTab } from '../internal/common/selected-tab'
import type { LinkComponent } from '../common/link'

interface NoLinksProps {
  breweries: BreweryType[]
}

function NoLinks(props: NoLinksProps): React.JSX.Element | null {
  if (props.breweries.length > 0) return null
  return <>-</>
}

interface Props {
  linkComponent: LinkComponent
  listReviewsByBreweryIf: ListReviewsByIf
  listStoragesByBreweryIf: ListStoragesByIf
  useUrlPathParams: UseUrlPathParams
  getBreweryIf: GetBreweryIf
  updateBreweryIf: UpdateBreweryIf
  statsIf: StatsIf
  tabIf: TabIf
}

function Brewery(props: Props): React.JSX.Element {
  const { breweryId } = props.useUrlPathParams()
  const [mode, setMode] = useState(EditableMode.View)
  const [initialBrewery, setInitialBrewery] = useState<
    BreweryWithParents | undefined
  >(undefined)
  if (breweryId === undefined) {
    throw new Error('Brewery component without breweryId. Should not happen.')
  }
  const { brewery, isLoading } = props.getBreweryIf.useGet(breweryId)
  const { storages } = props.listStoragesByBreweryIf.useList(breweryId)
  const tabs = breweryTabs(storages?.storages)
  const tab = selectedTab(
    props.tabIf.useUrlSearchParams().get('tab'),
    tabs,
    'stats',
  )
  if (isLoading) return <LoadingIndicator isLoading={true} />
  if (brewery === undefined) return <NotFound />
  return (
    <div>
      {mode === EditableMode.View && (
        <>
          <div className='FlexRow'>
            <div>
              <h3>
                {brewery.name} <Flag country={brewery.country} />
              </h3>
            </div>
            <div>
              <EditButton
                disabled={false}
                getLogin={props.updateBreweryIf.getLogin}
                onClick={() => {
                  setMode(EditableMode.Edit)
                  setInitialBrewery({
                    id: brewery.id,
                    name: brewery.name,
                    country: brewery.country,
                    parents: brewery.parents,
                  })
                }}
              />
            </div>
          </div>
          <div className='BreweryInfoGroup'>
            <div className='BreweryInfo'>
              <h5>Parents</h5>
              <div>
                <Links
                  linkComponent={props.linkComponent}
                  items={breweryLinkItemsWithFlags(brewery.parents)}
                />
                <NoLinks breweries={brewery.parents} />
              </div>
            </div>
            <div className='BreweryInfo'>
              <h5>Children</h5>
              <div>
                <Links
                  linkComponent={props.linkComponent}
                  items={breweryLinkItemsWithFlags(brewery.children)}
                />
                <NoLinks breweries={brewery.children} />
              </div>
            </div>
          </div>
        </>
      )}
      {mode === EditableMode.Edit && initialBrewery !== undefined && (
        <UpdateBrewery
          updateBreweryHookIf={{
            useUpdate: props.updateBreweryIf.useUpdate,
          }}
          searchBreweryIf={props.updateBreweryIf.searchBreweryIf}
          initialBrewery={initialBrewery}
          onCancel={() => {
            setInitialBrewery(undefined)
            setMode(EditableMode.View)
          }}
          onSaved={() => {
            setMode(EditableMode.View)
          }}
        />
      )}
      <TabButtonRow tabs={tabs} selected={tab} select={props.tabIf.setTab} />
      <hr />
      {tab === 'stats' && (
        <Stats
          linkComponent={props.linkComponent}
          statsIf={props.statsIf}
          breweryId={brewery.id}
          locationId={undefined}
          styleId={undefined}
        />
      )}
      {tab === 'reviews' && (
        <ReviewsBy
          linkComponent={props.linkComponent}
          id={breweryId}
          listReviewsByIf={props.listReviewsByBreweryIf}
        />
      )}
      {tab === 'storage' && (
        <BreweryStorages
          linkComponent={props.linkComponent}
          breweryId={breweryId}
          listStoragesByBreweryIf={props.listStoragesByBreweryIf}
        />
      )}
    </div>
  )
}

export default Brewery

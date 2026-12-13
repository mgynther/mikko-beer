import type React from 'react'
import { useState } from 'react'

import type { TabIf, UseUrlPathParams } from '../types/types'

import type {
  Location as LocationType,
  GetLocationIf,
  UpdateLocationIf,
} from '../types/location/types'

import { EditableMode } from '../internal/common/EditableMode'
import EditButton from '../internal/common/EditButton'
import LoadingIndicator from '../internal/common/LoadingIndicator'

import UpdateLocation from '../internal/location/UpdateLocation'

import '../common/FlexRow.css'
import NotFound from '../internal/common/NotFound'
import type { StatsIf } from '../types/stats/types'
import Stats from '../stats/Stats'
import type { ListReviewsByIf } from '../types/review/types'
import ReviewsBy from '../internal/review/ReviewsBy'
import type { LinkComponent } from '../common/link'
import TabButtonRow from '../internal/common/TabButtonRow'
import { selectedTab } from '../internal/common/selected-tab'
import { locationTabs } from '../internal/location/location-tab'

interface Props {
  linkComponent: LinkComponent
  listReviewsByLocationIf: ListReviewsByIf
  getLocationIf: GetLocationIf
  statsIf: StatsIf
  tabIf: TabIf
  updateLocationIf: UpdateLocationIf
  useUrlPathParams: UseUrlPathParams
}

function Location(props: Props): React.JSX.Element {
  const { locationId } = props.useUrlPathParams()
  const [mode, setMode] = useState(EditableMode.View)
  const [initialLocation, setInitialLocation] = useState<
    LocationType | undefined
  >(undefined)
  if (locationId === undefined) {
    throw new Error('Location component without locationId. Should not happen.')
  }
  const { location, isLoading } = props.getLocationIf.useGet(locationId)
  const tab = selectedTab(
    props.tabIf.useUrlSearchParams().get('tab'),
    locationTabs,
    'stats',
  )
  if (isLoading) return <LoadingIndicator isLoading={true} />
  if (location === undefined) return <NotFound />
  return (
    <div>
      {mode === EditableMode.View && (
        <div className='FlexRow'>
          <div>
            <h3>{location.name}</h3>
          </div>
          <div>
            <EditButton
              disabled={false}
              getLogin={props.updateLocationIf.getLogin}
              onClick={() => {
                setMode(EditableMode.Edit)
                setInitialLocation({ ...location })
              }}
            />
          </div>
        </div>
      )}
      {mode === EditableMode.Edit && initialLocation !== undefined && (
        <UpdateLocation
          updateLocationIf={props.updateLocationIf}
          initialLocation={initialLocation}
          onCancel={() => {
            setInitialLocation(undefined)
            setMode(EditableMode.View)
          }}
          onSaved={() => {
            setMode(EditableMode.View)
          }}
        />
      )}
      <TabButtonRow
        tabs={locationTabs}
        selected={tab}
        select={props.tabIf.setTab}
      />
      <hr />
      {tab === 'stats' && (
        <Stats
          linkComponent={props.linkComponent}
          statsIf={props.statsIf}
          breweryId={undefined}
          locationId={locationId}
          styleId={undefined}
        />
      )}
      {tab === 'reviews' && (
        <ReviewsBy
          linkComponent={props.linkComponent}
          id={locationId}
          listReviewsByIf={props.listReviewsByLocationIf}
        />
      )}
    </div>
  )
}

export default Location
